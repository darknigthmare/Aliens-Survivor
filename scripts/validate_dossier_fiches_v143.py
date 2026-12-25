#!/usr/bin/env python3
"""Valide le registre des fiches de Dossier du contenu v1.42 et v1.43 (data/dossier-fiches.v143.json).

Vérifie le schéma, l'unicité des ids, le classement, le statut BLOCKOUT et la mention « à vérifier sur
l'œuvre » de chaque fiche, la longueur du texte (deux ou trois phrases, puis le statut), que chaque entrée
des registres de contenu v1.42 et v1.43 a sa fiche, que le module verrouillé dossier-sheets.mjs ne dépend pas
du nouveau, et que le test boucle sur chaque fiche. Aucune dépendance externe. Ce validateur ne déclare
aucune fidélité : ni des noms, ni des sources, ni du visuel.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
load = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf8"))
data = load("dossier-fiches.v143.json")
code = (ROOT / "prototype/dossier-fiches-v143.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/dossier-fiches-v143.test.mjs").read_text(encoding="utf8")
VERIFY = "à vérifier sur l'œuvre"
CLASSES = {"canon_film": "film", "licensed_game": "jeu sous licence", "extended": "étendu", "ori": "ORI"}
FAMILIES = ["caste", "arme", "archetype", "faction", "carte", "pnj"]
TAIL = f" Statut : BLOCKOUT, {VERIFY}."

def canon_of(source):
    if re.fullmatch(r"[FPC]\d\d", source): return "canon_film"
    if re.fullmatch(r"G\d\d", source): return "licensed_game"
    return "extended" if source == "EXT" else "ori"

if data.get("version") != "1.43" or data.get("productionReady") is not False or data.get("lockedCountUntouched") is not True:
    errors.append("EN-TÊTE INATTENDU")
if data.get("classements") != CLASSES: errors.append("CLASSEMENTS INATTENDUS")
fiches = data.get("fiches", [])
ids = [f.get("id") for f in fiches]
if not fiches or len(set(ids)) != len(ids): errors.append("FICHES ABSENTES OU IDS EN DOUBLE")
if data.get("total") != len(fiches): errors.append("TOTAL INCOHÉRENT")
counts = data.get("counts", {})
if list(counts) != FAMILIES: errors.append("FAMILLES INATTENDUES")
for fam in FAMILIES:
    if counts.get(fam) != sum(1 for f in fiches if f.get("famille") == fam) or not counts.get(fam): errors.append(f"DÉCOMPTE {fam}")
sources = data.get("sources", {})
for f in fiches:
    fid = f.get("id", "?")
    if not re.fullmatch(r"fiche:(%s):[a-z0-9_]+" % "|".join(FAMILIES), fid): errors.append(f"{fid} : ID INVALIDE")
    if not isinstance(f.get("title"), str) or not f["title"].strip(): errors.append(f"{fid} : NOM VIDE")
    if f.get("source") not in sources or f.get("sourceLabel") != sources.get(f.get("source")): errors.append(f"{fid} : SOURCE")
    if f.get("canon") not in CLASSES or f.get("classement") != CLASSES.get(f.get("canon")): errors.append(f"{fid} : CLASSEMENT")
    elif f["canon"] not in (canon_of(f.get("source", "")), "ori"): errors.append(f"{fid} : CLASSEMENT INCOHÉRENT AVEC LA SOURCE")
    if f.get("statut") != "BLOCKOUT" or f.get("verification") != VERIFY: errors.append(f"{fid} : STATUT")
    text = f.get("text", "")
    if not text.endswith(TAIL): errors.append(f"{fid} : LE TEXTE N'AFFICHE PAS SON STATUT"); continue
    body = text[:-len(TAIL)]
    n = len(re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ý])", body))
    if n < 2 or n > 3 or not 120 <= len(body) <= 520: errors.append(f"{fid} : DEUX OU TROIS PHRASES ATTENDUES ({n}, {len(body)} caractères)")
    d = f.get("dossierId")
    if d is not None and not re.fullmatch(r"(enemy|weapon|place):[a-z0-9_]+", d): errors.append(f"{fid} : DOSSIER")

# Couverture : chaque entrée des registres de contenu a sa fiche.
def need(fam, key):
    if f"fiche:{fam}:{key}" not in ids: errors.append(f"FICHE ABSENTE : {fam} {key}")
for x in load("content-castes.v142.json").get("castes", load("content-castes.v142.json").get("entries", [])): need("caste", x["id"])
for x in load("content-armes.v142.json")["weapons"]: need("arme", x["id"])
for name in ["content-lot2.v142.json", "content-lot3.v142.json", "content-lot4.v143.json"]:
    reg = load(name)
    for x in reg["castes"]["entries"]: need("caste", x["id"])
    for x in reg["armes"]["entries"]: need("arme", x["id"])
    for x in reg.get("pnj", {}).get("entries", []): need("pnj", x["id"])

if "dossier-fiches-v143" in (ROOT / "prototype/dossier-sheets.mjs").read_text(encoding="utf8"): errors.append("LE MODULE VERROUILLÉ NE DOIT PAS DÉPENDRE DES NOUVELLES FICHES")
panel = (ROOT / "prototype/meta-panel.mjs").read_text(encoding="utf8")
for marker in ["ficheV143ParDossier", "repertoireV143"]:
    if marker not in panel: errors.append(f"CROCHET D'AFFICHAGE ABSENT : {marker}")
    if marker not in code: errors.append(f"FONCTION ABSENTE : {marker}")
for marker in ["for (const f of FICHES_V143())", "fichesV143Registry()", "reachableDossiers()"]:
    if marker not in tests: errors.append(f"TEST ABSENT : {marker}")
if "film_seen" in json.dumps(data) or "game_seen" in json.dumps(data): errors.append("film_seen / game_seen INTERDITS")

if errors:
    print("ÉCHEC — fiches de Dossier v1.43"); [print(" -", e) for e in errors]; sys.exit(1)
print(f"OK — fiches de Dossier v1.43 : {len(fiches)} fiches (" + ", ".join(f"{k} {counts[k]}" for k in FAMILIES) + ") ; BLOCKOUT, tout à vérifier sur l'œuvre ; décompte verrouillé intact.")
