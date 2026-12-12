#!/usr/bin/env python3
"""Valide le registre des événements de vague et des ordres de la Compagnie (v1.43).

Contrôle la structure de data/gameplay-evenements.v143.json, le statut PROVISOIRE des valeurs,
la présence des identifiants dans les modules et les crochets posés dans le moteur.
L'égalité des valeurs entre registre et code est vérifiée par
prototype/survie-evenements-v143.test.mjs.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTRE = ROOT / "data" / "gameplay-evenements.v143.json"
MULT = {"credits", "apparitions", "degats", "recharge", "soins", "renfort"}
ADD = {"preavis", "soinImmediat"}
# Sens favorable au joueur : +1 si une valeur plus haute l'avantage, -1 sinon.
SENS = {"credits": 1, "degats": 1, "soins": 1, "preavis": 1, "soinImmediat": 1, "apparitions": -1, "recharge": -1, "renfort": -1}
# Ni numéro d'ordre à trois chiffres, ni formule reprise d'un film.
INTERDITS = re.compile(r"\b\d{3}\b|special order|game over|crew expendable|sacrifiable", re.I)
CROCHETS = {
    "prototype/core.mjs": ["v143Creer(s,options)", "ordreEnAttente(s)", "v143Step(s,", 'ordreFacteur(s,"soins")'],
    "prototype/save.mjs": ["v143Valide(d)", 'Object.hasOwn(d,"v143")'],
    "prototype/view.mjs": ["activerEvenementsV143(true)", "dessinerVaguesV143(ctx,s)", "panneauOrdresV143(s)"],
    "prototype/rules.mjs": ['ordreFacteur(s, "apparitions")', 'ordreFacteur(s, "degats")', 'ordreFacteur(s, "recharge")'],
    "prototype/meta.mjs": ["ordresCredits(s,"],
}


def main():
    erreurs = []

    def exiger(condition, message):
        if not condition:
            erreurs.append(message)

    r = json.loads(REGISTRE.read_text(encoding="utf-8"))
    exiger(r.get("id") == "gameplay-evenements.v143", "id du registre")
    exiger(r.get("statut_valeurs") == "PROVISOIRE", "les valeurs doivent être marquées PROVISOIRE")
    exiger(r.get("statut") == "prototype_blockout", "statut blockout attendu")
    exiger("non vérifié en navigateur" in r.get("limites", []), "la limite « non vérifié en navigateur » doit rester inscrite")

    ev = r.get("evenements", {})
    exiger(ev.get("preavis_secondes") == 30, "préavis de 30 secondes")
    types = ev.get("types", [])
    exiger(len(types) >= 2 and {"encerclement", "ruee"} <= {t.get("id") for t in types}, "au moins encerclement et ruée")
    exiger(len({t.get("id") for t in types}) == len(types), "types d'événement uniques")
    encerclement = next((t for t in types if t.get("id") == "encerclement"), {})
    exiger(0 < encerclement.get("valeurs", {}).get("breche", 0) < 180, "l'encerclement a une brèche")
    fenetres = ev.get("fenetres_minutes", [])
    exiger(len(fenetres) >= 2, "au moins deux fenêtres")
    plat = [m for f in fenetres for m in f]
    exiger(plat == sorted(set(plat)) and all(isinstance(m, int) and 0 < m < 30 for m in plat), "minutes croissantes dans la partie de 30 minutes")
    exiger(all(m % 2 == 0 and m != 24 for m in plat), "minutes paires, hors chef à 24:00 (les élites tombent aux minutes impaires)")
    exiger(isinstance(ev.get("reserve_sous_plafond"), int) and ev.get("reserve_sous_plafond", 0) >= 1, "réserve sous le plafond d'ennemis")

    od = r.get("ordres", {})
    moments = od.get("moments_secondes", [])
    exiger(2 <= len(moments) <= 3 and moments == sorted(set(moments)) and all(0 < m < 1800 for m in moments), "deux ou trois moments dans la partie")
    exiger(od.get("choix_proposes") == 2, "deux ordres proposés")
    reg = od.get("regimes", {})
    exiger(reg.get("liste") == ["libre", "sanction", "impose"], "trois régimes")
    exiger(all(isinstance(reg.get(k), str) and reg[k] for k in ("regle", "libre", "sanction", "impose")), "règle et régimes décrits")
    seuils = reg.get("seuils", {})
    exiger(set(seuils) == {"alerteSanction", "refusSanction", "alerteImpose", "rangImpose", "sanctionCredits"}, "seuils des régimes")
    if len(seuils) == 5:
        exiger(0 < seuils["alerteSanction"] < seuils["alerteImpose"] <= 5, "alerteSanction < alerteImpose <= 5")
        exiger(0 < seuils["sanctionCredits"] < 1, "la sanction réduit les crédits")
        exiger(seuils["refusSanction"] >= 1 and 1 <= seuils["rangImpose"] < len(moments), "seuils de refus et de rang")
    ordres = od.get("registre", [])
    exiger(5 <= len(ordres) <= 6, "cinq ou six ordres au registre")
    ids = [o.get("id") for o in ordres]
    exiger(len(set(ids)) == len(ids) and all(isinstance(i, str) and re.fullmatch(r"ordre_[a-z_]+", i) for i in ids), "identifiants d'ordre stables et uniques")
    exiger(len({o.get("label") for o in ordres}) == len(ordres), "noms d'ordre uniques")
    for o in ordres:
        nom = o.get("id")
        for champ in ("label", "avantage", "cout", "texte"):
            exiger(isinstance(o.get(champ), str) and o[champ].strip(), f"{nom} : champ {champ}")
        exiger(o.get("statut") == "PROVISOIRE", f"{nom} : statut PROVISOIRE")
        effets = o.get("effets", {})
        exiger(bool(effets) and set(effets) <= MULT | ADD, f"{nom} : effets connus")
        signes = set()
        for cle, valeur in effets.items():
            ecart = (valeur - (0 if cle in ADD else 1)) * SENS.get(cle, 0)
            if ecart:
                signes.add(1 if ecart > 0 else -1)
        exiger(signes == {1, -1}, f"{nom} : un avantage et un coût")
        exiger(not INTERDITS.search(" ".join(str(o.get(c, "")) for c in ("label", "avantage", "cout", "texte"))), f"{nom} : citation ou numéro d'ordre interdit")

    code_ordres = (ROOT / "prototype/survie-ordres-v143.mjs").read_text(encoding="utf-8")
    code_vagues = (ROOT / "prototype/survie-evenements-v143.mjs").read_text(encoding="utf-8")
    for i in ids:
        exiger(f'"{i}"' in code_ordres, f"{i} absent du module des ordres")
    for t in types:
        exiger(f'"{t.get("id")}"' in code_vagues, f"type {t.get('id')} absent du module des événements")
    exiger("PROVISOIRE" in code_ordres and "PROVISOIRE" in code_vagues, "modules marqués PROVISOIRE")
    for code, nom in ((code_ordres, "ordres"), (code_vagues, "événements")):
        exiger(not re.search(r"s\.rng\s*[-+*^|&]?=[^=]|random\(s\)|Math\.random", code), f"module des {nom} : le générateur du moteur ne doit pas être utilisé")
    for m in r.get("modules", []):
        exiger((ROOT / m).is_file(), f"module manquant : {m}")
    for fichier, marques in CROCHETS.items():
        texte = (ROOT / fichier).read_text(encoding="utf-8")
        for marque in marques:
            exiger(marque in texte, f"crochet absent de {fichier} : {marque}")
    for essai in ("prototype/survie-evenements-v143.test.mjs", "prototype/survie-ordres-v143.test.mjs"):
        exiger((ROOT / essai).is_file(), f"test manquant : {essai}")

    if erreurs:
        print("ÉCHEC gameplay-evenements v1.43 :")
        for e in erreurs:
            print(" -", e)
        return 1
    print(f"OK gameplay-evenements v1.43 : {len(types)} types d'événement, {len(fenetres)} fenêtres, {len(ordres)} ordres, {len(moments)} moments, 3 régimes ; valeurs PROVISOIRES.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
