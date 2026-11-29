#!/usr/bin/env python3
"""Validate preproduction expansion IDs and documentary links; never certify playable work."""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
ERRORS: list[str] = []
ID = re.compile(r"^[a-z][a-z0-9_]*$")


def check(condition: bool, message: str) -> None:
    if not condition:
        ERRORS.append(message)


def read(relative: str) -> dict:
    path = ROOT / relative
    if not path.exists():
        ERRORS.append("MISSING: " + relative)
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            ERRORS.append("NOT AN OBJECT: " + relative)
            return {}
        return data
    except (OSError, ValueError) as exc:
        ERRORS.append(f"UNREADABLE: {relative}: {exc}")
        return {}


def inventory(relative: str, name: str) -> list[dict]:
    data = read(relative)
    arr = data.get(name, [])
    check(isinstance(arr, list) and bool(arr), f"EMPTY/INVALID: {relative}/{name}")
    return arr if isinstance(arr, list) else []


def indexes(groups: dict[str, list[dict]]) -> dict[str, dict[str, dict]]:
    result = {}
    seen_globally: dict[str, str] = {}
    for group, entries in groups.items():
        result[group] = {}
        for item in entries:
            key = item.get("id", "")
            check(bool(ID.fullmatch(key)), f"INVALID ID: {group}/{key}")
            if key in result[group]:
                ERRORS.append(f"DUPLICATE IN {group}: {key}")
            if key in seen_globally:
                ERRORS.append(f"CROSS-GROUP DUPLICATE {key}: {group} and {seen_globally[key]}")
            seen_globally[key] = group
            result[group][key] = item
            check(item.get("production_status") == "planned", f"FALSE DELIVERY FLAG: {key}")
            check(item.get("gameplay_status") == "spec_only", f"FALSE GAMEPLAY FLAG: {key}")
    return result


legacy_characters = inventory("data/characters.json", "characters")
legacy_weapons = inventory("data/weapons.json", "weapons")
legacy_stages = inventory("data/stages.json", "stages")
enemies = inventory("data/enemies.json", "enemies")
bosses = inventory("data/bosses.json", "bosses")
extension = read("data/original-expansion.json")
original = {
    key: extension.get(key, []) for key in ("characters", "stages", "enemies", "bosses")
}
for category, count in (("characters", 10), ("stages", 20), ("enemies", 20), ("bosses", 20)):
    check(isinstance(original[category], list) and len(original[category]) == count, f"KESTREL expected {count} {category}")
    check(extension.get("counts", {}).get(category) == count, f"Incorrect KESTREL count metadata: {category}")
    for item in original[category] if isinstance(original[category], list) else []:
        check(item.get("continuity") == "ORI", f"KESTREL non-original continuity: {item.get('id')}")
        check(item.get("visual_reference_status") != "verified_in_game", f"KESTREL false art QA claim: {item.get('id')}")
groups = {
    "characters": legacy_characters + original["characters"],
    "weapons": legacy_weapons,
    "stages": legacy_stages + original["stages"],
    "enemies": enemies + original["enemies"],
    "bosses": bosses + original["bosses"],
}
idx = indexes(groups)
for w in legacy_weapons:
    check(w.get("passive") is not None, f"Weapon without passive: {w['id']}")
for hero in original["characters"]:
    check(hero.get("startingWeaponId") in idx["weapons"], f"Missing KESTREL starting weapon: {hero['id']}")
for hero in legacy_characters:
    if hero.get("starting_weapon") != "none":
        check(hero.get("starting_weapon") in idx["weapons"], f"Missing film hero weapon: {hero['id']}")
for enemy in original["enemies"]:
    check(enemy.get("derivedFromEnemyId") in idx["enemies"], f"Unlinked KESTREL enemy: {enemy['id']}")
for boss in bosses:
    if boss.get("derivedFromEnemyId") is not None:
        check(boss["derivedFromEnemyId"] in idx["enemies"], f"Missing boss base: {boss['id']}")
    check(len(boss.get("phases", [])) >= 2, f"Insufficient boss phases: {boss['id']}")
for boss in original["bosses"]:
    check(boss.get("stageId") in idx["stages"], f"Missing original boss stage: {boss['id']}")
    check(len(boss.get("phases", [])) >= 2, f"Insufficient original boss phases: {boss['id']}")
for stage in original["stages"]:
    check(stage.get("roomsAndCorridors") is True, f"Stage missing rooms/corridors: {stage['id']}")
    dims = stage.get("minimumWorldPlanMeters", {})
    check(dims.get("width", 0) >= 100 and dims.get("height", 0) >= 100, f"Stage has implausible original sector scale: {stage['id']}")

skills = read("data/skills.json")
passives = skills.get("passives", [])
actives = skills.get("actives", [])
evolutions = skills.get("evolutions", [])
check(len(passives) == 24, "Incorrect passive count")
check(len(actives) == 11, "Incorrect hero active count")
check(len(evolutions) == len(legacy_weapons), "Incorrect weapon evolution count")
passive_ids = {item.get("id") for item in passives}
for passive in passives:
    check(passive.get("maxRank") == 5 and passive.get("gameplay_status") == "spec_only", f"Unapproved passive: {passive.get('id')}")
for w in legacy_weapons:
    check(w.get("passive") in passive_ids, f"Unknown weapon passive: {w['id']}")
for skill in actives:
    check(skill.get("characterId") in idx["characters"], f"Unknown active hero: {skill.get('id')}")
    check(skill.get("gameplay_status") == "spec_only", f"Unapproved active: {skill.get('id')}")
for evo in evolutions:
    weapon = idx["weapons"].get(evo.get("weaponId"))
    check(weapon is not None, f"Evolution missing weapon: {evo.get('id')}")
    if weapon:
        check(evo.get("passiveId") == weapon.get("passive"), f"Evolution incompatible passive: {evo.get('id')}")
        check(evo.get("weaponRequiredRank") == weapon.get("base_max_level") == 8, f"Evolution weapon level mismatch: {evo.get('id')}")
    check(evo.get("passiveId") in passive_ids and evo.get("passiveRequiredRank") >= 3, f"Evolution invalid passive gate: {evo.get('id')}")
    check(evo.get("gameplay_status") == "spec_only", f"Evolution unverified: {evo.get('id')}")

bridge = read("data/alien-base-links.v1.json")
check(bridge.get("consumer") == "darknigthmare/Aliens-Survivor", "Wrong Alien Base consumer")
check(bridge.get("source") == "darknigthmare/alien_base", "Wrong Alien Base origin")
check(bool(re.fullmatch(r"[a-f0-9]{40}", bridge.get("sourceRegistryBlobSha", ""))), "Missing canonical registry blob")
mapped: set[str] = set()
for group, mappings in bridge.get("groups", {}).items():
    check(group in idx, f"Unknown bridge group: {group}")
    for local_id, link in mappings.items():
        check(local_id in idx.get(group, {}), f"Bridge unknown local ID: {group}/{local_id}")
        check(link.get("matchStatus") == "documentary_link", f"Unqualified identity: {group}/{local_id}")
        check(not link.get("id", "").startswith("card."), f"TCG gameplay card as canon ID: {group}/{local_id}")
        mapped.add(f"{group}:{local_id}")
check(len(mapped) == 19, f"Expected 19 documentary links, saw {len(mapped)}")
canonical_ids = {e.get("id") for e in bridge.get("entityIndex", [])}
for group, mappings in bridge.get("groups", {}).items():
    for local_id, link in mappings.items():
        check(link.get("id") in canonical_ids, f"Bridge index lacks canonical ID for {local_id}")
unresolved = bridge.get("unresolved", [])
check(len(unresolved) == 30, "Missing/changed unresolved identity review queue")
for item in unresolved:
    check(bool(item.get("reason")) and f"{item.get('group')}:{item.get('localId')}" not in mapped, f"Invalid unresolved item: {item}")

director = read("data/wave-director.v1.json")
phases = director.get("standard", [])
check(len(phases) == 6, "Expected six 25-minute wave phases")
last = 0
for phase in phases:
    check(phase.get("startSecond") == last, f"Director gap/overlap at {phase.get('id')}")
    last = phase.get("endSecondExclusive", 0)
    for enemy_id in phase.get("enemyIds", []):
        check(enemy_id in idx["enemies"], f"Unknown director enemy: {enemy_id}")
check(last == director.get("targetRunSeconds") == 1500, "Director must finish at 25 min")
vertical = director.get("verticalSlice", {})
check(vertical.get("durationSeconds") == 360, "Vertical slice expected 6 min")
check(vertical.get("stageId") in idx["stages"], "Vertical slice stage missing")
check(vertical.get("bossId") in idx["bosses"], "Vertical slice boss missing")
for enemy_id in vertical.get("enemyIds", []):
    check(enemy_id in idx["enemies"], f"Vertical slice enemy missing: {enemy_id}")

art = read("data/art-backlog.v1.json")
tasks = art.get("tasks", [])
check(art.get("count") == len(tasks) == sum(len(x) for x in groups.values()), "Asset task coverage count mismatch")
art_ids = [task.get("entityId") for task in tasks]
check(len(art_ids) == len(set(art_ids)), "Duplicate art task entity")
check(set(art_ids) == {x for group in idx.values() for x in group}, "Art missing/extra entities")
for task in tasks:
    check(task.get("productionStatus") == "MISSING", f"False art completion: {task.get('entityId')}")
    check(task.get("visualQA") == "not_assessed", f"False QA approval: {task.get('entityId')}")

if ERRORS:
    print("\n".join(ERRORS), file=sys.stderr)
    raise SystemExit(1)
print("PASS: Aliens Survivor expanded bible schemas/IDs/cross-links, KESTREL 10/20/20/20, 19 Alien Base links, 125 art tasks.")
print("Document integrity ONLY: playable engine, graphics 1:1, licences and gameplay QA are NOT verified.")
