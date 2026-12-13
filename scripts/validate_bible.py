#!/usr/bin/env python3
"""Validate source documentation/registries, NOT gameplay or visuals."""
from __future__ import annotations
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
docs = [f"docs/bible/{n}" for n in [
    "00_VISION.md", "01_GAMEPLAY.md", "02_CONTENT.md", "03_ART_AUDIO.md",
    "04_TECH.md", "05_ROADMAP.md", "06_CANON.md", "07_ABILITIES.md",
    "08_ALIEN_BASE.md", "09_ENEMIES_BOSSES.md", "10_STAGES_MISSIONS.md",
    "11_SYSTEMES_EQUILIBRAGE.md", "12_PIPELINE_VISUEL_1_1.md",
    "13_EXTENSION_ORIGINALE.md", "14_BACKLOG_EXECUTION.md",
    "15_CONTINUITES_DLC.md", "16_UI_AUDIO_ACCESSIBILITE.md",
]]
skills = [
    "aliens-survivor-design", "aliens-survivor-visual-fidelity",
    "aliens-survivor-gameplay", "aliens-survivor-content-audit",
    "aliens-survivor-qa",
]
errors = []
def check_file(path: str) -> None:
    if not (ROOT / path).is_file():
        errors.append("MISSING: " + path)

for path in ["README.md", "AGENTS.md", "CLAUDE.md", *docs]:
    check_file(path)
for name in skills:
    check_file(f".agents/skills/{name}/SKILL.md")
for path in ["data/characters.json", "data/weapons.json", "data/stages.json"]:
    check_file(path)

PROTOTYPE_STATUSES = {"absent", "prototype_partial", "prototype_tested"}
registries = {}
for name, collection in [("characters", "characters"), ("weapons", "weapons"), ("stages", "stages")]:
    path = ROOT / "data" / (name + ".json")
    if not path.is_file():
        continue
    try:
        doc = json.loads(path.read_text(encoding="utf8"))
        items = doc[collection]
        if not isinstance(items, list) or not items:
            errors.append(f"EMPTY: {path}")
            continue
        ids = [it["id"] for it in items]
        if len(ids) != len(set(ids)):
            errors.append(f"DUPLICATE IDs: {name}")
        for it in items:
            if re.fullmatch(r"[a-z][a-z0-9_]*", it["id"]) is None:
                errors.append(f"INVALID ID: {it['id']}")
            if it.get("production_status") != "planned" or it.get("gameplay_status") != "spec_only":
                errors.append(f"UNVERIFIED DELIVERY CLAIM: {it['id']}")
            # prototype_status describes the browser prototype only (tests), never production.
            if it.get("prototype_status", "absent") not in PROTOTYPE_STATUSES:
                errors.append(f"INVALID PROTOTYPE STATUS: {it['id']}")
        registries[name] = items
    except (ValueError, KeyError, TypeError) as exc:
        errors.append(f"INVALID REGISTRY: {name}: {exc}")

weapon_ids = {i["id"] for i in registries.get("weapons", [])}
for person in registries.get("characters", []):
    if person["starting_weapon"] != "none" and person["starting_weapon"] not in weapon_ids:
        errors.append("UNKNOWN STARTING WEAPON: " + person["id"])
    if person.get("backup_weapon") is not None and person["backup_weapon"] not in weapon_ids:
        errors.append("UNKNOWN BACKUP WEAPON: " + person["id"])

readme = ROOT / "README.md"
if readme.exists():
    for relative in re.findall(r"\]\(([^)]+)\)", readme.read_text(encoding="utf8")):
        if "://" not in relative and not (ROOT / relative.split("#")[0].split("?")[0]).exists():
            errors.append("BROKEN README LINK: " + relative)

if errors:
    print("\n".join(errors), file=sys.stderr)
    sys.exit(1)
print("Bible metadata validation passed: docs, links, IDs and planned statuses.")
print("Gameplay, sprite fidelity, licensing and performance: NOT ASSESSED.")
