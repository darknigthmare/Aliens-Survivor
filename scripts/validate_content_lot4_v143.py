#!/usr/bin/env python3
"""Valide le registre du quatrième lot de contenu v1.43 (BL-LORE-22 et 23, suite de la bible 178 §10).

Vérifie le schéma de data/content-lot4.v143.json, l'unicité des ids, les deux statuts séparés (règles,
visuel BLOCKOUT), que chaque id existe dans le code (prototype/contenu-lot4-v143.mjs), que le test du lot
boucle sur chaque famille, que les registres antérieurs ne portent aucun de ces ids, que les castes ne
sortent que dans les Archives, que les PNJ à poste fixe sont des archétypes génériques tous codés et testés,
et qu'un outil employé comme arme porte la mention « outil détourné ».
Aucune dépendance externe. Ce validateur ne déclare aucune fidélité : ni des noms, ni des sources, ni du visuel.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/content-lot4.v143.json").read_text(encoding="utf8"))
code = (ROOT / "prototype/contenu-lot4-v143.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/contenu-lot4-v143.test.mjs").read_text(encoding="utf8")
VERIFY = "à vérifier sur l'œuvre"
FAMILIES = ["service", "neutre"]
NAMED = re.compile(r"ripley|newt|burke|hicks|hudson|vasquez|gorman|bishop|\bash\b|dallas|\bkane\b|lambert|parker|brett|clemens|dillon|golic|morse|andrews|\bcall\b|johner|vriess|purvis|\bshaw\b|vickers|daniels|tennessee|\brain\b|\bandy\b|amanda|samuels|waits", re.I)

def canon_of(source):
    if re.fullmatch(r"[FPC]\d\d", source): return "canon_film"
    if re.fullmatch(r"G\d\d", source): return "licensed_game"
    return "extended" if source == "EXT" else "ori" if source == "ORI" else None

if data.get("version") != "1.43" or data.get("tickets") != ["BL-LORE-22", "BL-LORE-23"]:
    errors.append("VERSION OU TICKETS INATTENDUS")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
sources = data.get("sources", {})
castes = data.get("castes", {}).get("entries", [])
armes = data.get("armes", {}).get("entries", [])
pnj = data.get("pnj", {}).get("entries", [])
if not castes: errors.append("AUCUNE CASTE")
if not armes: errors.append("AUCUNE ARME")
if not pnj: errors.append("AUCUN PNJ")
ids = [x.get("id") for x in castes + armes + pnj]
if len(set(ids)) != len(ids): errors.append("IDS EN DOUBLE")

def common(x, statuses=("tested",)):
    cid = x.get("id", "?")
    if x.get("verification") != VERIFY: errors.append(f"{cid} : MENTION DE VÉRIFICATION ABSENTE")
    if x.get("rules_status") not in statuses: errors.append(f"{cid} : STATUT DE RÈGLES INATTENDU")
    if x.get("visual_status") != "BLOCKOUT": errors.append(f"{cid} : STATUT VISUEL DOIT ÊTRE BLOCKOUT")
    if x.get("productionReady") is not False: errors.append(f"{cid} : productionReady DOIT ÊTRE false")
    if x.get("source") not in sources: errors.append(f"{cid} : CODE D'ŒUVRE NON DOCUMENTÉ")
    elif canon_of(x["source"]) != x.get("canon"): errors.append(f"{cid} : CLASSEMENT INCOHÉRENT AVEC LA SOURCE")
    if x.get("sourceStatus") != "to_verify": errors.append(f"{cid} : sourceStatus DOIT ÊTRE to_verify")
    for k in ["name", "work"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")

# ---- Castes : comportement réutilisé, Archives seulement ----------------------------------------------
code_castes = ["fr_" + m for m in re.findall(r'^  c\("(\w+)"', code, re.M)]
if code_castes != [x.get("id") for x in castes]: errors.append("CASTES : REGISTRE ET CODE DIFFÈRENT")
presence = data.get("castes", {}).get("presence", {})
if presence.get("filmSurvivals") != {} or "closedMaps" in presence: errors.append("CASTES : ARCHIVES SEULEMENT (ni Survie de film, ni carte)")
if presence.get("archives", {}).get("mission") != "mission_salvage": errors.append("CASTES : CONTRAT DES ARCHIVES ATTENDU")
for x in castes:
    common(x)
    cid = x.get("id", "?")
    if not re.fullmatch(r"fr_[a-z0-9_]+", cid): errors.append(f"{cid} : ID INVALIDE")
    if x.get("source") == "ORI": errors.append(f"{cid} : UNE CASTE DE CE LOT A UNE ŒUVRE SOURCE")
    for k in ["family", "era", "edition"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")
    b = x.get("behavior", {})
    if b.get("archetype") not in data["castes"].get("reusedArchetypes", []) or b.get("new") is not False or b.get("status") != "ADAPTED_GAMEPLAY":
        errors.append(f"{cid} : COMPORTEMENT NON DÉCLARÉ COMME RÉUTILISÉ ET ADAPTÉ")
    st = x.get("stats", {})
    if any(not isinstance(st.get(k), (int, float)) or st[k] <= 0 for k in ["hp", "r", "speed", "damage", "xp"]): errors.append(f"{cid} : STATISTIQUES")
    look = x.get("look", {})
    if look.get("blockout") is not True or not str(look.get("shape", "")).startswith("blk_"): errors.append(f"{cid} : FORME BLOCKOUT")

# ---- Armes : motif existant ---------------------------------------------------------------------------
code_armes = re.findall(r'^  (weapon_\w+): w\(', code, re.M)
if code_armes != [x.get("id") for x in armes]: errors.append("ARMES : REGISTRE ET CODE DIFFÈRENT")
if data.get("armes", {}).get("newPatterns") != []: errors.append("ARMES : AUCUN MOTIF NOUVEAU ATTENDU")
for x in armes:
    common(x)
    cid = x.get("id", "?")
    if x.get("source") == "ORI": errors.append(f"{cid} : UNE ARME DE CE LOT A UNE ŒUVRE SOURCE")
    p = x.get("pattern", {})
    if p.get("id") not in {"spread", "pierce", "burst", "rocket", "cone", "melee", "zone"} or p.get("new") is not False: errors.append(f"{cid} : MOTIF")
    if not isinstance(x.get("era"), int): errors.append(f"{cid} : ÉPOQUE")
    st = x.get("stats", {})
    if any(not isinstance(st.get(k), (int, float)) for k in ["mag", "interval", "reload", "range", "damage", "bonus"]): errors.append(f"{cid} : STATISTIQUES")
    if not isinstance(x.get("blockout"), dict): errors.append(f"{cid} : TRACÉ BLOCKOUT")

# ---- PNJ : quatre familles, archétypes génériques, « tested » seulement si le comportement est codé ----
code_pnj = ["pnj_" + m for m in re.findall(r'^  n\("(\w+)"', code, re.M)]
if code_pnj != [x.get("id") for x in pnj]: errors.append("PNJ : REGISTRE ET CODE DIFFÈRENT")
block = data.get("pnj", {})
coded = block.get("codedBehaviors", [])
if list(block.get("families", {})) != FAMILIES: errors.append("PNJ : DEUX FAMILLES ATTENDUES")
if block.get("mechanism", {}).get("new") is not True: errors.append("PNJ : LE MÉCANISME DOIT ÊTRE DÉCLARÉ NOUVEAU")
for f in FAMILIES:
    if not any(x.get("family") == f for x in pnj): errors.append(f"PNJ : FAMILLE VIDE {f}")
lot3 = {x["id"]: x for x in json.loads((ROOT / "data/content-lot3.v142.json").read_text(encoding="utf8"))["pnj"]["entries"]}
if sorted(x.get("realise") for x in pnj) != sorted(i for i, x in lot3.items() if x["rules_status"] == "specified"): errors.append("PNJ : CHAQUE RÔLE « specified » DU TROISIÈME LOT DOIT ÊTRE RÉALISÉ UNE FOIS")
for x in pnj:
    common(x)
    if x.get("contracts") != ["mission_salvage"]: errors.append(f"{x.get('id')} : ARCHIVES SEULEMENT")
    cid = x.get("id", "?")
    if not re.fullmatch(r"pnj_[a-z0-9_]+", cid): errors.append(f"{cid} : ID INVALIDE")
    if x.get("hostile") is not False or x.get("individual") != "ori": errors.append(f"{cid} : NON HOSTILE ET INDIVIDU ORIGINAL ATTENDUS")
    if NAMED.search(x.get("name", "")) or NAMED.search(x.get("role", "")): errors.append(f"{cid} : PERSONNAGE NOMMÉ INTERDIT")
    if x.get("family") not in FAMILIES: errors.append(f"{cid} : FAMILLE INCONNUE")
    b = x.get("behavior", {})
    if b.get("id") not in block.get("behaviors", {}): errors.append(f"{cid} : COMPORTEMENT INCONNU")
    is_coded = b.get("id") in coded
    if b.get("coded") is not is_coded: errors.append(f"{cid} : DRAPEAU coded INCOHÉRENT")
    if x.get("rules_status") != ("tested" if is_coded else "specified"): errors.append(f"{cid} : STATUT DE RÈGLES INCOHÉRENT AVEC LE CODE")
    contracts = x.get("contracts")
    if not isinstance(contracts, list) or (is_coded and not contracts) or (not is_coded and contracts): errors.append(f"{cid} : CONTRATS INCOHÉRENTS AVEC LE STATUT")
    for k in ["role", "era", "note"]:
        if not isinstance(x.get(k), str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")
    look = x.get("look", {})
    if look.get("blockout") is not True or look.get("shape") not in {"carre", "losange", "cercle", "croix"}: errors.append(f"{cid} : FORME BLOCKOUT")

for marker in ["for (const x of LOT4_CASTES)", "for (const id of LOT4_ARMES_IDS)", "for (const x of LOT4_PNJ)", "lot4Registry()", "pnj_armurier_comptoir", "pnj_technicien_poste", "pnj_pillard_guetteur"]:
    if marker not in tests: errors.append(f"TEST ABSENT : {marker}")
for b in coded:
    if f'"{b}"' not in tests and f"({b})" not in tests and "x.behavior" not in tests: errors.append(f"COMPORTEMENT NON TESTÉ : {b}")
for x in armes:
    if bool(x.get("tool")) != ("outil détourné" in x.get("adaptation", "")): errors.append(f"{x.get('id')} : MENTION « outil détourné » INCOHÉRENTE")
seegson = (ROOT / "prototype/seegson-contract.mjs").read_text(encoding="utf8")
for i in ids:
    if f'"{i}"' in seegson: errors.append(f"{i} : IDENTIFIANT DÉJÀ RÉSERVÉ PAR LE CONTRAT SEEGSON")
for old in ["content-castes.v142.json", "content-armes.v142.json", "content-archetypes.v142.json", "content-lot2.v142.json", "content-lot3.v142.json", "franchise-roster.v125.json", "franchise-arsenal.v125.json", "weapons.json"]:
    text = (ROOT / "data" / old).read_text(encoding="utf8")
    for i in ids:
        if f'"{i}"' in text: errors.append(f"{i} : DÉJÀ DANS {old}")
if "film_seen" in json.dumps(data) or "game_seen" in json.dumps(data): errors.append("film_seen / game_seen INTERDITS DANS CE LOT (tout est à vérifier)")

if errors:
    print("ÉCHEC — quatrième lot de contenu v1.43"); [print(" -", e) for e in errors]; sys.exit(1)
n_coded = sum(1 for x in pnj if x.get("rules_status") == "tested")
print(f"OK — quatrième lot v1.43 : {len(castes)} castes, {len(armes)} armes, {len(pnj)} PNJ à poste fixe ({n_coded} testés) ; visuel BLOCKOUT, tout à vérifier sur l'œuvre.")
