#!/usr/bin/env python3
"""Check that data/prototype-v121.json matches the prototype source (v1.21).

Statuses describe Node tests only; any production or balance claim is refused."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/prototype-v121.json").read_text(encoding="utf8"))
heroes = (ROOT / "prototype/heroes.mjs").read_text(encoding="utf8")
survival = (ROOT / "prototype/survival.mjs").read_text(encoding="utf8")
core = (ROOT / "prototype/core.mjs").read_text(encoding="utf8")
crew = (ROOT / "prototype/smartgun-crew.mjs").read_text(encoding="utf8")
index = (ROOT / "prototype/index.html").read_text(encoding="utf8")
ALLOWED = {"absent", "prototype_partial", "prototype_tested"}
CANON = {"original", "film_character_gameplay_adaptation", "gameplay_adaptation"}

def walk(node, path="$"):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in ("production_status", "productionReady", "productionAllowed") and value not in ("planned", False):
                errors.append(f"PRODUCTION CLAIM: {path}.{key}")
            if key == "prototype_status" and value not in ALLOWED:
                errors.append(f"INVALID PROTOTYPE STATUS: {path}")
            walk(value, f"{path}.{key}")
    elif isinstance(node, list):
        for i, value in enumerate(node):
            walk(value, f"{path}[{i}]")
walk(data)

crew_ids = set(re.findall(r"^\s+(\w+): \"[^\"]+\"", crew[crew.index("COLONIAL_CREW"):crew.index("const equipment")], re.M))
seen = set()
for hero in data["heroAbilities"]:
    cid = hero["crewId"]; seen.add(cid)
    if hero["canon"] not in CANON:
        errors.append(f"UNCLASSIFIED HERO: {cid}")
    block = re.search(rf"\b{cid}: \{{(.*?)\n  \}}", heroes, re.S)
    if not block:
        errors.append(f"HERO MISSING IN CODE: {cid}"); continue
    body = block.group(1)
    if f'id: "{hero["activeId"]}"' not in body:
        errors.append(f"ACTIVE MISMATCH: {cid}")
    if f"cooldown: {hero['cooldownSeconds']} * HERO_TICK" not in body:
        errors.append(f"COOLDOWN MISMATCH: {cid}")
    duration = hero["durationSeconds"]
    if duration and f"duration: {duration} * HERO_TICK" not in body:
        errors.append(f"DURATION MISMATCH: {cid}")
missing = (crew_ids | {"marine"}) - seen
if missing:
    errors.append(f"CREW WITHOUT ABILITY: {sorted(missing)}")

sv = data["survival"]
for key, name in (("durationSeconds", "duration"), ("finalEliteSeconds", "bossAt"), ("extractionSeconds", "extractAt"), ("breathCycleSeconds", "cycle")):
    if not re.search(rf"\b{name}: {sv[key]},", survival):
        errors.append(f"SURVIVAL MISMATCH: {key}")
times = sv["eliteTimesSeconds"]
if times != [180 + 120 * i for i in range(11)] or "180 + i * 120" not in survival or "length: 11" not in survival:
    errors.append("SURVIVAL ELITE TIMES MISMATCH")
if f"ENEMY_CAP={sv['enemyCap']}" not in core.replace(" ", ""):
    errors.append("ENEMY CAP MISMATCH")
if sv.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM")

rules = data["continuityRules"]
for weapon in rules["archiveOnlyWeapons"]:
    if f'"{weapon}"' not in survival[survival.index("ARCHIVE_ONLY_WEAPONS"):]:
        errors.append(f"ARCHIVE WEAPON NOT ENFORCED: {weapon}")
for crew_id in rules["archiveOnlyCrew"]:
    if f'"{crew_id}"' not in survival[survival.index("ARCHIVE_ONLY_CREW"):]:
        errors.append(f"ARCHIVE CREW NOT ENFORCED: {crew_id}")

for group, missions in data["menus"].items():
    match = re.search(rf'<optgroup label="{group}">(.*?)</optgroup>', index)
    if not match:
        errors.append(f"MENU GROUP MISSING: {group}"); continue
    if re.findall(r'value="([^"]+)"', match.group(1)) != missions:
        errors.append(f"MENU GROUP MISMATCH: {group}")
for mission in [m for ms in data["menus"].values() for m in ms]:
    if f'data-briefing="{mission}"' not in index:
        errors.append(f"BRIEFING MISSING: {mission}")

# v1.22 registry: sector modules, director and loot must match the prototype source.
v122 = json.loads((ROOT / "data/prototype-v122.json").read_text(encoding="utf8"))
walk(v122, "$v122")
sector_src = (ROOT / "prototype/survival-sector.mjs").read_text(encoding="utf8")
code_modules = re.findall(r"^  (\w+): Object\.freeze\(\{label", sector_src, re.M)
if [m["id"] for m in v122["sector"]["modules"]] != code_modules:
    errors.append("SECTOR MODULES MISMATCH")
for m in v122["sector"]["modules"]:
    has_loop = re.search(rf"^  {m['id']}: .*loop: true", sector_src, re.M) is not None
    if has_loop != m["loop"]:
        errors.append(f"SECTOR LOOP MISMATCH: {m['id']}")
if len(re.findall(r"\[\d+, \d+\]", sector_src[sector_src.index("BARRICADE_SITES"):sector_src.index("SECTOR_ANCHORS")])) != v122["sector"]["barricadeSites"]:
    errors.append("BARRICADE SITES MISMATCH")
d = v122["director"]
checks = [
    (f"SURVIVAL_ENEMY_CAP = {d['survivalEnemyCap']};", "ENEMY CAP"),
    (f"from: {d['ambush']['fromSeconds']}, chance: {d['ambush']['chance']:g}".replace("0.", "."), "AMBUSH"),
    (f"warning: {d['ambush']['warningTicks']}", "AMBUSH WARNING"),
    (f"ratio: {d['enrageRatio']:g}".replace("0.", "."), "ENRAGE"),
    (f"NEST_FROM = {d['nestFromSeconds']};", "NEST"),
    (f"chance: {v122['loot']['crateChance']:g}".replace("0.", "."), "CRATE"),
]
for needle, name in checks:
    if needle not in survival:
        errors.append(f"DIRECTOR MISMATCH: {name}")
if d.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM v1.22")

if errors:
    print("\n".join(errors), file=sys.stderr); sys.exit(1)
print(f"PASS prototype v1.21: {len(seen)} capacités, Survie {sv['durationSeconds']} s, {len(times)} élites, menus {list(data['menus'])}.")
print(f"PASS prototype v1.22: {len(code_modules)} modules de secteur, plafond Survie {d['survivalEnemyCap']}.")
print("Statuts = tests Node du prototype. Équilibrage, ressenti et fidélité visuelle : NON MESURÉS.")
