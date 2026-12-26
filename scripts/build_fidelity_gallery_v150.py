#!/usr/bin/env python3
"""Assemble huit paires PNG originales v1.49/v1.50 en une galerie autonome.

Usage : python3 scripts/build_fidelity_gallery_v150.py CAPTURES SORTIE.html
Les fichiers source ne sont ni recadrés, ni redimensionnés, ni réencodés.
"""
import argparse
import base64
import html
import json
import struct
from pathlib import Path

DATA_VERSION = "v1.50"
BASE_VERSION = "v1.49"

# Paths are relative to the capture directory, normally /workspace/scratch.
ITEMS = [
    (
        "Commande civile", "Commander avec les mains libres",
        "La commande portative ORI suit sept étapes sous huit caps. Les mains "
        "quittent l’arme puis la reprennent. Le geste accompagne une interaction "
        "réussie ; marcher ou tirer l’interrompt.",
        "civilian-interactions150-before/nostromo_dallas-door.png",
        "civilian-interactions150-after/nostromo_dallas-door.png",
    ),
    (
        "Protection civile", "Protéger la tête sans changer les dégâts",
        "Le geste est rendu depuis le rig des tenues civiles, avec ses appuis "
        "et ses vêtements. Il suit les phases d’attaque existantes et reste "
        "cosmétique : aucun bonus de défense et aucune blessure persistée.",
        "civilian-interactions150-before/nostromo_lambert-protect.png",
        "civilian-interactions150-after/nostromo_lambert-protect.png",
    ),
    (
        "Raccords équipe", "Course, couverture, recharge et reprise du tir",
        "Six rôles partagent deux bras articulés, les véritables minuteries de "
        "recharge et des objets rigides. Les courts raccords suivent l’horloge "
        "de simulation sans écrire dans les stocks, les cadences ou les dégâts.",
        "team150-before/team-transitions-detail.png",
        "team150-after/team-transitions-detail.png",
    ),
    (
        "Poignées", "Rejoindre les prises du brancard",
        "Les poses de portage utilisent les positions et le cap du vrai "
        "brancard. Les mains restent sur leurs deux prises sous huit angles. "
        "La géométrie des bras est projetée en 2D ; sa fidélité anatomique "
        "absolue n’est pas certifiée.",
        "team150-before/team-transitions-carry-caps.png",
        "team150-after/team-transitions-carry-caps.png",
    ),
    (
        "Rampe Cheyenne", "Ouvrir une vraie soute arrière",
        "Seize coques ont une ouverture issue du modèle 3D. Deux portes et un "
        "tablier télescopique projetés rejoignent le sol. La pause immobilise "
        "l’animation ; un départ ferme l’accès. Ce mécanisme reste une "
        "interprétation artistique documentée.",
        "ramp150-art-before/ramp-detail.png",
        "ramp150-art-after/ramp-detail.png",
    ),
    (
        "Rampe native", "Conserver l’accès à l’échelle du jeu",
        "Le même pied de rampe guide les personnes, le brancard et le fret. "
        "La coque masque leur entrée dans la soute. Les transferts utilisent "
        "les actions existantes ; les obstacles refusent l’accès et une sortie "
        "manuelle validée reste disponible.",
        "ramp150-art-before/ramp-native.png",
        "ramp150-art-after/ramp-native.png",
    ),
    (
        "Impact Guerrier", "Réagir au point d’impact sans changer le combat",
        "Cinq régions possèdent trois phases de réaction rendues depuis le "
        "modèle 3D. Elles suivent la pose de marche ou d’attaque déjà en cours. "
        "La vie, l’IA, les volumes de collision et les récompenses restent "
        "ceux du moteur.",
        "warrior150-before/reaction-zoom-claw_strike.png",
        "warrior150-after/reaction-zoom-claw_strike.png",
    ),
    (
        "Impact natif", "Revenir à la pose en cours après le choc",
        "Les réactions non fatales sont transitoires, interrompues en effets "
        "réduits et absentes de la sauvegarde. Ces planches contrôlent les "
        "raccords avec les huit caps ; elles ne certifient pas une conformité "
        "artistique 1:1.",
        "warrior150-before/reaction-native-all.png",
        "warrior150-after/reaction-native-all.png",
    ),
]


def png_source(path):
    data = path.read_bytes()
    if len(data) < 33 or not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError(f"PNG manquant ou invalide : {path}")
    if data[12:16] != b"IHDR" or struct.unpack(">I", data[8:12])[0] != 13:
        raise ValueError(f"En-tête IHDR invalide : {path}")
    width, height = struct.unpack(">II", data[16:24])
    if not width or not height:
        raise ValueError(f"Dimensions PNG invalides : {path}")
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii"), (width, height)


STYLE = """
*{box-sizing:border-box}body{margin:0;background:#0a1417;color:#e5ebe8;font:16px/1.5 system-ui,sans-serif}
main{max-width:1280px;width:94%;margin:auto}header{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #536e65;padding:20px 0;font:600 12px monospace;letter-spacing:1.6px;color:#b1d6c6}
.kicker{color:#f2bb79;font:600 12px monospace;letter-spacing:1.3px}h1{font-size:clamp(28px,4vw,48px);letter-spacing:-.04em;margin:8px 0 12px}p{color:#b9cfca;max-width:850px;margin:0 0 18px}
nav{display:flex;flex-wrap:wrap;gap:7px;margin:20px 0}button{font:600 14px system-ui;cursor:pointer;background:#142427;color:#d9e8e1;border:1px solid #4d6962;border-radius:3px;padding:9px 13px}button:hover{border-color:#fdc080}button[aria-pressed=true]{color:#10251c;background:#c0e0cb}button:focus-visible,input:focus-visible{outline:2px solid #ffc981;outline-offset:3px}
.toolbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:15px 0}input{width:min(380px,58vw);accent-color:#e4b979}label{color:#d5e0d9;font-size:14px}
.frame{position:relative;overflow:hidden;border:1px solid #5b7b70;background:#18282c;line-height:0}.frame img{display:block;width:100%;height:auto}.layer{position:absolute;inset:0;clip-path:inset(0 100% 0 0)}.line{position:absolute;inset:0 auto 0 0;width:2px;background:#ffe4ac;pointer-events:none}
.tag{position:absolute;top:10px;padding:8px 10px;font:600 12px monospace;background:#0b1415e8;color:#f8e9c9;border:1px solid #718a7e;pointer-events:none}.before{left:10px}.after{right:10px}
.native{overflow:auto;max-height:80vh}.native .frame{width:max-content}.native img{width:auto;max-width:none}footer{margin:22px 0 28px;padding-top:16px;border-top:1px solid #49635c;color:#8fb7a8;font:12px monospace}.note{font-size:14px}#viewer{margin-bottom:20px}[hidden]{display:none!important}
@media(max-width:600px){main{width:96%}header{font-size:10px;letter-spacing:.5px}button{padding:9px;font-size:12px}nav{gap:5px}.tag{font-size:10px;padding:6px}.note{font-size:13px}}
"""


def build(captures, output):
    parts = [
        '<!doctype html><html lang="fr"><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f'<meta name="data-version" content="{DATA_VERSION}">',
        f'<title>Atelier visuel · Aliens Survivor · {DATA_VERSION}</title>',
        f'<style>{STYLE}</style><main><header><span>ALIENS / SURVIVOR</span>',
        f'<span>ATELIER VISUEL · {DATA_VERSION.upper()}</span></header>',
        '<nav aria-label="Comparaisons">',
    ]
    for i, (tab, *_) in enumerate(ITEMS):
        parts.append(f'<button onclick="select({i})">{html.escape(tab)}</button>')
    parts.extend([
        f'</nav><div class="kicker">COMPARAISON AVEC LA {BASE_VERSION.upper()}</div>',
        '<h1 id="title"></h1><p id="description"></p>',
        '<div class="toolbar"><label for="split">Avant / Après</label>',
        '<input id="split" type="range" min="0" max="100" value="0" oninput="splitView()">',
        '<button id="native" aria-pressed="false" onclick="nativeSize()">Taille native</button>',
        '</div><div id="viewer">',
    ])
    records = []
    for i, (_, title, description, before, after) in enumerate(ITEMS):
        old, dimensions = png_source(captures / before)
        new, after_dimensions = png_source(captures / after)
        if dimensions != after_dimensions:
            raise ValueError(f"Dimensions avant/après différentes : {before}, {after}")
        width, height = dimensions
        label = html.escape(title, quote=True)
        parts.append(
            f'<div class="frame" id="scene{i}" hidden>'
            f'<img alt="{label}, {DATA_VERSION}" width="{width}" height="{height}" src="{new}">'
            f'<div class="layer"><img alt="{label}, {BASE_VERSION}" width="{width}" height="{height}" src="{old}"></div>'
            '<div class="line"></div>'
            f'<span class="tag before">AVANT · {BASE_VERSION}</span>'
            f'<span class="tag after">APRÈS · {DATA_VERSION}</span></div>'
        )
        records.append({"title": title, "description": description, "before": before,
                        "after": after, "width": width, "height": height})
    parts.extend([
        '</div><p class="note">Images originales du moteur à entrées préparées, ',
        'conservées sans retouche. Le curseur superpose deux captures de mêmes ',
        'dimensions ; « Taille native » affiche leurs pixels sans mise à l’échelle. ',
        'Ces comparaisons vérifient les écarts entre versions et les raccords. ',
        'La certification artistique 1:1 exige encore des références primaires ',
        'autorisées et une validation visuelle.</p>',
        '<footer>8 COMPARAISONS · 16 CAPTURES EMBARQUÉES · AUCUNE CONNEXION NÉCESSAIRE</footer></main>',
        '<script>const gallery=' + json.dumps({"dataVersion": DATA_VERSION,
            "baselineVersion": BASE_VERSION, "scenes": records}, ensure_ascii=False) + ';',
        """let selected=0;const frames=[...document.querySelectorAll('.frame')];
function select(i){selected=i;frames.forEach((f,j)=>f.hidden=i!==j);document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));document.getElementById('title').textContent=gallery.scenes[i].title;document.getElementById('description').textContent=gallery.scenes[i].description;splitView()}
function splitView(){const v=Number(document.getElementById('split').value),f=frames[selected];f.querySelector('.layer').style.clipPath='inset(0 '+(100-v)+'% 0 0)';f.querySelector('.line').style.left=v+'%';f.querySelector('.before').hidden=v===0;f.querySelector('.after').hidden=v===100}
function nativeSize(){const active=document.getElementById('viewer').classList.toggle('native');document.getElementById('native').setAttribute('aria-pressed',active)}select(0)
</script></html>""",
    ])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("".join(parts), encoding="utf-8")
    print(output, output.stat().st_size, "octets,", len(ITEMS), "comparaisons", DATA_VERSION)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("sortie", type=Path)
    args = parser.parse_args()
    build(args.captures, args.sortie)
