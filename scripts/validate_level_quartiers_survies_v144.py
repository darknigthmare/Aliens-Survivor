#!/usr/bin/env python3
"""Valide le registre des Survies de film et des cartes sans fin en quartiers v1.44 (bible 181, décisions 57,
58 et 60 : Nostromo, Fiorina 161, Auriga, LV-223, Planète 4, Renaissance en trois ou quatre quartiers, zones
qui s'ouvrent à l'heure ou par commande de sas, par paliers en carte sans fin, descripteur de terrain).

Vérifie le schéma de data/level-quartiers-survies.v144.json, que chaque valeur et chaque fiche de lieu du
registre est celle du code (lue en exécutant les modules), une taille par lieu, les statuts PROVISOIRE et
BLOCKOUT, que mille graines par plan donnent un plan qui passe le validateur (bible 181 §7 et règles propres)
et que le repli déterministe le passe aussi, la forme du descripteur de terrain, que les crochets annoncés
existent dans les fichiers du moteur, que le module ne tire jamais dans le générateur de la partie, qu'une
partie de référence, le défi quotidien, le convoi, le mode Infini, Hadley et les cartes fermées ne portent pas
ces quartiers, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni performance, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-quartiers-survies.v144.json").read_text(encoding="utf8"))
LIEUX = {"mission_survival_f79": ("Nostromo", 88, 58, ["pont_mess", "coursives", "machines"], "mission_carte_navette"),
         "mission_survival_f92": ("Fiorina 161", 104, 70, ["refectoire", "quartiers", "fonderie"], "mission_carte_fonderie"),
         "mission_survival_f97": ("Auriga", 96, 58, ["pont_betty", "soute", "auriga"], "mission_carte_betty"),
         "mission_survival_p12": ("LV-223", 112, 64, ["rampe", "galeries", "dome", "crypte"], None),
         "mission_survival_c17": ("Planète 4", 102, 64, ["atterrissage", "citadelle", "atelier"], None),
         "mission_survival_f24": ("Renaissance", 116, 64, ["quai", "controle", "maintenance", "laboratoires"], None)}
GRAMMAIRES = {"bloc", "exterieur", "dedale"}  # aucun contrat dans le Derelict : pas de grammaire « epave » ici
# Habillage (dessin seul) : les structures des Ingénieurs portent « ingenieur », jamais le mobilier de colonie.
INGENIEUR = {"mission_survival_p12": ["galeries", "dome", "crypte"], "mission_survival_c17": ["citadelle", "atelier"]}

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
if data.get("modules", [None])[0] != "prototype/quartiers-survies-v144.mjs" or len(data.get("tests", [])) != 1: errors.append("MODULE ET TEST ATTENDUS")
if "ORIGINAUX" not in data.get("notes", "") or "Derelict" not in data.get("notes", ""): errors.append("NOTES : PLANS ORIGINAUX, ET DERELICT SANS CONTRAT")
if "quartiersSurvies" not in data.get("activation", "") or "plan=ancien" not in data.get("activation", ""): errors.append("ACTIVATION : OPTION quartiersSurvies ET &plan=ancien")

lieux = data.get("lieux", [])
if [c.get("id") for c in lieux] != list(LIEUX): errors.append("SIX LIEUX ATTENDUS : NOSTROMO, FIORINA 161, AURIGA, LV-223, PLANÈTE 4, RENAISSANCE")
if data.get("missions", {}).get("list") != list(LIEUX) or len(data.get("missions", {}).get("sans_fin", [])) != 6: errors.append("MISSIONS : SIX SURVIES DE FILM, SIX CARTES SANS FIN")
if not any("mission_survival_endless" in u for u in data.get("missions", {}).get("unchanged", [])): errors.append("MISSIONS : LE MODE INFINI GARDE L'ANCIEN PLAN")
for c in lieux:
    lieu, cols, rows, ids, reprend = LIEUX.get(c.get("id"), ("", 0, 0, [], None))
    nom = c.get("id")
    if (c.get("lieu"), c.get("cols"), c.get("rows"), c.get("reprend")) != (lieu, cols, rows, reprend): errors.append(f"{nom} : LIEU, TAILLE OU PLAN REPRIS")
    if c.get("status") != "PROVISOIRE" or c.get("visual_status") != "BLOCKOUT": errors.append(f"{nom} : STATUTS")
    qs = c.get("quartiers", [])
    if [q.get("id") for q in qs] != ids or not 3 <= len(qs) <= 5: errors.append(f"{nom} : TROIS À CINQ QUARTIERS, NOYAU EN TÊTE")
    if qs and qs[0].get("eteint"): errors.append(f"{nom} : LE NOYAU EST TOUJOURS ÉCLAIRÉ")
    for k, q in enumerate(qs):
        x, y, w, h = q.get("cases", [0, 0, 0, 0])
        if q.get("grammaire") not in GRAMMAIRES or not q.get("nom"): errors.append(f"{nom} {q.get('id')} : GRAMMAIRE OU NOM")
        attendu = "ingenieur" if q.get("id") in INGENIEUR.get(c.get("id"), []) else None
        if q.get("art") != attendu: errors.append(f"{nom} {q.get('id')} : HABILLAGE DES INGÉNIEURS ATTENDU SUR LEURS STRUCTURES SEULEMENT")
        if not (x >= 1 and y >= 1 and x + w <= cols - 1 and y + h <= rows - 1): errors.append(f"{nom} {q.get('id')} : HORS DE LA CARTE")
        if k and x != qs[k - 1]["cases"][0] + qs[k - 1]["cases"][2] + 3: errors.append(f"{nom} {q.get('id')} : BANDE DE MUR DE TROIS CASES")
    sas = c.get("sas", [])
    if [a.get("ouvre") for a in sas] != [i for i in ids[1:] for _ in range(2)]: errors.append(f"{nom} : DEUX SAS PAR QUARTIER FERMÉ")
    for a in sas:
        x, y, w, h = a.get("cases", [0, 0, 0, 0])
        if [w, h] != [3, 3]: errors.append(f"{nom} : SAS DE TROIS CASES")
        if a.get("commande") != [x - 2, y + 1]: errors.append(f"{nom} : COMMANDE DE SAS DEUX CASES À L'OUEST DU SAS")
    n = len(ids) - 1
    if c.get("ouvertures") != {"survieMinutes": [4, 10, 16, 22][:n], "sansFinSecondes": [240, 480, 720, 960][:n]}: errors.append(f"{nom} : OUVERTURES (MINUTES DE SURVIE, PALIERS SANS FIN)")
    if c.get("sortieQuartier") not in ids: errors.append(f"{nom} : QUARTIER DE L'EXTRACTION")
tailles = {(c.get("cols", 0), c.get("rows", 0)) for c in lieux} | {(64, 44), (128, 88), (96, 64), (104, 70), (96, 58), (88, 58)}
if len({a * b for a, b in tailles}) != len(tailles): errors.append("TAILLES : LONGUEURS DE GRILLE TOUTES DIFFÉRENTES ATTENDUES")
values = data.get("values", {})
if values.get("minutes") != [4, 10, 16, 22] or values.get("annonceSecondes") != 30 or values.get("commandeSecondes") != 3 or values.get("largeurPorte") != 3 or values.get("culDeSac") != 8:
    errors.append("VALEURS : 4:00, 10:00, 16:00, 22:00, ANNONCE 30 S, COMMANDE 3 S, PORTES DE 3, CUL-DE-SAC DE 8")
if values.get("sansFinPaliers") != [2, 4, 6, 8] or values.get("sansFinPalierSecondes") != 120: errors.append("VALEURS : PALIERS SANS FIN 2, 4, 6, 8 DE 120 S")
if data.get("save", {}).get("fields") != ["quartiers"]: errors.append("SAUVEGARDE : CHAMP quartiers")
validation = data.get("validation", {})
if validation.get("seeds") != 1000 or len(validation.get("checks", [])) < 6 or set(validation.get("fallbacks_in_1000", {})) != set(LIEUX): errors.append("VALIDATION : MILLE GRAINES PAR PLAN, SIX CONTRÔLES AU MOINS")
if len(data.get("limits", [])) < 6: errors.append("LIMITES NON DÉCLARÉES")

# ---- Les valeurs du registre sont celles du code ; mille graines par plan -------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {QUARTIERS_SURVIES, SURVIES_QUARTIERS, survieFiche, genererSurvie, survieDeRepli, validerSurvie, quartiersSurviesParDefaut} from "./prototype/quartiers-survies-v144.mjs";
import {GRILLES_SURVIES} from "./prototype/grille-v144.mjs";
import {REGLE_SANS_FIN, CARTES_SANS_FIN, carteDeMission, ouvrirSansFin} from "./prototype/cartes-sans-fin-v142.mjs";
import {starterWeapon} from "./prototype/survival.mjs";
import {create, snapshot} from "./prototype/core.mjs";
const lieux = {};
for (const m of SURVIES_QUARTIERS) {
  let invalides = [], replis = 0, essais = 0, formes = new Set(), largeurs = new Set(), horsDedale = 0, sansGenerateur = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const plan = genererSurvie(m, seed), v = validerSurvie(plan), T = plan.terrain;
    if (!v.ok) invalides.push([seed, v.raisons]);
    replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
    formes.add(Object.keys(T).join() + "|" + ["quartiers", "portes", "bouches", "cuves", "conduites", "generateurs", "appuis"].map(k => Object.keys(T[k][0] ?? {}).join()).join("|"));
    for (const p of T.portes) largeurs.add(p.largeur);
    if (T.conduites.some(c => plan.defs.find(q => q.id === c.quartier).grammaire !== "dedale")) horsDedale++;
    if (T.quartiers.some(q => q.eteint && !T.generateurs.some(g => g.quartier === q.id))) sansGenerateur++;
  }
  const w = starterWeapon(m), reference = create(12345, w, m), sans = create(12345, w, m, undefined, {quartiersSurvies: false}), neuve = create(12345, w, m, undefined, {quartiersSurvies: true});
  const sansFin = create(12345, w, m, undefined, {quartiersSurvies: true}); ouvrirSansFin(sansFin, carteDeMission(m));
  const ancienSansFin = create(12345, w, m); ouvrirSansFin(ancienSansFin, carteDeMission(m));
  lieux[m] = {fiche: survieFiche(m), invalides: invalides.slice(0, 3), replis, essais, formes: [...formes], largeurs: [...largeurs], horsDedale, sansGenerateur, repli: validerSurvie(survieDeRepli(m)),
    grille: [GRILLES_SURVIES[m].COLS, GRILLES_SURVIES[m].ROWS], reference: reference.quartiers, referenceGrille: reference.grid.length, identique: snapshot(reference) === snapshot(sans),
    neuve: neuve.quartiers, neuveGrille: neuve.grid.length, sansFin: sansFin.quartiers, ancienSansFin: ancienSansFin.quartiers,
    autres: [create(12345, w, m, undefined, {quartiers: true}).quartiers, create(12345, w, m, undefined, {quartiersCartes: true}).quartiers]};
}
const exclus = ["mission_survival", "mission_survival_apc", "mission_survival_endless", "mission_extract"].map(m => create(12345, starterWeapon(m), m, undefined, {quartiersSurvies: true}).quartiers);
exclus.push(create(12345, "weapon_m41a", "mission_survival", "marine", {quartiersSurvies: true, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).quartiers);
console.log(JSON.stringify({values: QUARTIERS_SURVIES, ids: SURVIES_QUARTIERS, lieux, defaut: quartiersSurviesParDefaut(), exclus, palier: REGLE_SANS_FIN.palierSecondes, sansFin: CARTES_SANS_FIN.map(v => v.mission)}));
"""], cwd=ROOT, capture_output=True, text=True)
FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis|id,grammaire,cases,eteint,ouvert|x,y,axe,quartier,largeur|x,y,quartier|x,y,quartier|x,y,dx,dy,quartier|x,y,quartier|id,nom,x,y,w,h,socle,quartier"
total = 0
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["values"].items() if k not in ("status", "visual")}
    if live != values: errors.append("VALEURS : REGISTRE ET CODE DIFFÈRENT")
    if code["values"].get("status") != "PROVISOIRE" or code["values"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["ids"] != list(LIEUX) or code["sansFin"] != list(LIEUX): errors.append("LIEUX DU CODE : LES SIX SURVIES DE FILM, QUI SONT AUSSI LES SIX CARTES SANS FIN")
    if code["defaut"] is not False or any(e is not None for e in code["exclus"]): errors.append("ACTIVATION : RIEN PAR DÉFAUT ; JAMAIS SUR HADLEY, LE CONVOI, LE MODE INFINI NI LE DÉFI QUOTIDIEN")
    if code["palier"] != values.get("sansFinPalierSecondes"): errors.append("PALIER : CELUI DE LA RÈGLE SANS FIN")
    for c in lieux:
        m = c.get("id"); k = code["lieux"].get(m)
        if not k: continue
        n = len(c.get("quartiers", [])) - 1
        if k["fiche"] != {a: b for a, b in c.items() if a not in ("status", "visual_status")}: errors.append(f"{m} : FICHE DU REGISTRE ET CODE DIFFÈRENT")
        if k["grille"] != [c.get("cols"), c.get("rows")]: errors.append(f"{m} : TAILLE DE GRILLE")
        if k["invalides"]: errors.append(f"{m} : MILLE GRAINES, PLAN REFUSÉ PAR LE VALIDATEUR {k['invalides']}")
        if k["essais"] > values.get("essais", 0): errors.append(f"{m} : ESSAIS NON BORNÉS")
        if k["replis"] != validation.get("fallbacks_in_1000", {}).get(m): errors.append(f"{m} : {k['replis']} REPLIS, LE REGISTRE EN DÉCLARE {validation.get('fallbacks_in_1000', {}).get(m)}")
        if k["repli"] != {"ok": True, "raisons": []}: errors.append(f"{m} : REPLI DÉTERMINISTE REFUSÉ PAR LE VALIDATEUR {k['repli']}")
        if k["formes"] != [FORME]: errors.append(f"{m} : DESCRIPTEUR DE TERRAIN, FORME INATTENDUE {k['formes']}")
        if k["largeurs"] != [values.get("largeurPorte")]: errors.append(f"{m} : LARGEUR DES PORTES {k['largeurs']}")
        if k["horsDedale"] or k["sansGenerateur"]: errors.append(f"{m} : CONDUITE HORS DÉDALE OU QUARTIER ÉTEINT SANS GÉNÉRATEUR")
        if k["reference"] is not None or k["referenceGrille"] != 64 * 44 or k["identique"] is not True or k["autres"] != [None, None] or k["ancienSansFin"] is not None:
            errors.append(f"{m} : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LES QUARTIERS")
        if k["neuve"] != {"revision": values.get("revision"), "ouverts": [False] * n, "tenue": [0] * n} or k["neuveGrille"] != c.get("cols", 0) * c.get("rows", 0): errors.append(f"{m} : ÉTAT INITIAL DES QUARTIERS")
        if k["sansFin"] != {"revision": values.get("revision"), "ouverts": [False] * n, "sansFin": True}: errors.append(f"{m} : ÉTAT INITIAL DE LA CARTE SANS FIN")
        total += 1000

# ---- Crochets : présents dans les fichiers annoncés -----------------------------------------------------
ATTENDUS = {"prototype/core.mjs", "prototype/save.mjs", "prototype/view.mjs", "prototype/cartes-sans-fin-v142.mjs",
            "prototype/quartiers-v144.mjs", "prototype/quartiers-cartes-v144.mjs", "prototype/grille-v144.mjs"}
if set(data.get("hooks", {})) != ATTENDUS: errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8") if (ROOT / path).is_file() else ""
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
# Le moteur et la vue ne nomment ce module que sur une ligne chacun (greffée sur une ligne de crochet existante).
for path in ("prototype/core.mjs", "prototype/view.mjs", "prototype/save.mjs"):
    text = (ROOT / path).read_text(encoding="utf8")
    if len([l for l in text.splitlines() if re.search(r"quartiers-survies-v144|[qQ]uartiersSurvies", l)]) != 1: errors.append(f"{path} : UNE SEULE LIGNE DE CROCHET ATTENDUE POUR LES SURVIES EN QUARTIERS")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
module = (ROOT / "prototype/quartiers-survies-v144.mjs").read_text(encoding="utf8")
if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", module, flags=re.M)): errors.append("MODULE : TIRAGE OU DÉPENDANCE INTERDITE")
for needle in ("PROVISOIRE", "BLOCKOUT", "ORIGINAUX", "Derelict", "atelierDePlan(", "validerPlan(", "grilleDuPlan(", "etendreQuartiers(", "terrainOuvrirQuartier(", "essaiDeCarte(", "ouvertureTick("):
    if needle not in module: errors.append(f"MODULE : « {needle} » ATTENDU")
if "drawImage" in module: errors.append("MODULE : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
if '"epave"' in module: errors.append("MODULE : AUCUN CONTRAT DANS LE DERELICT, PAS DE QUARTIER « epave »")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("seed <= 1000", "survieDeRepli(m)", "ancienne sauvegarde", "restoreRun(serializeRun(", "parties de référence", "snapshot(b), snapshot(a)", "assert.throws",
               "cul-de-sac de plus de huit cases", "poche isolée", "sans deux sorties", "pas de chemin du noyau à l'extraction", "plan=ancien", "ouverture des sas dans 30 s",
               "quartier ouvert non relié au noyau", "porte sans la largeur du passage", "descripteur de terrain refusé", "quartier éteint sans générateur",
               "commande de sas hors du quartier précédent", "commande de sas mal placée", "moins de deux sas pour un quartier", "casier hors du sol de son quartier",
               "trois à cinq quartiers attendus", "terrain: true", "ouvrirSansFin(", "sansFin: true", "défi quotidien", "mission_survival_endless", "Survie de quinze minutes"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level quartiers survies v1.44 : {len(lieux)} Survies de film et cartes sans fin en 3 ou 4 quartiers ({', '.join(str(c['cols']) + ' × ' + str(c['rows']) for c in lieux)}), "
      f"ouverture à {', '.join(str(m) + ':00' for m in values['minutes'][:3])} ou par commande de sas, par paliers {values['sansFinPaliers'][:3]} en carte sans fin, "
      f"{total} plans valides (0 repli), toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
