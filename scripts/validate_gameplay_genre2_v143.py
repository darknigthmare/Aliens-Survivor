#!/usr/bin/env python3
"""Valide le registre du second lot de mécaniques de genre v1.43 (bible 179 §3 : Survie de quinze
minutes, objets posés dans des lieux nommés, largage de réquisition payant).

Vérifie le schéma de data/gameplay-genre2.v143.json, que chaque valeur du registre est celle du code
(lue en exécutant les modules), que la chronologie courte est bien celle de 30 minutes divisée par deux,
les statuts PROVISOIRE et BLOCKOUT, que les crochets annoncés existent dans les fichiers du moteur et y
restent peu nombreux, que les modules ne tirent jamais dans le générateur de la partie, que la carte
« après la purge » reste déclarée non codée, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/gameplay-genre2.v143.json").read_text(encoding="utf8"))

if data.get("version") != "1.43": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if len(data.get("decisions", [])) != 3: errors.append("TROIS DÉCISIONS ATTENDUES")
for path in data.get("modules", []) + data.get("tests", []):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if len(data.get("modules", [])) != 4 or len(data.get("tests", [])) != 1: errors.append("QUATRE MODULES ET UN TEST ATTENDUS")

BLOCS = ("courte", "lieux", "largage")
for bloc in BLOCS:
    b = data.get(bloc, {})
    if b.get("status") != "PROVISOIRE": errors.append(f"{bloc} : STATUT DOIT ÊTRE PROVISOIRE")
    if b.get("visual_status") != "BLOCKOUT": errors.append(f"{bloc} : VISUEL DOIT ÊTRE BLOCKOUT")
    if b.get("rules_status") != "tested": errors.append(f"{bloc} : STATUT DE RÈGLES INATTENDU")
    if not b.get("rule"): errors.append(f"{bloc} : RÈGLE ABSENTE")
    if not isinstance(b.get("values"), dict) or not b["values"]: errors.append(f"{bloc} : VALEURS ABSENTES")

courte = data.get("courte", {}).get("values", {})
if courte.get("minutes") != 15 or courte.get("facteur") != 2: errors.append("SURVIE COURTE : QUINZE MINUTES, FACTEUR DEUX")
if len(data.get("courte", {}).get("selection", [])) != 3: errors.append("SURVIE COURTE : OPTION, RÉGLAGE ET PARAMÈTRE D'ADRESSE ATTENDUS")
if not data.get("courte", {}).get("records", {}).get("storageKey"): errors.append("SURVIE COURTE : CLÉ DES MEILLEURS RÉSULTATS ABSENTE")
places = data.get("lieux", {}).get("places", [])
if [p.get("id") for p in places] != ["armurerie", "infirmerie", "atelier"]: errors.append("LIEUX : armurerie, infirmerie, atelier ATTENDUS")
for p in places:
    if p.get("status") != "PROVISOIRE" or p.get("visual_status") != "BLOCKOUT" or not p.get("name") or not p.get("effect"): errors.append(f"{p.get('id')} : STATUTS, NOM OU EFFET")
lieux = data.get("lieux", {}).get("values", {})
if (lieux.get("min"), lieux.get("max")) != (2, 3): errors.append("LIEUX : DEUX OU TROIS PAR CARTE")
largage = data.get("largage", {})
if largage.get("oncePerRun") is not True: errors.append("LARGAGE : UNE FOIS PAR PARTIE")
lv = largage.get("values", {})
if not (isinstance(lv.get("cost"), int) and lv["cost"] > 0): errors.append("LARGAGE : COÛT ENTIER POSITIF")
if not lv.get("delaySeconds", 0) > 0 or lv.get("choices") != 3: errors.append("LARGAGE : DÉLAI D'ARRIVÉE ET TROIS CHOIX")
deferred = data.get("deferred", [])
if [d.get("id") for d in deferred] != ["carte_retournee"] or deferred[0].get("status") != "non codé": errors.append("CARTE RETOURNÉE : DOIT RESTER DÉCLARÉE NON CODÉE")

# ---- Les valeurs du registre sont celles du code --------------------------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {COURTE, COURTE_CLE} from "./prototype/survie-courte-v143.mjs";
import {LIEUX, LIEU_DEFS} from "./prototype/survie-lieux-v143.mjs";
import {LARGAGE, LARGAGE_ETATS} from "./prototype/survie-largage-v143.mjs";
import {genre2Admis, genre2ParDefaut} from "./prototype/survie-genre2-v143.mjs";
import {SURVIVAL, SURVIVAL_ELITE_TIMES} from "./prototype/survival.mjs";
import {PURGE} from "./prototype/survie-purge-v143.mjs";
import {BUTIN} from "./prototype/survie-butin-v143.mjs";
import {FILM_MISSIONS} from "./prototype/franchise-roster.mjs";
import {create} from "./prototype/core.mjs";
console.log(JSON.stringify({courte: COURTE, lieux: LIEUX, largage: LARGAGE, cle: COURTE_CLE, etats: LARGAGE_ETATS,
  places: LIEU_DEFS.map(d => [d.id, d.label]), survival: SURVIVAL, elites: SURVIVAL_ELITE_TIMES, purge: PURGE.countdownSeconds,
  plaque: BUTIN.tagCredits, defaut: genre2ParDefaut(), reference: create(12345, "weapon_m41a", "mission_survival").genre2,
  admis: ["mission_survival", ...FILM_MISSIONS].every(m => genre2Admis(m)),
  exclus: ["mission_survival_apc", "mission_survival_endless", "mission_extract"].some(m => genre2Admis(m)) || genre2Admis("mission_survival", {daily: "2026-12-12"})}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    for bloc in BLOCS:
        live = {k: v for k, v in code[bloc].items() if k not in ("status", "visual")}
        if live != data[bloc]["values"]: errors.append(f"{bloc} : REGISTRE ET CODE DIFFÈRENT")
        if code[bloc].get("status") != "PROVISOIRE" or code[bloc].get("visual") != "BLOCKOUT": errors.append(f"{bloc} : STATUTS DU CODE")
    c, sv = code["courte"], code["survival"]
    if any(c[k] * c["facteur"] != sv[k] for k in ("duration", "bossAt", "extractAt")) or [t * c["facteur"] for t in c["eliteTimes"]] != code["elites"]:
        errors.append("SURVIE COURTE : LA CHRONOLOGIE N'EST PAS CELLE DE 30 MINUTES À LA MÊME PROPORTION")
    if c["purgeCountdown"] != code["purge"] or c["purgeCountdown"] <= 30: errors.append("SURVIE COURTE : COMPTE À REBOURS DE PURGE")
    if code["cle"] != data["courte"]["records"]["storageKey"]: errors.append("SURVIE COURTE : CLÉ DES MEILLEURS RÉSULTATS")
    if code["places"] != [[p["id"], p["name"]] for p in places]: errors.append("LIEUX : REGISTRE ET CODE DIFFÈRENT")
    if code["etats"] != largage.get("states"): errors.append("LARGAGE : ÉTATS")
    if code["largage"]["cost"] > 12 * code["plaque"]: errors.append("LARGAGE : COÛT HORS DE PORTÉE DES PLAQUES D'UNE PARTIE")
    if code["defaut"] is not None or code["reference"] is not None: errors.append("ACTIVATION : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LE LOT")
    if not code["admis"] or code["exclus"]: errors.append("CONTRATS : SURVIE DE HADLEY ET SURVIES DE FILM SEULEMENT, HORS DÉFI QUOTIDIEN")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"genre2[A-Z]\w+|Genre2\w*|courte[A-Z]\w+|largage[A-Z]\w+|survie-(?:genre2|courte|lieux|largage)-v143|duree-survie")
LIMITES = {"prototype/core.mjs": 9, "prototype/save.mjs": 2, "prototype/view.mjs": 7, "prototype/meta.mjs": 3, "prototype/index.html": 1}
if set(data.get("hooks", {})) != set(LIMITES): errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    lines = [l for l in text.splitlines() if NAMES.search(l)]
    if len(lines) > LIMITES.get(path, 0): errors.append(f"{path} : {len(lines)} LIGNES DE CROCHET ({LIMITES.get(path, 0)} AU PLUS)")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
for path in data.get("modules", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", text.split("\n\n", 1)[-1] if False else re.sub(r"^//.*$", "", text, flags=re.M)):
        errors.append(f"{path} : TIRAGE OU DÉPENDANCE INTERDITE")
    if "PROVISOIRE" not in text or "BLOCKOUT" not in text: errors.append(f"{path} : MENTIONS PROVISOIRE ET BLOCKOUT ATTENDUES")
    if "drawImage" in text: errors.append(f"{path} : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
for path in data.get("modules", []) + data.get("tests", []):
    if re.search(r"retourn|apres-purge|apresPurge", (ROOT / path).read_text(encoding="utf8"), re.I): errors.append(f"{path} : LA CARTE RETOURNÉE NE DOIT PAS ÊTRE EXPOSÉE")
if data.get("save", {}).get("fields") != ["genre2"]: errors.append("SAUVEGARDE : CHAMP genre2")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("ancienne sauvegarde", "restoreRun(serializeRun(", "une fois par partie", "score conservé", "comportement antérieur", "parties de référence", "snapshot(c), snapshot(a)", "assert.throws"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")
if len(data.get("limits", [])) < 5: errors.append("LIMITES NON DÉCLARÉES")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS gameplay genre2 v1.43 : Survie de {courte['minutes']} minutes, {len(places)} lieux nommés, largage à {lv['cost']} crédits, toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; carte retournée non codée")
