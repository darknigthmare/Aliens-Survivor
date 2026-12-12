#!/usr/bin/env python3
"""Valide le registre des castes v1.42 (BL-LORE-22, bible 176 §2).

Vérifie le schéma de data/content-castes.v142.json, l'unicité des ids, les deux statuts séparés
(règles, visuel BLOCKOUT), et que chaque id du registre existe dans le code (prototype/castes-v142.mjs)
et qu'un test le couvre quand il est déclaré « tested ». Aucune dépendance externe.
Ce validateur ne déclare aucune fidélité : ni des noms, ni des sources, ni du visuel.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/content-castes.v142.json").read_text(encoding="utf8"))
code = (ROOT / "prototype/castes-v142.mjs").read_text(encoding="utf8")
tests = (ROOT / "prototype/castes-v142.test.mjs").read_text(encoding="utf8")
roster_code = (ROOT / "prototype/franchise-roster.mjs").read_text(encoding="utf8")
art_code = (ROOT / "prototype/franchise-art.mjs").read_text(encoding="utf8")
v125 = json.loads((ROOT / "data/franchise-roster.v125.json").read_text(encoding="utf8"))

VERIFY = "à vérifier sur l'œuvre"
CANON = {"canon_film", "licensed_game", "extended", "ori"}
REQUIRED = ["id", "name", "family", "source", "work", "era", "edition", "canon", "sourceStatus", "verification",
            "behavior", "stats", "rules_status", "visual_status", "look", "productionReady"]
STATS = ["hp", "r", "speed", "damage", "xp"]

def canon_of(source):
    if re.fullmatch(r"[FPC]\d\d", source): return "canon_film"
    if re.fullmatch(r"G\d\d", source): return "licensed_game"
    return "extended" if source == "EXT" else "ori" if source == "ORI" else None

if data.get("version") != "1.42" or data.get("ticket") != "BL-LORE-22":
    errors.append("VERSION OU TICKET INATTENDU")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
castes = data.get("castes", [])
if not 12 <= len(castes) <= 20:
    errors.append(f"NOMBRE D'ENTRÉES HORS 12-20 : {len(castes)}")
ids = [x.get("id") for x in castes]
if len(set(ids)) != len(ids):
    errors.append("IDS EN DOUBLE")
old_ids = {r["id"] for r in v125["roster"]}
new_arch, reused_arch = data.get("newArchetypes", {}), data.get("reusedArchetypes", [])
code_ids = ["fr_" + x for x in re.findall(r'^  c\("(\w+)"', code, re.M)]
if code_ids != ids:
    errors.append(f"REGISTRE ET CODE DIFFÈRENT : {sorted(set(ids) ^ set(code_ids))}")
code_shapes = set(re.findall(r"^  (blk_\w+)\(", code, re.M))

for x in castes:
    cid = x.get("id", "?")
    missing = [k for k in REQUIRED if k not in x]
    if missing:
        errors.append(f"{cid} : CHAMPS MANQUANTS {missing}"); continue
    if not re.fullmatch(r"fr_[a-z0-9_]+", cid): errors.append(f"{cid} : ID INVALIDE")
    if cid in old_ids: errors.append(f"{cid} : ID DÉJÀ DANS LE REGISTRE v1.25")
    for k in ["name", "family", "work", "era", "edition"]:
        if not isinstance(x[k], str) or not x[k].strip(): errors.append(f"{cid} : {k} VIDE")
    if x["source"] not in data.get("sources", {}): errors.append(f"{cid} : CODE D'ŒUVRE NON DOCUMENTÉ {x['source']}")
    if x["canon"] not in CANON or canon_of(x["source"]) != x["canon"]: errors.append(f"{cid} : CLASSEMENT INCOHÉRENT AVEC LA SOURCE")
    if x["verification"] != VERIFY: errors.append(f"{cid} : MENTION DE VÉRIFICATION ABSENTE")
    if x["sourceStatus"] in ("film_seen", "game_seen"): errors.append(f"{cid} : STATUT DE SOURCE AFFIRMÉ SANS VÉRIFICATION")
    if x["source"] == "ORI" and x["sourceStatus"] == "film_seen": errors.append(f"{cid} : ORI AVEC film_seen")
    if x["rules_status"] not in ("coded", "tested"): errors.append(f"{cid} : STATUT DE RÈGLES INVALIDE")
    if x["visual_status"] != "BLOCKOUT": errors.append(f"{cid} : LE VISUEL DOIT RESTER BLOCKOUT")
    if x["productionReady"] is not False: errors.append(f"{cid} : productionReady DOIT ÊTRE false")
    b = x["behavior"]
    if not isinstance(b, dict) or b.get("status") != "ADAPTED_GAMEPLAY" or not b.get("note"):
        errors.append(f"{cid} : COMPORTEMENT NON MARQUÉ ADAPTED_GAMEPLAY"); continue
    arch = b.get("archetype")
    if b.get("new") != (arch in new_arch) or (arch not in new_arch and arch not in reused_arch):
        errors.append(f"{cid} : ARCHÉTYPE INCONNU {arch}")
    if arch in new_arch and not re.search(rf"^\s*{arch}: step\w+|\b{arch}: step\w+", code, re.M):
        errors.append(f"{cid} : COMPORTEMENT NOUVEAU {arch} NON CODÉ")
    if arch in reused_arch and not re.search(rf'kind === "{arch}"|^  {arch}: "', roster_code, re.M):
        errors.append(f"{cid} : ARCHÉTYPE RÉUTILISÉ {arch} ABSENT DE franchise-roster.mjs")
    st = x["stats"]
    if sorted(st) != sorted(STATS) or not all(isinstance(st[k], (int, float)) and not isinstance(st[k], bool) for k in STATS):
        errors.append(f"{cid} : STATISTIQUES INCOMPLÈTES"); continue
    if not (st["hp"] > 0 and 0 < st["r"] <= 17 and st["speed"] >= 0 and st["damage"] >= 0 and st["xp"] >= 0):
        errors.append(f"{cid} : STATISTIQUES HORS BORNES")
    look = x["look"]
    if look.get("blockout") is not True or look.get("shape") not in code_shapes or not all(re.fullmatch(r"#[0-9a-f]{6}", look.get(k, "")) for k in ("body", "accent")):
        errors.append(f"{cid} : SILHOUETTE BLOCKOUT INVALIDE")
    # « tested » exige que l'id soit cité dans le fichier de test, ou couvert par une boucle sur toutes les castes.
    if x["rules_status"] == "tested" and f'"{cid}"' not in tests and "for (const id of CASTE_IDS)" not in tests:
        errors.append(f"{cid} : DÉCLARÉ tested SANS TEST")

for arch in new_arch:
    if f"comportement nouveau" not in tests or not any(c["behavior"]["archetype"] == arch for c in castes if isinstance(c.get("behavior"), dict)):
        errors.append(f"COMPORTEMENT NOUVEAU SANS ENTRÉE OU SANS TEST : {arch}")
presence = data.get("presence", {})
for film, horde in presence.get("filmSurvivals", {}).items():
    for h in horde:
        entry = next((c for c in castes if c["id"] == h["type"]), None)
        if not entry or entry["source"] != film: errors.append(f"SURVIE DE FILM {film} : {h['type']} N'EST PAS DE CE FILM")
arch = presence.get("archives", {})
if sorted(arch.get("heavy", []) + arch.get("light", [])) != sorted(ids):
    errors.append("ARCHIVES : TOUTES LES CASTES DOIVENT Y ÊTRE TIRABLES")
for needle, src, label in [("castes-v142.mjs", roster_code, "franchise-roster.mjs"), ("CASTE_SHAPES", art_code, "franchise-art.mjs")]:
    if needle not in src: errors.append(f"BRANCHEMENT ABSENT DANS {label}")
if re.search(r"drawImage|new Image|\.png|\.jpg|\.webp", code): errors.append("LE MODULE NE DOIT CHARGER AUCUNE IMAGE")

if errors:
    print("\n".join("FAIL " + e for e in errors)); sys.exit(1)
by_source = {}
for x in castes: by_source[x["source"]] = by_source.get(x["source"], 0) + 1
print(f"PASS castes v1.42 : {len(castes)} entrées ({', '.join(f'{k} {v}' for k, v in sorted(by_source.items()))}), "
      f"{len(new_arch)} comportements nouveaux, visuel BLOCKOUT, sources à vérifier sur l'œuvre.")
