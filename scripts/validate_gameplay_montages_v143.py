#!/usr/bin/env python3
"""Valide le registre des montages de terrain v1.43 (bible 179 §3 et §6).

Vérifie le schéma de data/gameplay-montages.v143.json, que chaque recette existe dans le code
(prototype/montages-v143.mjs), que ses deux armes existent déjà dans le prototype, que le nom est celui
d'un « montage de terrain » sans désignation de modèle, que tout reste provisoire et hors production, et
que le test boucle sur chaque recette. Aucune dépendance externe. Ne déclare ni équilibrage ni fidélité.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/gameplay-montages.v143.json").read_text(encoding="utf8"))
code = (ROOT / "prototype/montages-v143.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/montages-v143.test.mjs").read_text(encoding="utf8")
core = (ROOT / "prototype/core.mjs").read_text(encoding="utf8")
save = (ROOT / "prototype/save.mjs").read_text(encoding="utf8")
weapons = "".join(p.read_text(encoding="utf8") for p in (ROOT / "prototype").glob("*.mjs") if not p.name.endswith(".test.mjs") and p.name != "montages-v143.mjs")

if data.get("version") != "1.43": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("provisional") is not True or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : PROVISOIRE, HORS PRODUCTION, NON MESURÉ ATTENDUS")
rule = data.get("rule", {})
if rule.get("rank") != 8 or rule.get("random") is not False or rule.get("statBonus") is not False: errors.append("RÈGLE INATTENDUE")
entries = data.get("entries", [])
if not 2 <= len(entries) <= 3: errors.append("DEUX OU TROIS RECETTES ATTENDUES")
ids = [x.get("id") for x in entries]
if len(set(ids)) != len(ids): errors.append("IDS EN DOUBLE")
if ["montage_" + m for m in re.findall(r'^  m\("(\w+)"', code, re.M)] != ids: errors.append("REGISTRE ET CODE DIFFÈRENT")
used = set()
for x in entries:
    cid = x.get("id", "?")
    if not re.fullmatch(r"montage_[a-z_]+", cid): errors.append(f"{cid} : ID INVALIDE")
    name = x.get("name", "")
    if not name.startswith("Montage de terrain : "): errors.append(f"{cid} : NOM « Montage de terrain » ATTENDU")
    if re.search(r"\d|\b[A-Z]{2,}\b", name): errors.append(f"{cid} : DÉSIGNATION DE MODÈLE INTERDITE DANS LE NOM")
    if x.get("status") != "ORI_GAMEPLAY" or x.get("canon") != "ori": errors.append(f"{cid} : CRÉATION ORIGINALE DE JEU ATTENDUE")
    if x.get("provisional") is not True or x.get("productionReady") is not False: errors.append(f"{cid} : PROVISOIRE ET HORS PRODUCTION ATTENDUS")
    if x.get("rules_status") != "tested" or x.get("visual_status") != "none_blockout": errors.append(f"{cid} : STATUTS")
    parts = x.get("parts", [])
    if len(parts) != 2 or parts[0] == parts[1]: errors.append(f"{cid} : DEUX ARMES DISTINCTES ATTENDUES")
    for w in parts:
        if not re.search(r"\b" + re.escape(w) + r"\s*:", weapons): errors.append(f"{cid} : ARME ABSENTE DU PROTOTYPE {w}")
        if w in used: errors.append(f"{cid} : {w} DANS DEUX RECETTES")
        used.add(w)
    for k in ["sphere", "era", "source", "note"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")
for marker in ["appliquerMontage(s,event)", "montagesTenus(s))fireWeapon", "montageTient(s,id)"]:
    if marker not in core: errors.append(f"CROCHET ABSENT DE core.mjs : {marker}")
if "montagesValides(d,weaponMagazine)" not in save: errors.append("CONTRÔLE DE SAUVEGARDE ABSENT")
for marker in ["for (const recipe of MONTAGES)", "montagesRegistry()", "restoreRun(serializeRun(s))", "montages de terrain/"]:
    if marker not in tests: errors.append(f"TEST ABSENT : {marker}")

if errors:
    print("ÉCHEC — montages de terrain v1.43"); [print(" -", e) for e in errors]; sys.exit(1)
print(f"OK — montages de terrain v1.43 : {len(entries)} recettes, créations originales provisoires, sans visuel propre ni équilibrage mesuré.")
