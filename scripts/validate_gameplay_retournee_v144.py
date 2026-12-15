#!/usr/bin/env python3
"""Valide le registre v1.44 de la carte retournée et du panneau du largage, et sa cohérence avec le code."""
import json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / "data/gameplay-retournee.v144.json").read_text(encoding="utf-8"))
errors = []
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players": errors.append("STATUTS GÉNÉRAUX")
for m in data.get("modules", []) + data.get("tests", []):
    if not (ROOT / m).is_file(): errors.append(f"FICHIER ABSENT : {m}")
r = data.get("retournee", {})
if r.get("status") != "PROVISOIRE": errors.append("RETOURNÉE : PROVISOIRE ATTENDU")
nv = r.get("new_values", {})
if list(nv) != ["alerteEnPlus"] or nv["alerteEnPlus"].get("status") != "PROVISOIRE": errors.append("RETOURNÉE : UN SEUL CHIFFRE NOUVEAU, PROVISOIRE")
if len(r.get("activation", [])) != 2: errors.append("RETOURNÉE : BOUTON ET ADRESSE ATTENDUS")
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {RETOURNEE} from "./prototype/carte-retournee-v144.mjs";
import {ALERT} from "./prototype/dynamic-alert.mjs";
import {DIRECTIVE_IDS} from "./prototype/rules.mjs";
console.log(JSON.stringify({plus: RETOURNEE.alerteEnPlus, directive: RETOURNEE.directive, hp: ALERT.enemyHp, ok: DIRECTIVE_IDS.includes(RETOURNEE.directive)}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode: errors.append("SONDE : " + probe.stderr.strip()[:300])
else:
    v = json.loads(probe.stdout)
    if v["plus"] != nv.get("alerteEnPlus", {}).get("value"): errors.append("RETOURNÉE : alerteEnPlus DIFFÈRE DU CODE")
    if v["directive"] != "panne" or not v["ok"]: errors.append("RETOURNÉE : DIRECTIVE PANNE ATTENDUE")
    if v["hp"] != r.get("reused", {}).get("resistance", {}).get("value"): errors.append("RETOURNÉE : ALERT.enemyHp DIFFÈRE")
for f, needle in [("prototype/core.mjs", "s.retournee=retourneeCreer(s,options);"), ("prototype/save.mjs", "retourneeValide(d)"), ("prototype/meta.mjs", "retourneeSolde(profile,s,sig,credits,score)"), ("prototype/view.mjs", "panneauLargage(s,"), ("prototype/view.mjs", "retourneeOptions(args[2]"), ("prototype/index.html", 'id="retournee-v144"'), ("prototype/index.html", 'id="rank-text"')]:
    if needle not in (ROOT / f).read_text(encoding="utf-8"): errors.append(f"CROCHET ABSENT : {f} {needle}")
if errors:
    print("\n".join(errors)); sys.exit(1)
print("Carte retournée et panneau du largage v1.44 : registre conforme.")
