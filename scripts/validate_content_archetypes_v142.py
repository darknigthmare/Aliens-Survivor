#!/usr/bin/env python3
"""Contrôle du registre des archétypes jouables et des factions par rôle (v1.42, BL-LORE-22).

Sans dépendance externe. Vérifie le schéma, l'unicité des identifiants, les deux statuts séparés
(règles et visuel), et la présence de chaque identifiant dans le code et dans le fichier de test.
Ce script ne déclare aucune fidélité à une œuvre : il contrôle la forme du registre, rien d'autre.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/content-archetypes.v142.json"
MODULE = ROOT / "prototype/archetypes-v142.mjs"
TEST = ROOT / "prototype/archetypes-v142.test.mjs"
HEROES = ROOT / "prototype/heroes.mjs"
CREW = ROOT / "prototype/smartgun-crew.mjs"
ABILITIES = ROOT / "data/prototype-v142.json"

COMMON = ["id", "name", "faction", "source", "classification", "canon", "sourceStatus", "era", "role",
          "rulesStatus", "visualStatus", "verification"]
CLASSIFICATION = {"canon_film": "film", "licensed_game": "jeu sous licence", "extended": "étendu", "ori": "ORI"}
RULES = {"coded", "tested"}
VERIFICATION = "à vérifier sur l'œuvre"
STATS = ["archetype", "hp", "r", "speed", "damage", "xp"]

errors = []


def fail(message):
    errors.append(message)


def main():
    for path in (DATA, MODULE, TEST, HEROES, CREW, ABILITIES):
        if not path.is_file():
            fail(f"FICHIER ABSENT : {path.relative_to(ROOT)}")
    if errors:
        return
    data = json.loads(DATA.read_text(encoding="utf8"))
    module = MODULE.read_text(encoding="utf8")
    test = TEST.read_text(encoding="utf8")
    heroes = HEROES.read_text(encoding="utf8")
    crew = CREW.read_text(encoding="utf8")
    abilities = {h["crewId"]: h for h in json.loads(ABILITIES.read_text(encoding="utf8"))["heroAbilities"]}

    for key in ("version", "note", "statuses", "classifications", "sourceCodes", "playable", "factions", "squads", "encounter"):
        if key not in data:
            fail(f"CLÉ ABSENTE : {key}")
    if errors:
        return
    if data["version"] != "1.42":
        fail("VERSION INATTENDUE")
    if set(data["statuses"].get("rules", [])) != RULES or data["statuses"].get("visual") != ["BLOCKOUT"]:
        fail("STATUTS DÉCLARÉS INATTENDUS")
    sources = set(data["sourceCodes"].get("existing", [])) | set(data["sourceCodes"].get("added", {}))
    for code, label in data["sourceCodes"].get("added", {}).items():
        if not label or f'{code}: "' not in module:
            fail(f"CODE D'ŒUVRE NON DOCUMENTÉ DANS LE CODE : {code}")

    playable, factions = data["playable"], data["factions"]
    if not 8 <= len(playable) <= 12:
        fail(f"NOMBRE D'ARCHÉTYPES HORS 8-12 : {len(playable)}")
    if not 8 <= len(factions) <= 12:
        fail(f"NOMBRE DE FACTIONS HORS 8-12 : {len(factions)}")

    ids = [e.get("id") for e in playable + factions]
    for dup in sorted({i for i in ids if ids.count(i) > 1}, key=str):
        fail(f"IDENTIFIANT EN DOUBLE : {dup}")

    for e in playable + factions:
        eid = e.get("id", "?")
        for key in COMMON:
            if e.get(key) in (None, "", []):
                fail(f"CHAMP ABSENT : {eid}.{key}")
        if not isinstance(eid, str) or not re.fullmatch(r"[a-z0-9_]{3,60}", eid):
            fail(f"IDENTIFIANT INVALIDE : {eid}")
        if e.get("source") not in sources:
            fail(f"SOURCE INCONNUE : {eid} ({e.get('source')})")
        if CLASSIFICATION.get(e.get("canon")) != e.get("classification"):
            fail(f"CLASSEMENT INCOHÉRENT : {eid}")
        if e.get("rulesStatus") not in RULES:
            fail(f"STATUT DE RÈGLES INVALIDE : {eid}")
        if e.get("visualStatus") != "BLOCKOUT":
            fail(f"STATUT VISUEL INVALIDE : {eid}")
        if e.get("verification") != VERIFICATION:
            fail(f"MENTION DE VÉRIFICATION ABSENTE : {eid}")
        if e.get("sourceStatus") == "film_seen" or "film_seen" in json.dumps(e, ensure_ascii=False):
            fail(f"« film_seen » INTERDIT : {eid}")
        if (e.get("canon") == "ori") != (e.get("sourceStatus") == "original"):
            fail(f"STATUT DE SOURCE INCOHÉRENT : {eid}")
        if not isinstance(e.get("era"), int) or not 2000 < e["era"] < 2500:
            fail(f"ÉPOQUE INVALIDE : {eid}")
        # « tested » exige que l'identifiant soit couvert par le fichier de test : nommé, ou parcouru par une
        # boucle sur la table complète (ARCHETYPE_HERO_IDS / FACTION_IDS).
        if e.get("rulesStatus") == "tested":
            loop = "ARCHETYPE_HERO_IDS" if e in playable else "FACTION_IDS"
            if f"for (const id of {loop})" not in test:
                fail(f"« tested » SANS TEST : {eid}")

    for e in playable:
        eid = e.get("id", "?")
        if not eid.startswith("arch_"):
            fail(f"PRÉFIXE D'ARCHÉTYPE ATTENDU : {eid}")
        for key in ("classId", "startingWeapon", "ability", "unlock"):
            if not e.get(key):
                fail(f"CHAMP ABSENT : {eid}.{key}")
        ability, unlock = e.get("ability") or {}, e.get("unlock") or {}
        for key in ("passive", "activeId", "label", "effect", "cooldownSeconds"):
            if ability.get(key) in (None, ""):
                fail(f"CAPACITÉ INCOMPLÈTE : {eid}.{key}")
        if not unlock.get("label"):
            fail(f"DÉBLOCAGE SANS CONDITION : {eid}")
        if not re.search(rf"^  {re.escape(eid)}: hero\(", module, re.M):
            fail(f"ARCHÉTYPE ABSENT DU MODULE : {eid}")
        block = re.search(rf"\b{re.escape(eid)}: \{{(.*?)\n  \}}", heroes, re.S)
        if not block:
            fail(f"ARCHÉTYPE ABSENT DE heroes.mjs : {eid}")
        else:
            body = block.group(1)
            if f'id: "{ability.get("activeId")}"' not in body or f"cooldown: {ability.get('cooldownSeconds')} * HERO_TICK" not in body:
                fail(f"CAPACITÉ DIFFÉRENTE DANS heroes.mjs : {eid}")
            if f'name: "{e.get("name")}"' not in body:
                fail(f"NOM DIFFÉRENT DANS heroes.mjs : {eid}")
        if f'  {eid}: "{e.get("name")}"' not in crew:
            fail(f"ARCHÉTYPE NON SÉLECTIONNABLE (smartgun-crew.mjs) : {eid}")
        registered = abilities.get(eid)
        if not registered:
            fail(f"CAPACITÉ NON ENREGISTRÉE (prototype-v142.json) : {eid}")
        elif (registered.get("activeId"), registered.get("cooldownSeconds"), registered.get("durationSeconds")) != (
                ability.get("activeId"), ability.get("cooldownSeconds"), ability.get("durationSeconds")):
            fail(f"CAPACITÉ ENREGISTRÉE DIFFÉRENTE : {eid}")
        weapon = e.get("startingWeapon", "")
        if f'weapon: "{weapon}"' not in module or not any(
                weapon + ":" in (ROOT / p).read_text(encoding="utf8") for p in ("prototype/core.mjs", "prototype/franchise-arsenal.mjs")):
            fail(f"ARME DE DÉPART INEXISTANTE : {eid} ({weapon})")

    squads = data["squads"]
    for e in factions:
        eid = e.get("id", "?")
        if not eid.startswith("fr_"):
            fail(f"PRÉFIXE DE FACTION ATTENDU : {eid}")
        stats = e.get("stats") or {}
        for key in STATS:
            if stats.get(key) in (None, ""):
                fail(f"STATISTIQUE ABSENTE : {eid}.{key}")
        line = re.search(rf'^  foe\("{re.escape(eid[3:])}", \{{(.*?)\n(.*?)\}}\)', module, re.M)
        if not line:
            fail(f"FACTION ABSENTE DU MODULE : {eid}")
        else:
            body = line.group(1) + line.group(2)
            for key in ("hp", "r", "speed", "damage", "xp"):
                if not re.search(rf"\b{key}: {stats.get(key)}\b", body):
                    fail(f"STATISTIQUE DIFFÉRENTE DANS LE MODULE : {eid}.{key}")
            if f'archetype: "{stats.get("archetype")}"' not in body or f'source: "{e.get("source")}"' not in body:
                fail(f"ARCHÉTYPE OU SOURCE DIFFÉRENTS DANS LE MODULE : {eid}")
        if e.get("faction") not in squads or eid not in squads[e["faction"]].get("members", []):
            fail(f"FACTION SANS ESCOUADE : {eid}")
        if not e.get("stance"):
            fail(f"POSTURE ABSENTE : {eid}")
    for sid, squad in squads.items():
        if f"  {sid}: {{label:" not in module:
            fail(f"ESCOUADE ABSENTE DU MODULE : {sid}")
        if not squad.get("members"):
            fail(f"ESCOUADE VIDE : {sid}")

    # Branchements réels : le module doit être lu par le jeu, pas seulement exister.
    hooks = {
        "prototype/heroes.mjs": "archetypeFactor",
        "prototype/smartgun-crew.mjs": "ARCHETYPE_EQUIPMENT",
        "prototype/franchise-arsenal.mjs": "ARCHETYPE_CREW_SOURCES",
        "prototype/meta.mjs": "archetypeUnlocks",
        "prototype/franchise-roster.mjs": "FACTION_ROSTER",
        "prototype/save.mjs": "FACTION_IDS",
        "prototype/core.mjs": "spawnFactionSquad",
    }
    for path, name in hooks.items():
        text = (ROOT / path).read_text(encoding="utf8")
        if "./archetypes-v142.mjs" not in text or text.count(name) < 2:
            fail(f"BRANCHEMENT ABSENT : {path} ({name})")


main()
if errors:
    print("\n".join(errors))
    sys.exit(1)
_data = json.loads(DATA.read_text(encoding="utf8"))
print(f"PASS archétypes v1.42 : {len(_data['playable'])} archétypes jouables, {len(_data['factions'])} factions par rôle, "
      f"{len(_data['squads'])} escouades ; règles codées et testées en Node, visuel BLOCKOUT, sources à vérifier sur l'œuvre.")
