#!/usr/bin/env python3
"""Valide le registre des cartes fermées en quartiers v1.44 (bible 181, décisions 57, 58 et 60 : Sulaco,
Fiorina 161, Betty et Auriga, Nostromo en trois quartiers, zones qui s'ouvrent par balise, descripteur de terrain).

Vérifie le schéma de data/level-quartiers-cartes.v144.json, que chaque valeur et chaque fiche de carte du
registre est celle du code (lue en exécutant les modules), une taille par lieu, les statuts PROVISOIRE et
BLOCKOUT, que mille graines par carte donnent un plan qui passe le validateur (bible 181 §7 et règles propres
aux cartes) et que le repli déterministe le passe aussi, la forme du descripteur de terrain, que les crochets
annoncés existent dans les fichiers du moteur, que le module ne tire jamais dans le générateur de la partie,
qu'une partie de référence et la Survie de Hadley ne portent pas ces quartiers, et que les tests du lot
existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni performance, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-quartiers-cartes.v144.json").read_text(encoding="utf8"))
CARTES = {"mission_carte_sulaco": ("Sulaco", 96, 64, ["hangar", "coursives", "hypersommeil"]),
          "mission_carte_fonderie": ("Fiorina 161", 104, 70, ["refectoire", "quartiers", "fonderie"]),
          "mission_carte_betty": ("Betty et Auriga", 96, 58, ["pont_betty", "soute", "auriga"]),
          "mission_carte_navette": ("Nostromo", 88, 58, ["pont_mess", "coursives", "machines"])}
GRAMMAIRES = {"bloc", "exterieur", "dedale"}

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if data.get("performance_status") != "not_measured": errors.append("PERFORMANCE : non mesurée")
if data.get("status") != "PROVISOIRE" or data.get("visual_status") != "BLOCKOUT" or data.get("rules_status") != "tested": errors.append("STATUTS PROVISOIRE, BLOCKOUT, tested ATTENDUS")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if len(data.get("decisions", [])) != 4: errors.append("QUATRE DÉCISIONS ATTENDUES (57 À 60)")
for path in data.get("modules", []) + data.get("tests", []) + list(data.get("hooks", {})):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if data.get("modules", [None])[0] != "prototype/quartiers-cartes-v144.mjs" or len(data.get("tests", [])) != 1: errors.append("MODULE ET TEST ATTENDUS")
if "ORIGINAUX" not in data.get("notes", ""): errors.append("NOTES : PLANS ORIGINAUX")
if "quartiersCartes" not in data.get("activation", "") or "plan=ancien" not in data.get("activation", ""): errors.append("ACTIVATION : OPTION quartiersCartes ET &plan=ancien")

cartes = data.get("cartes", [])
if [c.get("id") for c in cartes] != list(CARTES): errors.append("QUATRE CARTES ATTENDUES : SULACO, FIORINA 161, BETTY ET AURIGA, NOSTROMO")
if data.get("missions", {}).get("list") != list(CARTES): errors.append("MISSIONS : LISTE DES QUATRE CARTES")
for c in cartes:
    lieu, cols, rows, ids = CARTES.get(c.get("id"), ("", 0, 0, []))
    nom = c.get("id")
    if (c.get("lieu"), c.get("cols"), c.get("rows")) != (lieu, cols, rows): errors.append(f"{nom} : LIEU OU TAILLE")
    if c.get("status") != "PROVISOIRE" or c.get("visual_status") != "BLOCKOUT": errors.append(f"{nom} : STATUTS")
    qs = c.get("quartiers", [])
    if [q.get("id") for q in qs] != ids: errors.append(f"{nom} : TROIS QUARTIERS DE LA BIBLE 181 §3, NOYAU EN TÊTE")
    if qs and qs[0].get("eteint"): errors.append(f"{nom} : LE NOYAU EST TOUJOURS ÉCLAIRÉ")
    for k, q in enumerate(qs):
        x, y, w, h = q.get("cases", [0, 0, 0, 0])
        if q.get("grammaire") not in GRAMMAIRES or not q.get("nom"): errors.append(f"{nom} {q.get('id')} : GRAMMAIRE OU NOM")
        if not (x >= 1 and y >= 1 and x + w <= cols - 1 and y + h <= rows - 1): errors.append(f"{nom} {q.get('id')} : HORS DE LA CARTE")
        if k and x != qs[k - 1]["cases"][0] + qs[k - 1]["cases"][2] + 3: errors.append(f"{nom} {q.get('id')} : BANDE DE MUR DE TROIS CASES")
    if {a.get("ouvre") for a in c.get("sas", [])} != set(ids[1:]) or len(c.get("sas", [])) != 4: errors.append(f"{nom} : DEUX SAS PAR QUARTIER FERMÉ")
    if any(a.get("cases", [0, 0, 0, 0])[2:] != [3, 3] for a in c.get("sas", [])): errors.append(f"{nom} : SAS DE TROIS CASES")
    objs = c.get("objectifs", [])
    if [o.get("quartier") for o in objs] != ids or [o.get("secondes") for o in objs] != [40, 50, 60]: errors.append(f"{nom} : UNE BALISE PAR QUARTIER, 40, 50 ET 60 S")
    for k, a in enumerate(c.get("sas", [])):
        if objs and a.get("commande") != objs[ids.index(a.get("ouvre")) - 1].get("en"): errors.append(f"{nom} : SAS {k} SANS LA BALISE DU QUARTIER PRÉCÉDENT")
    if c.get("sortieQuartier") not in ids: errors.append(f"{nom} : QUARTIER DE L'EXTRACTION")
if len({(c.get("cols", 0) * c.get("rows", 0)) for c in cartes} | {64 * 44, 128 * 88}) != len(cartes) + 2: errors.append("TAILLES : LONGUEURS DE GRILLE TOUTES DIFFÉRENTES ATTENDUES")
values = data.get("values", {})
if values.get("minutes") != [5, 10] or values.get("annonceSecondes") != 30 or values.get("largeurPorte") != 3 or values.get("culDeSac") != 8: errors.append("VALEURS : 5:00, 10:00, ANNONCE 30 S, PORTES DE 3, CUL-DE-SAC DE 8")
if data.get("save", {}).get("fields") != ["quartiers"]: errors.append("SAUVEGARDE : CHAMP quartiers")
validation = data.get("validation", {})
if validation.get("seeds") != 1000 or len(validation.get("checks", [])) < 6 or set(validation.get("fallbacks_in_1000", {})) != set(CARTES): errors.append("VALIDATION : MILLE GRAINES PAR CARTE, SIX CONTRÔLES AU MOINS")
if len(data.get("limits", [])) < 6: errors.append("LIMITES NON DÉCLARÉES")

# ---- Les valeurs du registre sont celles du code ; mille graines par carte ------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {QUARTIERS_CARTES, CARTES_QUARTIERS, carteFiche, genererCarte, carteDeRepli, validerCarte, quartiersCartesParDefaut} from "./prototype/quartiers-cartes-v144.mjs";
import {GRILLES_CARTES} from "./prototype/grille-v144.mjs";
import {CLOSED_MAPS} from "./prototype/cartes-fermees-v142.mjs";
import {create, snapshot} from "./prototype/core.mjs";
const cartes = {};
for (const m of CARTES_QUARTIERS) {
  let invalides = [], replis = 0, essais = 0, formes = new Set(), largeurs = new Set(), horsDedale = 0, sansGenerateur = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const plan = genererCarte(m, seed), v = validerCarte(plan), T = plan.terrain;
    if (!v.ok) invalides.push([seed, v.raisons]);
    replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
    formes.add(Object.keys(T).join() + "|" + ["quartiers", "portes", "bouches", "cuves", "generateurs", "appuis"].map(k => Object.keys(T[k][0] ?? {}).join()).join("|"));
    for (const p of T.portes) largeurs.add(p.largeur);
    if (T.conduites.some(c => plan.defs.find(q => q.id === c.quartier).grammaire !== "dedale")) horsDedale++;
    if (T.quartiers.some(q => q.eteint && !T.generateurs.some(g => g.quartier === q.id))) sansGenerateur++;
  }
  const w = CLOSED_MAPS[m].starter, reference = create(12345, w, m), sans = create(12345, w, m, undefined, {quartiersCartes: false}), neuve = create(12345, w, m, undefined, {quartiersCartes: true});
  cartes[m] = {fiche: carteFiche(m), invalides: invalides.slice(0, 3), replis, essais, formes: [...formes], largeurs: [...largeurs], horsDedale, sansGenerateur, repli: validerCarte(carteDeRepli(m)),
    grille: [GRILLES_CARTES[m].COLS, GRILLES_CARTES[m].ROWS], reference: reference.quartiers, referenceGrille: reference.grid.length, identique: snapshot(reference) === snapshot(sans),
    neuve: neuve.quartiers, neuveGrille: neuve.grid.length, hadley: create(12345, w, m, undefined, {quartiers: true}).quartiers};
}
console.log(JSON.stringify({values: QUARTIERS_CARTES, ids: CARTES_QUARTIERS, cartes, defaut: quartiersCartesParDefaut(),
  survie: create(12345, "weapon_m41a", "mission_survival", undefined, {quartiersCartes: true}).quartiers}));
"""], cwd=ROOT, capture_output=True, text=True)
FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis|id,grammaire,cases,eteint,ouvert|x,y,axe,quartier,largeur|x,y,quartier|x,y,quartier|x,y,quartier|id,nom,x,y,w,h,socle,quartier"
total = 0
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["values"].items() if k not in ("status", "visual")}
    if live != values: errors.append("VALEURS : REGISTRE ET CODE DIFFÈRENT")
    if code["values"].get("status") != "PROVISOIRE" or code["values"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["ids"] != list(CARTES): errors.append("CARTES DU CODE")
    if code["defaut"] is not False or code["survie"] is not None: errors.append("ACTIVATION : RIEN PAR DÉFAUT, ET JAMAIS SUR LA SURVIE DE HADLEY")
    for c in cartes:
        m = c.get("id"); k = code["cartes"].get(m)
        if not k: continue
        if k["fiche"] != {a: b for a, b in c.items() if a not in ("status", "visual_status")}: errors.append(f"{m} : FICHE DU REGISTRE ET CODE DIFFÈRENT")
        if k["grille"] != [c.get("cols"), c.get("rows")]: errors.append(f"{m} : TAILLE DE GRILLE")
        if k["invalides"]: errors.append(f"{m} : MILLE GRAINES, PLAN REFUSÉ PAR LE VALIDATEUR {k['invalides']}")
        if k["essais"] > values.get("essais", 0): errors.append(f"{m} : ESSAIS NON BORNÉS")
        if k["replis"] != validation.get("fallbacks_in_1000", {}).get(m): errors.append(f"{m} : {k['replis']} REPLIS, LE REGISTRE EN DÉCLARE {validation.get('fallbacks_in_1000', {}).get(m)}")
        if k["repli"] != {"ok": True, "raisons": []}: errors.append(f"{m} : REPLI DÉTERMINISTE REFUSÉ PAR LE VALIDATEUR {k['repli']}")
        if k["formes"] != [FORME]: errors.append(f"{m} : DESCRIPTEUR DE TERRAIN, FORME INATTENDUE {k['formes']}")
        if k["largeurs"] != [values.get("largeurPorte")]: errors.append(f"{m} : LARGEUR DES PORTES {k['largeurs']}")
        if k["horsDedale"] or k["sansGenerateur"]: errors.append(f"{m} : CONDUITE HORS DÉDALE OU QUARTIER ÉTEINT SANS GÉNÉRATEUR")
        if k["reference"] is not None or k["referenceGrille"] != 64 * 44 or k["identique"] is not True or k["hadley"] is not None: errors.append(f"{m} : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LES QUARTIERS")
        if k["neuve"] != {"revision": values.get("revision"), "ouverts": [False, False]} or k["neuveGrille"] != c.get("cols", 0) * c.get("rows", 0): errors.append(f"{m} : ÉTAT INITIAL DES QUARTIERS")
        total += 1000

# ---- Crochets : présents dans les fichiers annoncés -----------------------------------------------------
ATTENDUS = {"prototype/core.mjs", "prototype/save.mjs", "prototype/view.mjs", "prototype/cartes-fermees-v142.mjs", "prototype/cartes-fermees-v142-art.mjs",
            "prototype/quartiers-v144.mjs", "prototype/terrain-v144.mjs", "prototype/grille-v144.mjs"}
if set(data.get("hooks", {})) != ATTENDUS: errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8") if (ROOT / path).is_file() else ""
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
pilote = (ROOT / "prototype/cartes-fermees-v142-pilote.mjs").read_text(encoding="utf8")
if "quartiers" in pilote: errors.append("LE PILOTE DES CARTES FERMÉES NE DOIT PAS ACTIVER LES QUARTIERS")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
module = (ROOT / "prototype/quartiers-cartes-v144.mjs").read_text(encoding="utf8")
if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", module, flags=re.M)): errors.append("MODULE : TIRAGE OU DÉPENDANCE INTERDITE")
for needle in ("PROVISOIRE", "BLOCKOUT", "ORIGINAUX", "atelierDePlan(", "validerPlan(", "grilleDuPlan(", "etendreQuartiers(", "closedPlanSource(", "terrainOuvrirQuartier("):
    if needle not in module: errors.append(f"MODULE : « {needle} » ATTENDU")
if "drawImage" in module: errors.append("MODULE : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("seed <= 1000", "carteDeRepli(m)", "ancienne sauvegarde", "restoreRun(serializeRun(", "parties de référence", "snapshot(b), snapshot(a)", "assert.throws",
               "cul-de-sac de plus de huit cases", "poche isolée", "sans deux sorties", "pas de chemin du noyau à l'extraction", "plan=ancien", "ouverture des sas dans 30 s",
               "quartier ouvert non relié au noyau", "porte sans la largeur du passage", "descripteur de terrain refusé", "balise hors de son quartier", "quartier éteint sans générateur",
               "sas sans la balise du quartier précédent", "terrain: true", "canExtract(s)"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level quartiers cartes v1.44 : {len(cartes)} cartes fermées en 3 quartiers ({', '.join(str(c['cols']) + ' × ' + str(c['rows']) for c in cartes)}), "
      f"ouverture par balise ou à {', '.join(str(m) + ':00' for m in values['minutes'])}, {total} plans valides (0 repli), toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
