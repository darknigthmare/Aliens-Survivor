#!/usr/bin/env python3
"""Valide le registre des quartiers des mondes de campagne v1.44 (bible 181, décisions 57 à 60 et 64).

Vérifie le schéma de data/level-monde-quartiers.v144.json, que le registre est celui du code (lu en
exécutant le module sur tous les mondes du jeu), que chaque plan passe le validateur de plan (bible 181
§7, transposée), que les règles chiffrées sont celles de data/level-terrain.v144.json converties par les
deux constantes annoncées, les statuts PROVISOIRE et BLOCKOUT, que les crochets annoncés existent dans
world-engine.mjs et world-view.mjs et y restent peu nombreux, que le module ne tire jamais au hasard,
qu'une partie créée sans l'interrupteur de la vue ne porte pas les quartiers, qu'une sauvegarde sans le
champ se relit, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni performance, ni fidélité visuelle, ni essai en navigateur.
"""
import json, math, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-monde-quartiers.v144.json").read_text(encoding="utf8"))
terrain = json.loads((ROOT / "data/level-terrain.v144.json").read_text(encoding="utf8"))

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if data.get("performance_status") != "not_measured": errors.append("PERFORMANCE : non mesurée")
if data.get("status") != "PROVISOIRE" or data.get("visual_status") != "BLOCKOUT" or data.get("rules_status") != "tested": errors.append("STATUTS PROVISOIRE, BLOCKOUT, tested ATTENDUS")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if data.get("decisions") != [57, 58, 59, 60, 64]: errors.append("DÉCISIONS 57 À 60 ET 64 ATTENDUES")
if not (ROOT / "scripts/build_level_monde_quartiers_v144.mjs").is_file(): errors.append("SCRIPT DE RÉGÉNÉRATION DU REGISTRE ABSENT")
if len(data.get("plan_figures", {})) < 3: errors.append("CHIFFRES DE PLAN À DÉCLARER")
if data.get("modules") != ["prototype/monde-quartiers-v144.mjs"] or data.get("tests") != ["prototype/monde-quartiers-v144.test.mjs"]: errors.append("UN MODULE ET UN TEST ATTENDUS")
for path in data.get("modules", []) + data.get("tests", []) + [data.get("source_register", "")]:
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if data.get("save", {}).get("fields") != ["mondeQuartiers"]: errors.append("SAUVEGARDE : CHAMP mondeQuartiers")
if len(data.get("limits", [])) < 6 or len(data.get("not_coded", [])) < 3: errors.append("LIMITES ET PARTS NON CODÉES À DÉCLARER")
if len(data.get("validation", {}).get("checks", [])) < 6: errors.append("VALIDATION : SIX CONTRÔLES AU MOINS")
if [r.get("id") for r in data.get("rules", [])] != ["porte", "obscurite", "generateur", "acces", "repere", "flaque", "vapeur", "appui"]: errors.append("RÈGLES : HUIT ATTENDUES")

# ---- Règles chiffrées : celles du registre de terrain, converties ---------------------------------------
source = {k: v for e in terrain.get("elements", []) for k, v in e.get("values", {}).items()}
for key, value in data.get("source_values", {}).items():
    if source.get(key) != value: errors.append(f"VALEUR SOURCE {key} : {value} ICI, {source.get(key)} DANS LE REGISTRE DE TERRAIN")
values, src = data.get("values", {}), data.get("source_values", {})
mpp, pas = data.get("units", {}).get("metresParPixel", {}).get("value"), data.get("units", {}).get("pasParSeconde", {}).get("value")
if (mpp, pas) != (0.048, 60) or values.get("metresParPixel") != mpp or values.get("pasParSeconde") != pas: errors.append("UNITÉS : 0,048 M PAR PIXEL ET 60 PAS PAR SECONDE")
proche = lambda a, b: a is not None and b is not None and abs(a - b) < 1e-9
attendu = {"gestePortee": src.get("gestePortee", 0) * 0.048, "generateurPortee": src.get("generateurPortee", 0) * 0.048, "obscurRayon": src.get("obscurRayon", 0) * 0.048,
           "portePressionPortee": src.get("portePressionPortee", 0) * 0.048, "porteTenue": src.get("porteTenueTicks", 0) / 60, "porteDelai": src.get("porteDelaiTicks", 0) / 60,
           "generateurDuree": src.get("generateurTicks", 0) / 60, "portePv": src.get("portePv"), "portePressionMax": src.get("portePressionMax"),
           "obscurVoile": src.get("obscurVoile"), "porteLargeurMax": src.get("porteLargeurMax"), "portePressionParSeconde": 60,
           # Décision 64 : flaques d'acide et vapeur.
           "flaqueChance": src.get("flaqueChance"), "flaqueMax": src.get("flaqueMax"), "flaqueDegatsJoueur": src.get("flaqueDegatsJoueur"), "flaqueDegatsEnnemi": src.get("flaqueDegatsEnnemi"),
           "flaqueRayon": src.get("flaqueRayon", 0) * 0.048, "flaqueExclusion": src.get("flaqueExclusion", 0) * 0.048, "flaqueDuree": src.get("flaqueTicks", 0) / 60, "flaqueIntervalle": src.get("flaqueIntervalle", 0) / 60,
           "vapeurDuree": src.get("vapeurTicks", 0) / 60, "vapeurDelai": src.get("vapeurDelaiTicks", 0) / 60, "vapeurIntervalle": src.get("vapeurIntervalle", 0) / 60,
           "vapeurPortee": src.get("vapeurPortee", 0) * 0.048, "vapeurPoussee": src.get("vapeurPoussee", 0) * 0.048, "conduiteDemi": src.get("conduiteDemi", 0) * 0.048,
           "vapeurDemiAngle": src.get("vapeurDemiAngle"), "vapeurDegatsJoueur": src.get("vapeurDegatsJoueur"), "vapeurDegatsEnnemi": src.get("vapeurDegatsEnnemi")}
# Points d'appui (15 décembre 2026) : sentinelle fixe sur socle des Survies (registre de terrain) et tir de la
# sentinelle du moteur des Survies (core.mjs), relus dans le code source.
core = (ROOT / "prototype/core.mjs").read_text(encoding="utf8")
moteur = data.get("source_engine_values", {})
for key, needle in (("sentinelleDegats", "damage:turret.damage ?? 7"), ("sentinelleIntervalleTicks", "circuitInterval(turret.interval??18"), ("sentinelleRotationParPas", "const turnPerTick = Math.PI / 30")):
    if needle not in core: errors.append(f"SENTINELLE DES SURVIES : « {needle} » ABSENT DE core.mjs")
if moteur.get("sentinelleDegats") != 7 or moteur.get("sentinelleIntervalleTicks") != 18 or not proche(moteur.get("sentinelleRotationParPas"), math.pi / 30):
    errors.append("SENTINELLE DES SURVIES : CHIFFRES DU MOTEUR")
attendu.update({"appuiPortee": src.get("soclePortee", 0) * 0.048, "appuiDuree": src.get("sentinelleTicks", 0) / 60, "appuiMunitions": src.get("sentinelleMunitions"),
                "appuiDegats": moteur.get("sentinelleDegats"), "appuiIntervalle": moteur.get("sentinelleIntervalleTicks", 0) / 60, "appuiRotation": moteur.get("sentinelleRotationParPas", 0) * 60})
for key, value in attendu.items():
    if not proche(values.get(key), value): errors.append(f"VALEUR {key} : {values.get(key)}, ATTENDU {value}")
if set(values) - set(attendu) - {"revision", "metresParPixel", "pasParSeconde"}: errors.append("VALEURS : CHIFFRE SANS ORIGINE DÉCLARÉE")

# ---- Le registre est celui du code ; chaque plan est valide ---------------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {hadley} from "./prototype/world-hadley.mjs";
import {hadleyHorde} from "./prototype/world-horde.mjs";
import {otherWorlds} from "./prototype/world-sites.mjs";
import {APRES_WORLDS} from "./prototype/world-apres.mjs";
import {beginWorld, encodeWorld, decodeWorld, WARRIOR_METRES_PER_PIXEL} from "./prototype/world-engine.mjs";
import {TICK} from "./prototype/core.mjs";
import {MONDE_QUARTIERS, GRAMMAIRES_MONDE, mondeQuartiersRegistre, validerMondeQuartiers, mondeQuartiersParDefaut, activerMondeQuartiers, mondeQuartiersCreer} from "./prototype/monde-quartiers-v144.mjs";
const mondes = [hadley, hadleyHorde, ...otherWorlds, ...APRES_WORLDS];
const defaut = mondeQuartiersParDefaut();
const reference = mondes.filter(w => Object.hasOwn(beginWorld(w), "mondeQuartiers")).map(w => w.id);
const anciennes = mondes.filter(w => !w.apres).map(w => [w.id, encodeWorld(beginWorld(w))]);
activerMondeQuartiers(true);
const reprises = anciennes.filter(([id, texte]) => { const s = decodeWorld(texte, mondes.find(w => w.id === id)); return !s || Object.hasOwn(s, "mondeQuartiers"); }).map(([id]) => id);
const neuves = mondes.filter(w => JSON.stringify(beginWorld(w).mondeQuartiers) !== JSON.stringify(mondeQuartiersCreer(w))).map(w => w.id);
const relues = mondes.filter(w => !w.apres).filter(w => !decodeWorld(encodeWorld(beginWorld(w)), w)?.mondeQuartiers).map(w => w.id);
activerMondeQuartiers(false);
const {source, sourceMoteur, status, visual, ...values} = MONDE_QUARTIERS;
console.log(JSON.stringify({worlds: mondeQuartiersRegistre(mondes), values, source, sourceMoteur, status, visual, grammars: GRAMMAIRES_MONDE, ids: mondes.map(w => w.id),
  invalides: mondes.map(w => [w.id, validerMondeQuartiers(w).raisons]).filter(([, r]) => r.length), defaut, reference, reprises, neuves, relues,
  vehicules: mondes.flatMap(w => w.vehicles.map(v => v.zone)), constantes: [WARRIOR_METRES_PER_PIXEL, TICK]}));
"""], cwd=ROOT, capture_output=True, text=True)
worlds = data.get("worlds", [])
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    if code["worlds"] != worlds: errors.append("MONDES : REGISTRE ET CODE DIFFÈRENT")
    if code["values"] != values or code["source"] != src or code.get("sourceMoteur") != data.get("source_engine_values"): errors.append("VALEURS : REGISTRE ET CODE DIFFÈRENT")
    if code["status"] != "PROVISOIRE" or code["visual"] != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["grammars"] != data.get("grammars") or list(code["grammars"]) != terrain.get("grammaires"): errors.append("GRAMMAIRES : CELLES DU REGISTRE DE TERRAIN")
    if code["constantes"] != [mpp, pas]: errors.append("UNITÉS : CONSTANTES DU DÉPÔT DIFFÉRENTES")
    if [w.get("id") for w in worlds] != code["ids"]: errors.append("MONDES : TOUS LES MONDES DU JEU, DANS L'ORDRE")
    if code["invalides"]: errors.append(f"PLAN REFUSÉ PAR LE VALIDATEUR : {code['invalides']}")
    if code["defaut"] is not False or code["reference"]: errors.append("ACTIVATION : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LES QUARTIERS")
    if code["reprises"]: errors.append(f"REPRISE : ANCIENNE SAUVEGARDE REFUSÉE OU DOTÉE DES QUARTIERS {code['reprises']}")
    if code["neuves"] or code["relues"]: errors.append(f"CRÉATION OU RELECTURE AVEC QUARTIERS : {code['neuves']} {code['relues']}")
    vehicules = set(code["vehicules"])
    for w in worlds:
        for q in w["zones"]:
            if (q["doors"] or q["generator"]) and q["id"] in vehicules: errors.append(f"{q['id']} : PORTE OU GÉNÉRATEUR DANS UNE ZONE À VÉHICULES")

# ---- Contenu du registre --------------------------------------------------------------------------------
grammaires = set(data.get("grammars", {}))
portes, conduites, zones = [], [], 0
for w in worlds:
    noyaux = [q for q in w.get("zones", []) if q.get("core")]
    if len(noyaux) != 1 or noyaux[0]["id"] != w.get("core") or noyaux[0].get("dark"): errors.append(f"{w.get('id')} : UN NOYAU ÉCLAIRÉ, LA ZONE DE DÉPART")
    if sorted(w.get("order", [])) != sorted(q["id"] for q in w.get("zones", [])) or w.get("order", [None])[0] != w.get("core"): errors.append(f"{w.get('id')} : ORDRE D'OUVERTURE")
    for q in w.get("zones", []):
        zones += 1
        if q.get("grammar") not in grammaires: errors.append(f"{q.get('id')} : GRAMMAIRE")
        if len(q.get("landmarks", [])) < 2: errors.append(f"{q.get('id')} : DEUX REPÈRES NOMMÉS AU MOINS")
        if q.get("grammar") == "ruche" and (not q.get("dark") or q.get("doors") or q.get("generator")): errors.append(f"{q.get('id')} : RUCHE ÉTEINTE, SANS PORTE NI GÉNÉRATEUR")
        if q.get("grammar") == "epave" and q.get("generator"): errors.append(f"{q.get('id')} : ÉPAVE SANS GÉNÉRATEUR")
        if q.get("generator") and not q.get("dark"): errors.append(f"{q.get('id')} : GÉNÉRATEUR EN ZONE ÉCLAIRÉE")
        if q.get("grammar") == "epave" and q.get("doors"): errors.append(f"{q.get('id')} : ÉPAVE SANS PORTE")
        if w.get("id", "").startswith("apres-") and q.get("doors"): errors.append(f"{q.get('id')} : PAS DE PORTE DANS « APRÈS »")
        for c in q.get("pipes", []):
            conduites.append((w["id"], c["id"]))
            if q.get("grammar") != "dedale" or abs(c.get("dx", 0)) + abs(c.get("dy", 0)) != 1: errors.append(f"{c.get('id')} : CONDUITE HORS DÉDALE OU SENS DU JET")
        for d in q.get("doors", []):
            portes.append((w["id"], d["id"]))
            if d.get("axis") not in ("h", "v") or not 0 < d.get("width", 0) <= values.get("porteLargeurMax", 0) or not d.get("name"): errors.append(f"{d.get('id')} : AXE, LARGEUR OU NOM")
    for lock in w.get("locks", []):
        if lock.get("from") not in w.get("order", []) or lock.get("to") not in w.get("order", []) or not lock.get("label"): errors.append(f"{w.get('id')} : VERROU D'ACCÈS")
if len(set(portes)) != len(portes) or len(set(conduites)) != len(conduites): errors.append("PORTES OU CONDUITES : IDENTIFIANT EN DOUBLE DANS UN MONDE")
if not conduites: errors.append("CONDUITES ATTENDUES")
regle = next((r for r in data.get("rules", []) if r.get("id") == "porte"), {})
if sorted({w for w, _ in portes}) != sorted(regle.get("worlds", [])): errors.append("PORTES : MONDES ANNONCÉS PAR LA RÈGLE")
if not portes or not any(w.get("locks") for w in worlds) or not any(q.get("dark") for w in worlds for q in w["zones"]): errors.append("PORTES, VERROUS ET ZONES ÉTEINTES ATTENDUS")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"monde[A-Z]\w+|MondeQuartiers|\.mondeQuartiers\b|monde-quartiers-v144")
LIMITES = {"prototype/world-engine.mjs": 10, "prototype/world-view.mjs": 3}  # 10 depuis la décision 64 : fonction locale voit()
if "prototype/world-engine.mjs" not in data.get("hook_uses", {}): errors.append("USAGES DE voit() À DÉCLARER")
if set(data.get("hooks", {})) != set(LIMITES): errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    lines = [l for l in text.splitlines() if NAMES.search(l)]
    if len(lines) > LIMITES.get(path, 0): errors.append(f"{path} : {len(lines)} LIGNES DE CROCHET ({LIMITES.get(path, 0)} AU PLUS)")
for path in sorted((ROOT / "prototype").glob("*.mjs")):
    rel = "prototype/" + path.name
    if rel in LIMITES or path.name.startswith("monde-quartiers-v144"): continue
    if NAMES.search(path.read_text(encoding="utf8")): errors.append(f"{rel} : CROCHET HORS DES FICHIERS ANNONCÉS")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
module = (ROOT / "prototype/monde-quartiers-v144.mjs").read_text(encoding="utf8")
code_seul = re.sub(r"^\s*//.*$", "", module, flags=re.M)
if re.search(r"\brng\b|Math\.random|Date\.now|performance\.now|from \"\./core\.mjs\"|from \"\./terrain-v144\.mjs\"", code_seul): errors.append("MODULE : TIRAGE, HORLOGE OU DÉPENDANCE INTERDITE")
if sorted(re.findall(r"from \"(\./[\w.-]+)\"", code_seul)) != ["./anim-props-v171.mjs", "./field-cues.mjs", "./liquides-v173.mjs", "./lumiere-v172.mjs", "./props-v170.mjs", "./world-contacts.mjs", "./world-engine.mjs"]: errors.append("MODULE : DÉPENDANCES INATTENDUES")  # v1.70 : props-v170 ; v1.71 : anim-props-v171 (dessin seul)
for needle in ("PROVISOIRE", "BLOCKOUT", "ORIGINAL"):
    if needle not in module: errors.append(f"MODULE : MENTION {needle} ATTENDUE")
if "drawImage" in module: errors.append("MODULE : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("registre de terrain", "ancienne sauvegarde", "decodeWorld(encodeWorld(", "parties de référence", "un état abîmé est refusé", "le noyau est toujours éclairé",
               "la ruche est toujours éteinte", "porte sans la largeur du passage", "porte dans un mur", "pas de chemin du noyau à l'extraction", "quartier jamais relié au noyau",
               "aucune issue", "Passage occupé", "trois comptés", "trente secondes", "le retour n'est jamais verrouillé", "quartiers=0", "Extraction réussie", "evenodd", "drawImage",
               "décision 64", "créature retenue", "ne frappe plus à travers", "flaqueChance", "n'en laisse pas", "conduite hors d'un dédale industriel", "pas de porte dans une épave", "jetsRepos", "ellipse", "point d'appui", "appuis=0", "épuisé", "sans point d'appui"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level monde quartiers v1.44 : {len(worlds)} mondes, {zones} zones avec grammaire et repères, {len({p for _, p in portes})} portes à sceller, "
      f"{len({c for _, c in conduites})} conduites de vapeur, flaques d'acide hors extérieur "
      f"({', '.join(regle['worlds'])}), {sum(1 for w in worlds for q in w['zones'] if q['dark'])} zones éteintes, "
      f"{sum(1 for w in worlds for q in w['zones'] if q['generator'])} tableaux, {sum(len(w['locks']) for w in worlds)} accès verrouillés par objectif ; "
      f"valeurs du registre de terrain converties, toutes PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
