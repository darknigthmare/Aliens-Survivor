#!/usr/bin/env python3
"""Valide le registre des cartes fermées v1.42 (BL-LORE-23) : schéma, ids, statuts, présence dans le code.

Sans dépendance externe. Ne certifie aucune fidélité : il vérifie au contraire que chaque carte se
déclare ADAPTED, non fidèle et à vérifier sur l'œuvre, avec un visuel BLOCKOUT.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "data/content-cartes-fermees.v142.json"
errors = []


def need(ok, message):
    if not ok:
        errors.append(message)


data = json.loads(REGISTRY.read_text(encoding="utf8"))
need(data.get("version") == "1.42" and data.get("ticket") == "BL-LORE-23", "EN-TÊTE : version ou ticket")
for key, path in data.get("code", {}).items():
    need((ROOT / path).is_file(), f"FICHIER DE CODE ABSENT : {key} → {path}")
need(set(data.get("code", {})) == {"rules", "art", "pilot", "tests"}, "EN-TÊTE : fichiers de code")
need(isinstance(data.get("limits"), list) and len(data["limits"]) >= 3, "EN-TÊTE : limites non déclarées")

cards = data.get("cards", [])
need(isinstance(cards, list) and 2 <= len(cards) <= 3, "NOMBRE DE CARTES : deux à trois attendues")
FIELDS = {"id", "missionId", "label", "place", "work", "source", "placeCanon", "placeNote", "layoutCanon", "scenarioCanon",
          "fidelity", "faithful", "verification", "frame", "frameReason", "starterWeapon", "periodGear", "periodHero", "size",
          "zones", "objectives", "extraction", "horde", "rules_status", "visual_status", "balance_status", "pilot"}
CANON = {"canon_film", "licensed_game", "extended", "ori"}
ids, missions = set(), set()
for card in cards:
    cid = card.get("id", "?")
    need(set(card) == FIELDS, f"SCHÉMA : {cid} : champs {sorted(set(card) ^ FIELDS)}")
    if set(card) != FIELDS:
        continue
    need(re.fullmatch(r"carte_fermee_[a-z0-9_]+", cid) and cid not in ids, f"ID NON UNIQUE OU MAL FORMÉ : {cid}")
    need(re.fullmatch(r"mission_carte_[a-z]+", card["missionId"]) and card["missionId"] not in missions, f"MISSION EN DOUBLE : {cid}")
    ids.add(cid); missions.add(card["missionId"])
    need(card["placeCanon"] in CANON and card["placeCanon"] != "ori", f"CLASSEMENT DU LIEU : {cid}")
    need(re.fullmatch(r"[FPCG]\d\d|EXT", card["source"]) is not None, f"SOURCE : {cid}")
    need(card["scenarioCanon"] == "ori" and card["layoutCanon"] == "ori", f"SCÉNARIO OU PLAN NON ORI : {cid}")
    need(card["fidelity"] == "ADAPTED" and card["faithful"] is False and card["verification"] == "à vérifier sur l'œuvre",
         f"FIDÉLITÉ REVENDIQUÉE : {cid}")
    need(card["visual_status"] == "BLOCKOUT", f"STATUT VISUEL : {cid}")
    need(card["rules_status"] in {"coded", "tested"}, f"STATUT DE RÈGLES : {cid}")
    need(card["balance_status"] == "not_measured_with_players", f"ÉQUILIBRAGE REVENDIQUÉ : {cid}")
    need(card["frame"] in {"film", "simulation"} and len(card["frameReason"]) > 20, f"CADRE : {cid}")
    # « Le film » exige un héros et un matériel d'époque ; sinon le cadre est « Simulation ».
    need(card["frame"] == "simulation" or (card["periodGear"] is True and card["periodHero"]), f"RÈGLE D'ÉPOQUE : {cid}")
    size = card["size"]
    need(size.get("cols") == 64 and size.get("rows") == 44 and size.get("zones", 0) >= 3 and size.get("spawnMouths", 0) >= 6
         and 0 < size.get("floorTiles", 0) < 64 * 44, f"TAILLE : {cid}")
    need(len(card["zones"]) == size.get("zones") and len(set(card["zones"])) == len(card["zones"]), f"SALLES : {cid}")
    obj_ids = [o.get("id") for o in card["objectives"]]
    need(len(obj_ids) >= 1 and len(set(obj_ids)) == len(obj_ids) and all(o.get("label") and o.get("holdSeconds", 0) > 0 for o in card["objectives"]),
         f"OBJECTIFS : {cid}")
    need(card["extraction"].get("label") and card["extraction"].get("condition"), f"EXTRACTION : {cid}")
    need(len(card["horde"]) >= 1 and all(h.get("type") and h.get("weight", 0) > 0 and h.get("fromSeconds", -1) >= 0 for h in card["horde"])
         and card["horde"][0]["fromSeconds"] == 0, f"HORDE : {cid}")
    pilot = card["pilot"]
    ref = pilot.get("reference", {})
    need(pilot.get("referenceSeed") in pilot.get("seeds", []) and pilot.get("won", -1) + pilot.get("dead", -1) <= len(pilot.get("seeds", [])),
         f"PILOTE : {cid}")
    # Sans partie complète du pilote, le statut de règles reste « coded ».
    proven = ref.get("state") == "won" and ref.get("bossDefeated") is True and ref.get("minHp", 0) > 0
    need(card["rules_status"] == "coded" or proven, f"STATUT « tested » SANS PARTIE COMPLÈTE : {cid}")

# Présence dans le code : missions, armes de départ, menus, briefings, cadre et test du pilote.
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {CLOSED_MAPS,closedGrid} from './prototype/cartes-fermees-v142.mjs';
import {MISSION_DEFS} from './prototype/core.mjs';
import {missionFrame} from './prototype/mission-frame.mjs';
import {CLOSED_ART_STATUS} from './prototype/cartes-fermees-v142-art.mjs';
console.log(JSON.stringify({art:CLOSED_ART_STATUS,cards:Object.values(CLOSED_MAPS).map(d=>({missionId:d.id,cardId:d.cardId,source:d.source,
  starter:d.starter,inMissionDefs:Object.hasOwn(MISSION_DEFS,d.id)&&MISSION_DEFS[d.id].starter===d.starter,frame:missionFrame({mission:d.id})?.id??null,
  zones:d.zones.map(z=>z.label),objectives:d.objectives.map(o=>[o.id,o.hold/60]),horde:d.horde.map(h=>h.type),
  floorTiles:closedGrid(d.id,d.objectives.length).reduce((a,b)=>a+b,0)}))}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode:
    errors.append("SONDE DU CODE EN ÉCHEC : " + probe.stderr.strip()[-300:])
else:
    live = json.loads(probe.stdout)
    need(live["art"] == "BLOCKOUT", "CODE : statut visuel du rendu")
    by_mission = {c["missionId"]: c for c in live["cards"]}
    need(set(by_mission) == missions, f"CARTES DU CODE ≠ REGISTRE : {sorted(set(by_mission) ^ missions)}")
    index = (ROOT / "prototype/index.html").read_text(encoding="utf8")
    accueil = (ROOT / "prototype/accueil.html").read_text(encoding="utf8")
    tests = (ROOT / data["code"]["tests"]).read_text(encoding="utf8") if (ROOT / data.get("code", {}).get("tests", "")).is_file() else ""
    for card in cards:
        code = by_mission.get(card.get("missionId"))
        if not code or set(card) != FIELDS:
            continue
        cid = card["id"]
        need(code["cardId"] == cid and code["source"] == card["source"] and code["starter"] == card["starterWeapon"], f"CODE ≠ REGISTRE : {cid}")
        need(code["inMissionDefs"], f"CARTE ABSENTE DE MISSION_DEFS : {cid}")
        need(code["frame"] == card["frame"], f"CADRE DU CODE ≠ REGISTRE : {cid}")
        need(code["zones"] == card["zones"] and code["floorTiles"] == card["size"]["floorTiles"], f"PLAN DU CODE ≠ REGISTRE : {cid}")
        need(code["objectives"] == [[o["id"], o["holdSeconds"]] for o in card["objectives"]], f"OBJECTIFS DU CODE ≠ REGISTRE : {cid}")
        need(code["horde"] == [h["type"] for h in card["horde"]], f"HORDE DU CODE ≠ REGISTRE : {cid}")
        need(f'<option value="{card["missionId"]}">' in index and f'data-briefing="{card["missionId"]}"' in index, f"CARTE ABSENTE DU MENU DE DÉPLOIEMENT : {cid}")
        need(f'contrat={card["missionId"]}"' in accueil, f"CARTE ABSENTE DE L'ACCUEIL : {cid}")
    need(card_tested := ("playClosedMap" in tests and "restoreRun" in tests) or all(c.get("rules_status") == "coded" for c in cards),
         "STATUT « tested » SANS TEST DE PILOTE NI DE SAUVEGARDE")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"PASS cartes fermées v1.42 : {len(cards)} cartes ({', '.join(sorted(c['source'] for c in cards))}), toutes ADAPTED et BLOCKOUT, "
      f"cadre {sorted({c['frame'] for c in cards})}, statuts {sorted({c['rules_status'] for c in cards})}.")
