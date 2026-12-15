#!/usr/bin/env python3
"""Valide data/content-campagne-apres.v142.json (BL-LORE-16, BL-LORE-23).

Sans dépendance externe. Contrôle le schéma, l'unicité des identifiants, les statuts, le
classement, et la présence de chaque secteur, sortie, objectif et équipier dans le code.
Ne prouve ni la fidélité d'un plan, ni l'équilibrage, ni le rendu : les tests Node
(prototype/campagne-apres-v142.test.mjs) portent la preuve de jouabilité.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "content-campagne-apres.v142.json"
STATUSES = {"planned", "spec_only", "coded", "tested"}
VISUALS = {"BLOCKOUT"}
VERIFICATION = "à vérifier sur l'œuvre"
# Personnages nommés des œuvres : aucun ne doit figurer dans le registre.
FORBIDDEN = ["Ripley", "Hicks", "Hudson", "Vasquez", "Drake", "Apone", "Gorman", "Burke", "Newt", "Bishop",
             "Ferro", "Dietrich", "Frost", "Spunkmeyer", "Wierzbowski", "Crowe",
             "Winter", "O'Neal", "O’Neal", "Bella", "Cruz", "Reid", "Keyes", "Clarison"]
errors = []


def check(condition, message):
    if not condition:
        errors.append(message)


def keys(obj, required, where):
    ok = isinstance(obj, dict)
    check(ok, f"{where} : objet attendu")
    if ok:
        missing = [k for k in required if k not in obj]
        check(not missing, f"{where} : champs manquants {missing}")
    return ok and not [k for k in required if k not in obj]


def text(value, where):
    check(isinstance(value, str) and value.strip() != "", f"{where} : texte non vide attendu")


def number(value, where, low=0):
    check(isinstance(value, (int, float)) and not isinstance(value, bool) and value >= low, f"{where} : nombre attendu")


def main():
    check(DATA.is_file(), f"fichier absent : {DATA.relative_to(ROOT)}")
    if errors:
        return
    raw = DATA.read_text(encoding="utf-8")
    doc = json.loads(raw)
    if not keys(doc, ["id", "version", "tickets", "status", "frame", "classification", "save_key", "modules", "tests",
                      "sectors", "sorties", "squad", "rules"], "racine"):
        return
    check(doc["version"] == "1.42", "version : 1.42 attendu")
    check(doc["status"] in STATUSES, "statut racine inconnu")
    check(doc["tickets"] == ["BL-LORE-16", "BL-LORE-23"], "tickets attendus : BL-LORE-16, BL-LORE-23")
    check(doc["frame"] == {"id": "after", "label": "Après le film", "period": doc["frame"].get("period")},
          "cadre : « Après le film » attendu")
    check(doc["classification"] == {"lieux": "film / jeu sous licence", "scenario": "ORI", "escouade": "ORI",
                                    "objectifs": "ORI"}, "classement : lieux film / jeu sous licence, reste ORI")
    for name in FORBIDDEN:
        check(not re.search(r"(?<!\w)" + re.escape(name) + r"(?!\w)", raw), f"personnage des œuvres cité : {name}")

    code = {}
    for path in doc["modules"] + doc["tests"]:
        file = ROOT / path
        check(file.is_file(), f"fichier déclaré absent : {path}")
        if file.is_file():
            code[path] = file.read_text(encoding="utf-8")
    world = code.get("prototype/world-apres.mjs", "")
    campaign = code.get("prototype/campagne-apres-v142.mjs", "")
    frame = (ROOT / "prototype" / "mission-frame.mjs").read_text(encoding="utf-8")
    check('"' + doc["save_key"] + '"' in campaign, "clé de sauvegarde absente du module de campagne")
    check('label: "Après le film"' in frame and "after:" in frame, "cadre « Après le film » absent de mission-frame.mjs")
    check('"ADAPTED"' in world and VERIFICATION in world and '"BLOCKOUT"' in world,
          "world-apres.mjs ne déclare pas ADAPTED / à vérifier / BLOCKOUT")

    ids = []
    sectors = doc["sectors"]
    check(isinstance(sectors, list) and len(sectors) == 4, "quatre secteurs attendus")
    sector_ids = set()
    for i, z in enumerate(sectors if isinstance(sectors, list) else []):
        where = f"secteur {i + 1}"
        if not keys(z, ["id", "name", "source", "classification", "verification", "fidelity", "visual", "status",
                        "exterior", "width", "height", "links"], where):
            continue
        ids.append(z["id"])
        sector_ids.add(z["id"])
        text(z["name"], where + ".name")
        text(z["source"], where + ".source")
        check(z["classification"] == "ADAPTED", f"{where} : classement ADAPTED attendu")
        check(z["verification"] == VERIFICATION, f"{where} : « {VERIFICATION} » attendu")
        check("non fidèle" in z["fidelity"], f"{where} : plan à déclarer non fidèle")
        check(z["visual"] in VISUALS, f"{where} : visuel BLOCKOUT attendu")
        check(z["status"] in STATUSES, f"{where} : statut inconnu")
        check(isinstance(z["exterior"], bool), f"{where} : exterior booléen attendu")
        number(z["width"], where + ".width", 1)
        number(z["height"], where + ".height", 1)
        check('"' + z["id"] + '"' in world, f"{where} : identifiant absent du code")
        check(z["name"] in world, f"{where} : nom absent du code")
    for z in sectors if isinstance(sectors, list) else []:
        for target in z.get("links", []) if isinstance(z, dict) else []:
            check(target in sector_ids, f"secteur {z.get('id')} : lien vers un secteur inconnu {target}")
            back = next((o for o in sectors if isinstance(o, dict) and o.get("id") == target), {})
            check(z.get("id") in back.get("links", []), f"secteur {z.get('id')} : lien sans retour depuis {target}")
    # Carte d'un seul tenant : tout secteur est joignable depuis le premier.
    if sectors and all(isinstance(z, dict) for z in sectors):
        seen, queue = set(), [sectors[0].get("id")]
        while queue:
            current = queue.pop()
            if current in seen:
                continue
            seen.add(current)
            queue += next((z.get("links", []) for z in sectors if z.get("id") == current), [])
        check(seen == sector_ids, "secteurs non reliés entre eux")

    sorties = doc["sorties"]
    check(isinstance(sorties, list) and len(sorties) == 4, "quatre sorties attendues")
    paliers = []
    for i, m in enumerate(sorties if isinstance(sorties, list) else []):
        where = f"sortie {i + 1}"
        if not keys(m, ["id", "world", "order", "title", "sector", "classification", "status", "palier", "brief",
                        "objectives", "extraction", "hold", "elite_at"], where):
            continue
        ids += [m["id"], m["world"]]
        check(m["order"] == i + 1, f"{where} : ordre attendu {i + 1}")
        check(m["world"] == f"apres-{i + 1}", f"{where} : monde apres-{i + 1} attendu")
        check(m["sector"] in sector_ids, f"{where} : secteur inconnu")
        check(m["classification"] == "ORI", f"{where} : classement ORI attendu")
        check(m["status"] in STATUSES, f"{where} : statut inconnu")
        check(isinstance(m["palier"], int) and 0 <= m["palier"] <= 9, f"{where} : palier 0 à 9 attendu")
        paliers.append(m["palier"])
        text(m["title"], where + ".title")
        text(m["brief"], where + ".brief")
        check('"' + m["id"] + '"' in world, f"{where} : identifiant absent du code")
        check(m["title"] in world and m["brief"] in world, f"{where} : titre ou consigne absent du code")
        check('"apres-"+(i+1)' in world, f"{where} : identifiant de monde non construit dans le code")
        objectives = m["objectives"]
        check(isinstance(objectives, list) and 3 <= len(objectives) <= 4, f"{where} : trois à quatre objectifs attendus")
        in_sector = [o for o in objectives if isinstance(o, dict) and o.get("zone") == m["sector"]] if isinstance(objectives, list) else []
        check(len(in_sector) >= 2, f"{where} : au moins deux objectifs dans le secteur de la sortie")
        number(m["elite_at"], where + ".elite_at", 1)
        hold = m["hold"]
        if keys(hold, ["objective", "duration", "range", "power", "breaches", "status"], where + ".hold"):
            check(isinstance(hold["objective"], int) and isinstance(objectives, list) and 1 <= hold["objective"] <= len(objectives),
                  f"{where} : objectif à tenir inconnu")
            number(hold["duration"], where + ".hold.duration", 1)
            number(hold["range"], where + ".hold.range", 1)
            check(hold["status"] == "PROVISOIRE", f"{where} : durée de tenue à marquer PROVISOIRE")
            if keys(hold["power"], ["label", "zone", "x", "y"], where + ".hold.power"):
                check(hold["power"]["zone"] in sector_ids and hold["power"]["label"] in world, f"{where} : mise sous tension absente du code")
            check(isinstance(hold["breaches"], list) and all(isinstance(b, dict) and 0 < b.get("at", 0) < hold["duration"]
                                                              for b in hold["breaches"]), f"{where} : contacts de brèche hors de la tenue")
        for k, o in enumerate(objectives if isinstance(objectives, list) else []):
            spot = f"{where}, objectif {k + 1}"
            if not keys(o, ["id", "label", "zone", "x", "y"], spot):
                continue
            ids.append(o["id"])
            check(o["zone"] in sector_ids, f"{spot} : secteur inconnu")
            number(o["x"], spot + ".x")
            number(o["y"], spot + ".y")
            check(o["label"] in world, f"{spot} : libellé absent du code")
            zone = next((z for z in sectors if isinstance(z, dict) and z.get("id") == o["zone"]), None)
            if zone and isinstance(o["x"], (int, float)) and isinstance(o["y"], (int, float)):
                check(o["x"] <= zone["width"] and o["y"] <= zone["height"], f"{spot} : hors des limites du secteur")
        if keys(m["extraction"], ["zone", "x", "y", "label"], where + ".extraction"):
            check(m["extraction"]["zone"] in sector_ids, f"{where} : extraction dans un secteur inconnu")
            check(m["extraction"]["label"] in world, f"{where} : libellé d'extraction absent du code")
    check(paliers == sorted(set(paliers)), "paliers de horde non strictement croissants")
    check("[" + ",".join(str(p) for p in paliers) + "]" in world, "paliers absents du code")

    squad = doc["squad"]
    check(isinstance(squad, list) and len(squad) == 3, "trois équipiers attendus")
    for i, member in enumerate(squad if isinstance(squad, list) else []):
        where = f"équipier {i + 1}"
        if not keys(member, ["id", "name", "role", "classification", "visual"], where):
            continue
        ids.append(member["id"])
        check(member["classification"] == "ORI", f"{where} : classement ORI attendu")
        check(member["visual"] in VISUALS, f"{where} : visuel BLOCKOUT attendu")
        check('"' + member["name"] + '"' in world, f"{where} : nom absent du code")

    duplicates = sorted({i for i in ids if ids.count(i) > 1})
    check(not duplicates, f"identifiants en double : {duplicates}")
    check(all(isinstance(i, str) and re.fullmatch(r"[a-z0-9_-]+", i) for i in ids), "identifiant mal formé")

    # Le statut « tested » exige les trois preuves : pilote scripté, mort, sauvegardes fabriquées.
    check(doc.get("save", {}).get("version") == 2 and "APRES_VERSION=2" in campaign, "version de sauvegarde : 2 attendue, dans le registre et le code")
    check(doc.get("save", {}).get("version_1") == "migrée" and "migrateV1" in campaign
          and (ROOT / "prototype" / "world-apres-v1.mjs").is_file(), "migration des sauvegardes de version 1 absente")
    # Quatrième sortie et bilan final : même format de sauvegarde, cadre admis, bilan codé et décrit.
    check(doc.get("save", {}).get("sorties") and "apres-[1-4]" in frame, "quatrième sortie : cadre ou note de sauvegarde absents")
    check(doc["rules"].get("final_report") and "export function apresFinal" in campaign, "bilan final de campagne absent")
    tested = doc["status"] == "tested" or any(isinstance(x, dict) and x.get("status") == "tested" for x in sectors + sorties)
    if tested:
        proof = code.get("prototype/campagne-apres-v142.test.mjs", "")
        for needle, label in [("apresTour(", "pilote scripté"), ("Mort définitive", "test de mort"),
                              ("sauvegardes fabriquées", "refus des sauvegardes fabriquées"),
                              ("Anciennes sauvegardes (version 1)", "migration des anciennes sauvegardes"),
                              ("Point à tenir", "point à tenir"), ("quatre difficultés", "pilote dans les quatre difficultés"),
                              ("Bilan final de campagne", "bilan final de campagne"),
                              ("version 2 à trois sorties", "relecture des sauvegardes à trois sorties")]:
            check(needle in proof, f"statut tested sans preuve : {label}")
        check("readApres(storage)" in code.get("scripts/sim_campagne_apres_v142.mjs", ""),
              "statut tested sans relecture de sauvegarde dans le pilote")


if __name__ == "__main__":
    main()
    if errors:
        print("FAIL content-campagne-apres v1.42")
        for message in errors:
            print(" - " + message)
        sys.exit(1)
    print("PASS content-campagne-apres v1.42 : 4 secteurs, 4 sorties à 4 objectifs, point à tenir, élite, bilan final, escouade originale, statuts et code concordants")
