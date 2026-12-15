#!/usr/bin/env python3
"""Valide le registre du terrain utilisable v1.44 (bible 181 §5, décision 59 : porte à sceller, bouche à
souder, flaque d'acide, jet de vapeur, cuve inflammable, zone éteinte, générateur, point d'appui).

Vérifie le schéma de data/level-terrain.v144.json, que chaque valeur du registre est celle du code (lue
en exécutant le module), les statuts PROVISOIRE et BLOCKOUT, qu'une partie de référence ne porte pas le
terrain, que les crochets annoncés existent dans les fichiers du moteur et y restent peu nombreux, que
le module ne tire jamais dans le générateur de la partie et ne dépend pas du moteur, et que les tests
existent ; que sur le plan en quartiers le terrain est créé depuis le descripteur du plan, sur la grille de
128 × 88 cases, avec des portes de trois cases, et qu'il suit l'ouverture des quartiers. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-terrain.v144.json").read_text(encoding="utf8"))

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("decision") != 59: errors.append("DÉCISION 59 ATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
elif "Décision 59 : terrain utilisable" not in (ROOT / data["bible"]).read_text(encoding="utf8"): errors.append("BIBLE : DÉCISION 59 INTROUVABLE")
for path in data.get("modules", []) + data.get("tests", []):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if len(data.get("modules", [])) != 1 or len(data.get("tests", [])) != 1: errors.append("UN MODULE ET UN TEST ATTENDUS")

IDS = ["porte", "bouche", "flaque", "vapeur", "cuve", "obscurite", "generateur", "appui"]
elements = data.get("elements", [])
if [e.get("id") for e in elements] != IDS: errors.append("ÉLÉMENTS : " + ", ".join(IDS) + " ATTENDUS")
for e in elements:
    nom = e.get("id")
    if e.get("status") != "PROVISOIRE": errors.append(f"{nom} : STATUT DOIT ÊTRE PROVISOIRE")
    if e.get("visual_status") != "BLOCKOUT": errors.append(f"{nom} : VISUEL DOIT ÊTRE BLOCKOUT")
    if e.get("rules_status") != "tested": errors.append(f"{nom} : STATUT DE RÈGLES INATTENDU")
    if not e.get("name") or not e.get("rule") or not e.get("limit"): errors.append(f"{nom} : NOM, RÈGLE OU LIMITE ABSENTS")
    if not isinstance(e.get("values"), dict) or not e["values"]: errors.append(f"{nom} : VALEURS ABSENTES")
derive = data.get("derive", {})
if not derive.get("rule") or not isinstance(derive.get("values"), dict): errors.append("DESCRIPTEUR DÉRIVÉ : RÈGLE ET VALEURS ATTENDUES")
if len(data.get("descriptor", {}).get("conventions", [])) < 6 or "quartiers" not in data.get("descriptor", {}).get("shape", ""):
    errors.append("DESCRIPTEUR : FORME ET CONVENTIONS ATTENDUES")

registre = {}
for bloc in [e.get("values", {}) for e in elements] + [derive.get("values", {})]:
    for k, v in (bloc or {}).items():
        if k in registre: errors.append(f"VALEUR EN DOUBLE : {k}")
        registre[k] = v
for k, v in registre.items():
    if k != "key" and not (isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0): errors.append(f"VALEUR NON POSITIVE : {k}")

# ---- Les valeurs du registre sont celles du code --------------------------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {TERRAIN, TERRAIN_BORNES, GRAMMAIRES, terrainAdmis, terrainParDefaut} from "./prototype/terrain-v144.mjs";
import {FILM_MISSIONS} from "./prototype/franchise-roster.mjs";
import {create, step} from "./prototype/core.mjs";
import {GRILLE_BASE, GRILLE_QUARTIERS} from "./prototype/grille-v144.mjs";
const actif = create(12345, "weapon_m41a", "mission_survival", undefined, {terrain: true});
const grand = create(12345, "weapon_m41a", "mission_survival", undefined, {quartiers: true, terrain: true});
const pas = (s, n) => { for (let i = 0; i < n; i++) { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } step(s, {terrain: i % 60 === 0}); } return s; };
const joue = pas(create(12345, "weapon_m41a", "mission_survival", undefined, {quartiers: true, terrain: true, genre2: {duree: 15}}), 125 * 60);
console.log(JSON.stringify({terrain: TERRAIN, bornes: TERRAIN_BORNES, grammaires: GRAMMAIRES, defaut: terrainParDefaut(),
  quartiers: {grille: grand.grid.length, attendue: GRILLE_QUARTIERS.COLS * GRILLE_QUARTIERS.ROWS, base: actif.grid.length === GRILLE_BASE.COLS * GRILLE_BASE.ROWS,
    ids: grand.terrain?.quartiers.map(q => q.id), ouverts: grand.terrain?.quartiers.map(q => q.ouvert), largeurs: [...new Set(grand.terrain?.portes.map(p => p.largeur))],
    simples: actif.terrain.portes.every(p => !("largeur" in p)), horsAncienne: grand.terrain?.cuves.some(c => c.y >= GRILLE_BASE.ROWS),
    ruche: [grand.terrain?.quartiers[4].eteint, grand.terrain?.portes.some(p => p.quartier === "ruche"), grand.terrain?.generateurs.some(g => g.quartier === "ruche")],
    sansOption: create(12345, "weapon_m41a", "mission_survival", undefined, {quartiers: true}).terrain,
    joue: [joue.tick, joue.state, joue.quartiers.ouverts[0], joue.terrain.quartiers[1].ouvert]},
  reference: create(12345, "weapon_m41a", "mission_survival").terrain, champs: Object.keys(actif.terrain).sort(),
  rng: actif.rng === create(12345, "weapon_m41a", "mission_survival").rng, noyau: actif.terrain.quartiers[0].eteint,
  admis: ["mission_survival", ...FILM_MISSIONS].every(m => terrainAdmis(m)),
  exclus: ["mission_survival_apc", "mission_survival_endless", "mission_extract"].some(m => terrainAdmis(m)) || terrainAdmis("mission_survival", {daily: "2026-12-12"})}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode != 0:
    errors.append("LE MODULE NE SE CHARGE PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["terrain"].items() if k not in ("status", "visual")}
    if live != registre: errors.append("REGISTRE ET CODE DIFFÈRENT : " + ", ".join(sorted(set(live) ^ set(registre)) or sorted(k for k in live if live[k] != registre.get(k))))
    if code["terrain"].get("status") != "PROVISOIRE" or code["terrain"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["bornes"] != data.get("bornes"): errors.append("BORNES : REGISTRE ET CODE DIFFÈRENT")
    if code["grammaires"] != data.get("grammaires"): errors.append("GRAMMAIRES : REGISTRE ET CODE DIFFÈRENT")
    if code["defaut"] is not None or code["reference"] is not None: errors.append("ACTIVATION : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LE TERRAIN")
    q = code["quartiers"]
    if q["grille"] != q["attendue"] or not q["base"]: errors.append("GRILLE : 128 × 88 SUR LE PLAN EN QUARTIERS, 64 × 44 AILLEURS")
    if q["ids"] != ["operations", "habitation", "exterieur", "processeur", "ruche"] or q["ouverts"] != [True, False, False, False, False]: errors.append("PLAN EN QUARTIERS : LE TERRAIN DOIT VENIR DU DESCRIPTEUR DU PLAN, NOYAU SEUL OUVERT")
    if q["largeurs"] != [3] or not q["simples"]: errors.append("PORTES : TROIS CASES SUR LE PLAN EN QUARTIERS, SANS CHAMP largeur SUR LES ANCIENNES CARTES")
    if not q["horsAncienne"]: errors.append("PLAN EN QUARTIERS : AUCUN ÉLÉMENT AU-DELÀ DE L'ANCIENNE GRILLE")
    if q["ruche"] != [True, False, False]: errors.append("RUCHE : NI PORTE, NI GÉNÉRATEUR, TOUJOURS ÉTEINTE")
    if q["sansOption"] is not None: errors.append("PLAN EN QUARTIERS : PAS DE TERRAIN SANS L'OPTION")
    if q["joue"] != [125 * 60, "run", True, True]: errors.append(f"PLAN EN QUARTIERS : PARTIE JOUÉE AVEC TERRAIN, OUVERTURE NON SUIVIE {q['joue']}")
    if not code["rng"]: errors.append("DÉTERMINISME : LA CRÉATION DU TERRAIN TOUCHE AU GÉNÉRATEUR DE LA PARTIE")
    if code["noyau"] is not False: errors.append("NOYAU : DOIT ÊTRE ÉCLAIRÉ")
    if not code["admis"] or code["exclus"]: errors.append("CONTRATS : SURVIE DE HADLEY ET SURVIES DE FILM SEULEMENT, HORS DÉFI QUOTIDIEN")
    if len(code["champs"]) != 10 or "rng" not in code["champs"]: errors.append("ÉTAT : DIX CHAMPS ATTENDUS, DONT LE GÉNÉRATEUR DÉRIVÉ")
    t = live
    if t.get("key") in ("g", "l", "e", "f", "r", "v", "h", "p"): errors.append("TOUCHE DÉJÀ PRISE PAR LA VUE")
    if not 0 < t.get("flaqueChance", 0) < 1: errors.append("FLAQUE : PROBABILITÉ ENTRE 0 ET 1")
    if t.get("porteDelaiTicks", 0) <= 0 or t.get("porteTenueTicks", 0) <= t.get("portePv", 0) / max(1, t.get("portePressionMax", 1)): errors.append("PORTE : DÉLAI ET TENUE INCOHÉRENTS")
    if not (isinstance(t.get("porteLargeurMax"), int) and t["porteLargeurMax"] >= 3 and t["porteLargeurMax"] % 2 == 1): errors.append("PORTE : LARGEUR MAXIMALE IMPAIRE, TROIS AU MOINS")
    if not 0.5 <= t.get("obscurVoile", 0) <= 0.8: errors.append("ZONE ÉTEINTE : LE VOILE DOIT LAISSER DEVINER MURS ET SOLS (0,5 À 0,8)")
    if t.get("soclePortee", 0) <= 300: errors.append("POINT D'APPUI : LA PORTÉE SUR SOCLE DOIT DÉPASSER 300")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"\bterrain(?:Creer|Murs|Approche|Mort|Impact|Step|Valide|Entree)\b|activerTerrainVue|dessinerTerrain\w*|boucheSoudee|terrain-v144")
LIMITES = {"prototype/core.mjs": 9, "prototype/save.mjs": 2, "prototype/view.mjs": 5}
# Évolutions explicites du rendu : V147 ajoute l'échelle verticale à la passe
# d'écran ; V161 transmet les corps et étiquettes aux deux files de profondeur.
# Les variantes acceptées restent bornées aux appels réellement livrés. Le
# registre V144, les limites de crochets et les règles de simulation sont gardés.
RENDER_HOOK_EVOLUTIONS = {
    ("prototype/view.mjs", "dessinerTerrainEcran(ctx,s,ox,oy,W,H)"):
        "dessinerTerrainEcran(ctx,s,ox,oy,W,H,sy)",
    ("prototype/view.mjs", "dessinerTerrain(ctx,s)"):
        "dessinerTerrain(ctx,s,(y,draw)=>terrainActors.push({y,draw}),draw=>terrainOverlays.push(draw))",
}
if set(data.get("hooks", {})) != set(LIMITES): errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        accepted = (needle, RENDER_HOOK_EVOLUTIONS.get((path, needle), needle))
        if not any(hook in text for hook in accepted): errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    lines = [l for l in text.splitlines() if NAMES.search(l)]
    if len(lines) > LIMITES.get(path, 0): errors.append(f"{path} : {len(lines)} LIGNES DE CROCHET ({LIMITES.get(path, 0)} AU PLUS)")
    # Hors de sa ligne d'import, chaque appel du moteur est gardé par s.terrain ou affecte s.terrain.
    if path == "prototype/core.mjs":
        for l in lines:
            if "import " not in l and "s.terrain" not in l: errors.append("core.mjs : CROCHET NON GARDÉ PAR s.terrain : " + l.strip()[:80])

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
for path in data.get("modules", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", text, flags=re.M)):
        errors.append(f"{path} : TIRAGE OU DÉPENDANCE INTERDITE")
    if "PROVISOIRE" not in text or "BLOCKOUT" not in text: errors.append(f"{path} : MENTIONS PROVISOIRE ET BLOCKOUT ATTENDUES")
    if "drawImage" in text: errors.append(f"{path} : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
if data.get("save", {}).get("fields") != ["terrain"]: errors.append("SAUVEGARDE : CHAMP terrain")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("parties de référence", "i < 600", "snapshot(c), snapshot(a)", "Ancienne sauvegarde", "restoreRun(serializeRun(", "assert.throws",
               "aucune issue ne resterait", "une bouche doit rester ouverte", "jamais sur un sas", "Une seule explosion", "le noyau est éclairé",
               "sentinelles fixes", "tire plus loin", "terrainDepuisGrille",
               "plan en quartiers", "i < 130 * TICK", "les trois cases du passage sont des murs", "garde-fou d'issue", "un quartier fermé est inerte",
               "aller-retour de sauvegarde", "la ruche est toujours éteinte", "largeur de porte", "rien ne change au branchement"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")
if len(data.get("limits", [])) < 6: errors.append("LIMITES NON DÉCLARÉES")
if "pas un benchmark" not in data.get("performance", {}).get("status", "") or not data.get("performance", {}).get("machine"): errors.append("COÛT : UN INDICE DATÉ, AVEC SA MACHINE, QUI N'EST PAS UN BENCHMARK")
if "jamais joué" not in data.get("quartiers", {}).get("status", ""): errors.append("PLAN EN QUARTIERS : LE BRANCHEMENT N'A JAMAIS ÉTÉ JOUÉ")
if "terrainOuvrirQuartier(s, QUARTIER_IDS[k + 1])" not in (ROOT / "prototype/quartiers-v144.mjs").read_text(encoding="utf8"): errors.append("BRANCHEMENT : quartiersStep DOIT PRÉVENIR LE TERRAIN À L'OUVERTURE")
if "quartiers-v144.mjs\"" in (ROOT / "prototype/terrain-v144.mjs").read_text(encoding="utf8"): errors.append("BRANCHEMENT : LE TERRAIN NE DOIT PAS IMPORTER LE PLAN")
if not any("navigateur" in l for l in data.get("limits", [])): errors.append("LIMITES : L'ABSENCE D'ESSAI EN NAVIGATEUR DOIT ÊTRE DITE")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level terrain v1.44 : {len(elements)} éléments de terrain utilisable, touche {registre['key'].upper()}, toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
