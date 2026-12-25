#!/usr/bin/env python3
"""Valide le registre du second lot de contenu v1.42 (BL-LORE-22 et 23, bible 178 §7 point 4).

Vérifie le schéma de data/content-lot2.v142.json, l'unicité des ids, les deux statuts séparés (règles,
visuel BLOCKOUT), que chaque id existe dans le code (prototype/contenu-lot2-v142.mjs), que le test du lot
boucle sur chaque famille, et que les registres du premier lot ne portent aucun de ces ids.
Aucune dépendance externe. Ce validateur ne déclare aucune fidélité : ni des noms, ni des sources, ni du visuel.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/content-lot2.v142.json").read_text(encoding="utf8"))
code = (ROOT / "prototype/contenu-lot2-v142.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/contenu-lot2-v142.test.mjs").read_text(encoding="utf8")
VERIFY = "à vérifier sur l'œuvre"

def canon_of(source):
    if re.fullmatch(r"[FPC]\d\d", source): return "canon_film"
    if re.fullmatch(r"G\d\d", source): return "licensed_game"
    return "extended" if source == "EXT" else "ori" if source == "ORI" else None

if data.get("version") != "1.42" or data.get("tickets") != ["BL-LORE-22", "BL-LORE-23"]:
    errors.append("VERSION OU TICKETS INATTENDUS")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
sources = data.get("sources", {})
castes = data.get("castes", {}).get("entries", [])
armes = data.get("armes", {}).get("entries", [])
cartes = data.get("cartes", [])
if not 8 <= len(castes) <= 12: errors.append(f"CASTES HORS 8-12 : {len(castes)}")
if not 6 <= len(armes) <= 10: errors.append(f"ARMES HORS 6-10 : {len(armes)}")
if len(cartes) != 1: errors.append(f"CARTES : 1 ATTENDUE, {len(cartes)}")
ids = [x.get("id") for x in castes + armes + cartes]
if len(set(ids)) != len(ids): errors.append("IDS EN DOUBLE")

def common(x, canon_key="canon"):
    cid = x.get("id", "?")
    if x.get("verification") != VERIFY: errors.append(f"{cid} : MENTION DE VÉRIFICATION ABSENTE")
    if x.get("rules_status") != "tested": errors.append(f"{cid} : STATUT DE RÈGLES INATTENDU")
    if x.get("visual_status") != "BLOCKOUT": errors.append(f"{cid} : STATUT VISUEL DOIT ÊTRE BLOCKOUT")
    if x.get("productionReady") is not False: errors.append(f"{cid} : productionReady DOIT ÊTRE false")
    if x.get("source") not in sources: errors.append(f"{cid} : CODE D'ŒUVRE NON DOCUMENTÉ")
    elif canon_of(x["source"]) != x.get(canon_key): errors.append(f"{cid} : CLASSEMENT INCOHÉRENT AVEC LA SOURCE")
    if x.get("sourceStatus") == "film_seen" and x.get(canon_key) == "ori": errors.append(f"{cid} : ORI NE PORTE PAS film_seen")
    if x.get("sourceStatus") != "to_verify": errors.append(f"{cid} : sourceStatus DOIT ÊTRE to_verify")
    for k in ["name", "work"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")

code_castes = ["fr_" + m for m in re.findall(r'^  c\("(\w+)"', code, re.M)]
if code_castes != [x.get("id") for x in castes]: errors.append("CASTES : REGISTRE ET CODE DIFFÈRENT")
for x in castes:
    common(x)
    cid = x.get("id", "?")
    if not re.fullmatch(r"fr_[a-z0-9_]+", cid): errors.append(f"{cid} : ID INVALIDE")
    for k in ["family", "era", "edition"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")
    b = x.get("behavior", {})
    if b.get("archetype") not in data["castes"].get("reusedArchetypes", []) or b.get("new") is not False or b.get("status") != "ADAPTED_GAMEPLAY":
        errors.append(f"{cid} : COMPORTEMENT NON DÉCLARÉ COMME RÉUTILISÉ ET ADAPTÉ")
    st = x.get("stats", {})
    if any(not isinstance(st.get(k), (int, float)) or st[k] <= 0 for k in ["hp", "r", "speed", "damage", "xp"]): errors.append(f"{cid} : STATISTIQUES")
    look = x.get("look", {})
    if look.get("blockout") is not True or not str(look.get("shape", "")).startswith("blk_"): errors.append(f"{cid} : FORME BLOCKOUT")

code_armes = re.findall(r'^  (weapon_\w+): w\(', code, re.M)
if code_armes != [x.get("id") for x in armes]: errors.append("ARMES : REGISTRE ET CODE DIFFÈRENT")
if data.get("armes", {}).get("newPatterns") != []: errors.append("ARMES : AUCUN MOTIF NOUVEAU ATTENDU")
for x in armes:
    common(x)
    cid = x.get("id", "?")
    p = x.get("pattern", {})
    if p.get("id") not in {"spread", "pierce", "burst", "rocket", "cone", "melee", "zone"} or p.get("new") is not False: errors.append(f"{cid} : MOTIF")
    if not isinstance(x.get("era"), int): errors.append(f"{cid} : ÉPOQUE")
    st = x.get("stats", {})
    if any(not isinstance(st.get(k), (int, float)) for k in ["mag", "interval", "reload", "range", "damage", "bonus"]): errors.append(f"{cid} : STATISTIQUES")
    if not isinstance(x.get("blockout"), dict): errors.append(f"{cid} : TRACÉ BLOCKOUT")

for c in cartes:
    common(c, "placeCanon")
    cid = c.get("id", "?")
    if c.get("missionId") not in code: errors.append(f"{cid} : CONTRAT ABSENT DU CODE")
    if c.get("fidelity") != "ADAPTED" or c.get("faithful") is not False: errors.append(f"{cid} : LE PLAN DOIT ÊTRE ADAPTED ET NON FIDÈLE")
    if c.get("frame") != "simulation" or c.get("scenarioCanon") != "ori" or c.get("layoutCanon") != "ori": errors.append(f"{cid} : CADRE OU CLASSEMENT DU SCÉNARIO")
    if len(c.get("objectives", [])) != 3: errors.append(f"{cid} : TROIS OBJECTIFS ATTENDUS")
    ref = c.get("pilot", {}).get("reference", {})
    if ref.get("state") != "won" or ref.get("bossDefeated") is not True: errors.append(f"{cid} : PILOTE DE RÉFÉRENCE NON GAGNANT")

for marker in ["for (const x of LOT2_CASTES)", "for (const id of LOT2_ARMES_IDS)", "playLot2Map(LOT2_PILOT.seed)", "lot2Registry()"]:
    if marker not in tests: errors.append(f"TEST ABSENT : {marker}")
for old in ["content-castes.v142.json", "content-armes.v142.json", "content-cartes-fermees.v142.json"]:
    text = (ROOT / "data" / old).read_text(encoding="utf8")
    for i in ids + [c.get("missionId") for c in cartes]:
        if f'"{i}"' in text: errors.append(f"{i} : DÉJÀ DANS {old}")
if "film_seen" in json.dumps(data): errors.append("film_seen INTERDIT DANS CE LOT (tout est à vérifier)")

if errors:
    print("ÉCHEC — second lot de contenu v1.42"); [print(" -", e) for e in errors]; sys.exit(1)
print(f"OK — second lot v1.42 : {len(castes)} castes, {len(armes)} armes, {len(cartes)} carte fermée ; règles testées, visuel BLOCKOUT, tout à vérifier sur l'œuvre.")
