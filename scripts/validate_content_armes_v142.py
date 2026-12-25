#!/usr/bin/env python3
"""Validateur du lot « Armes » v1.42 (BL-LORE-22). Sans dépendance externe.

Contrôle data/content-armes.v142.json : schéma, unicité des identifiants, statuts séparés, source
unique, et présence de chaque identifiant dans le code et dans le test. Ne certifie aucune fidélité.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/content-armes.v142.json").read_text(encoding="utf8"))
code = (ROOT / "prototype/armes-v142.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/armes-v142.test.mjs").read_text(encoding="utf8")
core = (ROOT / "prototype/core.mjs").read_text(encoding="utf8")
arsenal = (ROOT / "prototype/franchise-arsenal.mjs").read_text(encoding="utf8")
survival = (ROOT / "prototype/survival.mjs").read_text(encoding="utf8")
view = (ROOT / "prototype/view.mjs").read_text(encoding="utf8")

VERIF = "à vérifier sur l'œuvre"
CANON = {"canon_film": "film", "licensed_game": "jeu sous licence", "extended": "étendu", "ori": "ORI"}
PATTERNS = {"spread", "pierce", "burst", "rocket", "cone", "melee", "zone"}
PATTERN_STATS = {"spread": ["pellets", "arc"], "pierce": ["pierce"], "burst": ["burst"], "rocket": ["blast"],
                 "cone": ["half"], "melee": ["half", "stun"], "zone": ["zoneR", "zoneTicks"]}
BASE_STATS = ["mag", "interval", "reload", "range", "damage", "bonus"]
REQUIRED = ["id", "name", "source", "canon", "classement", "sourceStatus", "epoque", "pattern", "passive", "maxRank",
            "stats", "rangs", "evolution", "statut", "incendiaire", "blockout", "faits", "adaptation", "productionReady"]

def canon_of(source):
    if re.fullmatch(r"[FPC]\d\d", source): return "canon_film"
    if re.fullmatch(r"G\d\d", source): return "licensed_game"
    return "extended" if source == "EXT" else "ori" if source == "ORI" else None

def err(msg): errors.append(msg)

for key in ["version", "codesSource", "nouveauxCodes", "regleEpoque", "motifsNouveaux", "weapons", "balance_status"]:
    if key not in data: err(f"CHAMP MANQUANT: {key}")
if data.get("balance_status") != "not_measured_with_players": err("ÉQUILIBRAGE DÉCLARÉ SANS MESURE")
weapons = data.get("weapons", [])
if not 12 <= len(weapons) <= 20: err(f"NOMBRE D'ARMES HORS CIBLE: {len(weapons)}")
ids = [w.get("id") for w in weapons]
if len(set(ids)) != len(ids): err("IDENTIFIANTS EN DOUBLE")
names = [w.get("name") for w in weapons]
if len(set(names)) != len(names): err("NOMS EN DOUBLE")

# Aucun identifiant ne doit déjà exister dans les registres antérieurs.
earlier = {w["id"] for w in json.loads((ROOT / "data/weapons.json").read_text(encoding="utf8"))["weapons"]}
earlier |= {w["id"] for w in json.loads((ROOT / "data/franchise-arsenal.v125.json").read_text(encoding="utf8"))["weapons"]}
for i in set(ids) & earlier: err(f"IDENTIFIANT DÉJÀ UTILISÉ: {i}")

for code_id in data.get("nouveauxCodes", []):
    if code_id not in data.get("codesSource", {}) or f"{code_id}:" not in code: err(f"NOUVEAU CODE NON DOCUMENTÉ: {code_id}")
for motif in data.get("motifsNouveaux", []):
    if f'"{motif}"' not in core or f'"{motif}"' not in tests: err(f"MOTIF NOUVEAU NON CODÉ OU NON TESTÉ: {motif}")

for w in weapons:
    i = w.get("id", "?")
    for key in REQUIRED:
        if key not in w: err(f"{i}: champ manquant {key}")
    if any(key not in w for key in REQUIRED): continue
    if not re.fullmatch(r"weapon_[a-z0-9_]+", i): err(f"{i}: identifiant mal formé")
    # Source unique, connue, et classement cohérent.
    if not isinstance(w["source"], str) or w["source"] not in data["codesSource"]: err(f"{i}: source inconnue ou multiple")
    elif canon_of(w["source"]) != w["canon"]: err(f"{i}: classement incohérent avec la source")
    if CANON.get(w["canon"]) != w["classement"]: err(f"{i}: libellé de classement")
    if w["sourceStatus"] not in {"film_seen", "game_seen", "to_verify"}: err(f"{i}: sourceStatus")
    ep = w["epoque"]
    if not (ep.get("annee") is None or isinstance(ep.get("annee"), int)) or not ep.get("libelle") or ep.get("verification") != VERIF:
        err(f"{i}: époque")
    # Motif et statistiques.
    if w["pattern"] not in PATTERNS and w["pattern"] not in data["motifsNouveaux"]: err(f"{i}: motif inconnu")
    for k in BASE_STATS + PATTERN_STATS.get(w["pattern"], []):
        if not isinstance(w["stats"].get(k), (int, float)) or w["stats"][k] < 0: err(f"{i}: statistique {k}")
    if w["stats"].get("damage", 0) <= 0: err(f"{i}: une arme doit pouvoir tuer")
    if w["maxRank"] != 8 or w["rangs"] != [w["stats"].get("damage", 0) + r * w["stats"].get("bonus", 0) for r in range(8)]:
        err(f"{i}: table de rangs")
    evo = w["evolution"]
    if evo.get("weaponId") != i or evo.get("passiveId") != w["passive"] or not evo.get("name") or evo.get("canonStatus") != "gameplay_adaptation_not_canon":
        err(f"{i}: évolution")
    # Deux statuts séparés.
    st = w["statut"]
    if set(st) != {"regles", "visuel"} or st["regles"] not in {"coded", "tested"} or st["visuel"] != "BLOCKOUT": err(f"{i}: statuts")
    if w["productionReady"] is not False: err(f"{i}: productionReady")
    if st.get("regles") == "tested" and f'"{i}"' not in tests: err(f"{i}: déclaré tested sans test")
    # Faits rappelés de mémoire : tous à vérifier, sans citation.
    if not w["faits"] or any(f.get("verification") != VERIF or not f.get("texte") for f in w["faits"]): err(f"{i}: faits sans mention de vérification")
    if any(re.search(r'[«»"]', f.get("texte", "")) for f in w["faits"]): err(f"{i}: citation dans un fait")
    b = w["blockout"]
    if b.get("forme") not in {"lame", "barre", "tube", "bloc"} or not re.fullmatch(r"#[0-9a-f]{6}", str(b.get("teinte"))): err(f"{i}: blockout")
    # Présence dans le code, avec la même source.
    m = re.search(rf'^  {re.escape(i)}: \{{label: (".*?"), source: "(\w+)"', code, re.M)
    if not m: err(f"{i}: absent de prototype/armes-v142.mjs")
    else:
        if json.loads(m.group(1)) != w["name"]: err(f"{i}: nom différent dans le code")
        if m.group(2) != w["source"]: err(f"{i}: source différente dans le code")
        line = code[m.start():code.index("\n", m.start())]
        if f'pattern: "{w["pattern"]}"' not in line or 'visual: "BLOCKOUT"' not in line: err(f"{i}: motif ou statut visuel différent dans le code")
    if len(re.findall(rf'^  {re.escape(i)}: ', code, re.M)) != 2: err(f"{i}: attendu une définition et un tracé BLOCKOUT")

# Branchement dans le jeu.
for needle, src, label in [("...ARMES_V142_DEFS", core, "core.mjs"), ("...ARMES_V142_SOURCES", arsenal, "franchise-arsenal.mjs"),
                           ("armeAdmiseParEpoque(missionId, weaponId)", survival, "survival.mjs"),
                           ("armesV142MenuOptions()", view, "view.mjs"), ("drawArmeBlockout(ctx,s)", view, "view.mjs")]:
    if needle not in src: err(f"BRANCHEMENT MANQUANT: {label}")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS content-armes v1.42 : {len(weapons)} armes, statuts séparés, source unique, identifiants présents dans le code. Aucune fidélité visuelle certifiée.")
