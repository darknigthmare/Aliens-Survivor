#!/usr/bin/env python3
"""Assemble les captures originales des contrôles v1.47 dans un guide autonome."""
import argparse
import base64
import html
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("captures", type=Path)
parser.add_argument("sortie", type=Path)
args = parser.parse_args()
items = [('Transports', 'Huit projections réelles par véhicule', 'Les nouvelles roues, tourelles, ailes et nacelles sont des volumes 3D. Une caméra fixe donne les huit directions. Le pivot au sol et les peintures originales sont conservés.', 'transports147-before/transports-detail.png', 'transports147-after/transports-detail.png'), ('Échelle native', 'APC et Cheyenne à la taille du jeu', 'Les nouvelles images se chargent à la demande. Les feux, les tirs, le souffle et la poussée utilisent le même repère. Les anciennes peintures servent de secours pendant le décodage.', 'transports147-before/transports-native.png', 'transports147-after/transports-native.png'), ('Tenues F79', 'Quatre tenues civiles du Nostromo', 'Les variantes Dallas, Brett, Parker et Lambert sont des costumes du héros générique. Le choix reste cosmétique et ne modifie ni son identité ni ses passifs.', 'marine147/civilians-before.png', 'marine147/civilians-after.png'), ('Auriga et Covenant', 'Deux profils portés et leurs gestes', 'Le pistolet du Betty et le fusil du Covenant disposent de leurs propres formes au repos, pendant le tir et pendant le rechargement. Les identifiants des armes et leurs statistiques sont conservés.', 'marine147/weapons-before.png', 'marine147/weapons-after.png'), ('Chronologie', 'Des étapes intermédiaires dans la chute', 'Quatre poses articulées rejoignent les trois étapes existantes. Les images sont rendues depuis la géométrie du modèle. La durée de la chute, le fade et la disparition restent inchangés.', 'warrior147-before/remains-sequence.png', 'warrior147-after/remains-sequence.png'), ('Huit caps', 'Sept états de chute par direction', 'Les 32 nouveaux exports complètent les 24 vues précédentes. Le prochain état est préchargé uniquement pour le cap courant. Le système reste celui des dépouilles en Survie.', 'warrior147-before/remains-detail.png', 'warrior147-after/remains-detail.png'), ('Couvercles', 'Acrylique, charnières et lumière', 'L’élévation du couvercle est projetée vers le haut du monde. Les reflets restent transparents et les ombres partagent une orientation lumineuse. Le mode réduit retire les gouttes de condensation.', 'berth147-before/berth-light.png', 'berth147-after/berth-light.png'), ('Hypersommeil', 'Les reflets dans la salle complète', 'Même caméra et mêmes coordonnées. Les sept couchettes conservent leur disposition et le plan jouable. Cette projection reste une adaptation du décor.', 'fidelity147-before/hypersommeil.png', 'fidelity147-after/hypersommeil.png')]
head = """<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atelier visuel · Aliens Survivor · v1.47</title><style>
*{box-sizing:border-box}body{margin:0;background:#0a1417;color:#e5ebe8;font:16px/1.5 system-ui,sans-serif}main{max-width:1280px;width:94%;margin:auto}header{display:flex;justify-content:space-between;border-bottom:1px solid #536e65;padding:20px 0;font:600 12px monospace;letter-spacing:1.6px;color:#b1d6c6}.kicker{color:#f2bb79;font:600 12px monospace;letter-spacing:1.3px}h1{font-size:clamp(28px,4vw,48px);letter-spacing:-.04em;margin:8px 0 12px}p{color:#b9cfca;max-width:810px;margin:0 0 18px}nav{display:flex;flex-wrap:wrap;gap:7px;margin:20px 0}button{font:600 14px system-ui;cursor:pointer;background:#142427;color:#d9e8e1;border:1px solid #4d6962;border-radius:3px;padding:9px 13px}button:hover{border-color:#fdc080}button[aria-pressed=true]{color:#10251c;background:#c0e0cb}button:focus-visible,input:focus-visible{outline:2px solid #ffc981;outline-offset:3px}.toolbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:15px 0}input{width:min(380px,58vw);accent-color:#e4b979}label{color:#d5e0d9;font-size:14px}.frame{position:relative;overflow:hidden;border:1px solid #5b7b70;background:#18282c;line-height:0}.frame img{display:block;width:100%;height:auto}.layer{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}.line{position:absolute;inset:0 auto 0 50%;width:2px;background:#ffe4ac;pointer-events:none}.tag{position:absolute;top:10px;padding:8px 10px;font:600 12px monospace;background:#0b1415e8;color:#f8e9c9;border:1px solid #718a7e;pointer-events:none}.before{left:10px}.after{right:10px}.native{overflow:auto;max-height:80vh}.native .frame{width:max-content}.native img{width:auto;max-width:none}footer{margin:22px 0 28px;padding-top:16px;border-top:1px solid #49635c;color:#8fb7a8;font:12px monospace}.note{font-size:14px}.frame[hidden]{display:none}#viewer{margin-bottom:20px}@media(max-width:600px){main{width:96%}header{font-size:10px;letter-spacing:.5px}button{padding:9px;font-size:12px}nav{gap:5px}.tag{font-size:10px;padding:6px}.note{font-size:13px}}[hidden]{display:none!important}
</style><main><header><span>ALIENS / SURVIVOR</span><span>ATELIER VISUEL · V1.47</span></header>
<nav aria-label="Comparaisons">"""
parts = [head]
for i, (tab, *_) in enumerate(items):
    parts.append(f'<button onclick="select({i})">{html.escape(tab)}</button>')
parts.append('</nav><div class="kicker">COMPARAISON AVEC LA V1.46</div><h1 id="title"></h1><p id="description"></p><div class="toolbar"><label for="split">Avant / Après</label><input id="split" type="range" min="0" max="100" value="0" oninput="splitView()"><button id="native" aria-pressed="false" onclick="nativeSize()">Taille native</button></div><div id="viewer">')
for i, (_, _, _, before, after) in enumerate(items):
    sources = []
    for name in (before, after):
        data = (args.captures / name).read_bytes()
        assert data.startswith(b"\x89PNG\r\n\x1a\n"), name
        sources.append("data:image/png;base64," + base64.b64encode(data).decode())
    label = html.escape(items[i][1], quote=True)
    parts.append(f'<div class="frame" id="scene{i}" hidden><img alt="{label}, v1.47" src="{sources[1]}"><div class="layer"><img alt="{label}, v1.46" src="{sources[0]}"></div><div class="line"></div><span class="tag before">AVANT · 1.46</span><span class="tag after">APRÈS · 1.47</span></div>')
import json
parts.append('</div><p class="note">Les images montrent le rendu du jeu avec des scènes préparées. Les contrôles portent sur les orientations, l’échelle et les écarts entre versions. Les adaptations restent à comparer à des vues primaires autorisées avant de certifier la fidélité artistique 1:1.</p><footer>8 COMPARAISONS · CAPTURES DU MOTEUR · AUCUNE CONNEXION NÉCESSAIRE</footer></main><script>')
parts.append('const scenes='+json.dumps([{'title':i[1],'description':i[2]} for i in items],ensure_ascii=False)+';')
parts.append("""let selected=0;const frames=[...document.querySelectorAll('.frame')];
function select(i){selected=i;frames.forEach((f,j)=>f.hidden=i!==j);document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));document.getElementById('title').textContent=scenes[i].title;document.getElementById('description').textContent=scenes[i].description;splitView()}
function splitView(){const v=document.getElementById('split').value,f=frames[selected];f.querySelector('.layer').style.clipPath='inset(0 '+(100-v)+'% 0 0)';f.querySelector('.line').style.left=v+'%';f.querySelector('.before').hidden=Number(v)===0;f.querySelector('.after').hidden=Number(v)===100}
function nativeSize(){const active=document.getElementById('viewer').classList.toggle('native');document.getElementById('native').setAttribute('aria-pressed',active)}select(0)
</script></html>""")
args.sortie.parent.mkdir(parents=True, exist_ok=True)
args.sortie.write_text("".join(parts))
print(args.sortie, args.sortie.stat().st_size, "octets,", len(items), "comparaisons")
