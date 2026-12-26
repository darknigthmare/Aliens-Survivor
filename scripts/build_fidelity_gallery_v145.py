#!/usr/bin/env python3
"""Assemble les captures originales des contrôles v1.45 dans un guide autonome."""
import argparse
import base64
import html
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("captures", type=Path)
parser.add_argument("sortie", type=Path)
args = parser.parse_args()
items = [
    ("Équipe", "Paquetages des six rôles", "Les tissus olive, rabats et sangles laissent apparaître le camouflage. Les couleurs de rôle restent dans les insignes.", "marines145-before/escouade.png", "marines145-after/escouade.png"),
    ("Échelle réelle", "Marines à l’échelle du jeu", "Chaque ligne montre le même rôle à 14 puis 25 pixels par mètre. Les corps, armes et pieds proviennent des mêmes PNG.", "marines145-nominal/nominal-before.png", "marines145-nominal/nominal-after.png"),
    ("Sur le terrain", "Six équipiers à Hadley", "Même position, même heure et même caméra extérieure. Comparez les équipements sur les silhouettes regroupées sous Sacha.", "fidelity145-before/escouade.png", "fidelity145-after/escouade.png"),
    ("Loader", "Appuis et harnais du Loader", "Les deux patins dépassent devant la cage. Leurs semelles et la ceinture du pilote restent lisibles sous les bras.", "loader145-before/loader-detail.png", "loader145-after/loader-detail.png"),
    ("Loader en jeu", "Manutention à l’échelle native", "Huit directions et huit états, dont la marche, le freinage et plusieurs charges. Les dimensions physiques du Loader sont conservées.", "loader145-before/loader-game.png", "loader145-after/loader-game.png"),
    ("Reine", "La Reine sur son plan de sol", "La croix ambre marque sa position au sol. Le pivot du PNG demeure au thorax. Le rendu compense la hauteur de la caméra source pour placer les appuis autour de cette croix.", "queen145-before/queen-poses.png", "queen145-after/queen-poses.png"),
    ("La chambre", "La Reine dans sa chambre", "Même partie restaurée en pause. Le dessin et le raccord du sac de ponte suivent la correction du plan de sol.", "queen145-before/queen-chamber-1440.png", "queen145-after/queen-chamber-1440.png"),
    ("Hypersommeil", "Pont habitable du Nostromo", "Les parois reçoivent des panneaux clairs et un revêtement mat. Les sept caissons, leur disposition et le plan jouable sont conservés.", "fidelity145-before/hypersommeil.png", "fidelity145-after/hypersommeil.png"),
    ("Carré", "Carré de l’équipage", "Le pont A se distingue des coursives industrielles. Cette disposition est une adaptation du plan existant.", "fidelity145-before/carre.png", "fidelity145-after/carre.png"),
    ("Narcissus", "Navette de secours", "Même traitement clair pour l’habitacle. Les lits, équipements, passages et collisions restent à leur place.", "fidelity145-before/narcissus.png", "fidelity145-after/narcissus.png"),
    ("Guerrier et APC", "Garder les vues du Guerrier à bord", "Le Guerrier placé près de l’avant de l’APC conserve sa vue détaillée vers l’ouest. Avant, l’embarquement sélectionnait une image générique.", "fidelity145-before/warrior-apc.png", "fidelity145-after/warrior-apc.png"),
    ("Machines", "Témoin du pont inférieur", "Ce contrôle doit rester identique. Le nouveau revêtement du Nostromo concerne seulement le pont A et le Narcissus.", "fidelity145-before/machines.png", "fidelity145-after/machines.png"),
]
head = """<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atelier visuel · Aliens Survivor · v1.45</title><style>
*{box-sizing:border-box}body{margin:0;background:#0a1417;color:#e5ebe8;font:16px/1.5 system-ui,sans-serif}main{max-width:1280px;width:94%;margin:auto}header{display:flex;justify-content:space-between;border-bottom:1px solid #536e65;padding:20px 0;font:600 12px monospace;letter-spacing:1.6px;color:#b1d6c6}.kicker{color:#f2bb79;font:600 12px monospace;letter-spacing:1.3px}h1{font-size:clamp(28px,4vw,48px);letter-spacing:-.04em;margin:8px 0 12px}p{color:#b9cfca;max-width:810px;margin:0 0 18px}nav{display:flex;flex-wrap:wrap;gap:7px;margin:20px 0}button{font:600 14px system-ui;cursor:pointer;background:#142427;color:#d9e8e1;border:1px solid #4d6962;border-radius:3px;padding:9px 13px}button:hover{border-color:#fdc080}button[aria-pressed=true]{color:#10251c;background:#c0e0cb}button:focus-visible,input:focus-visible{outline:2px solid #ffc981;outline-offset:3px}.toolbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:15px 0}input{width:min(380px,58vw);accent-color:#e4b979}label{color:#d5e0d9;font-size:14px}.frame{position:relative;overflow:hidden;border:1px solid #5b7b70;background:#18282c;line-height:0}.frame img{display:block;width:100%;height:auto}.layer{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}.line{position:absolute;inset:0 auto 0 50%;width:2px;background:#ffe4ac;pointer-events:none}.tag{position:absolute;top:10px;padding:8px 10px;font:600 12px monospace;background:#0b1415e8;color:#f8e9c9;border:1px solid #718a7e;pointer-events:none}.before{left:10px}.after{right:10px}.native{overflow:auto;max-height:80vh}.native .frame{width:max-content}.native img{width:auto;max-width:none}footer{margin:22px 0 28px;padding-top:16px;border-top:1px solid #49635c;color:#8fb7a8;font:12px monospace}.note{font-size:14px}.frame[hidden]{display:none}#viewer{margin-bottom:20px}@media(max-width:600px){main{width:96%}header{font-size:10px;letter-spacing:.5px}button{padding:9px;font-size:12px}nav{gap:5px}.tag{font-size:10px;padding:6px}.note{font-size:13px}}[hidden]{display:none!important}
</style><main><header><span>ALIENS / SURVIVOR</span><span>ATELIER VISUEL · V1.45</span></header>
<nav aria-label="Comparaisons">"""
parts = [head]
for i, (tab, *_) in enumerate(items):
    parts.append(f'<button onclick="select({i})">{html.escape(tab)}</button>')
parts.append('</nav><div class="kicker">COMPARAISON AVEC LA V1.44</div><h1 id="title"></h1><p id="description"></p><div class="toolbar"><label for="split">Avant / Après</label><input id="split" type="range" min="0" max="100" value="50" oninput="splitView()"><button id="native" aria-pressed="false" onclick="nativeSize()">Taille native</button></div><div id="viewer">')
for i, (_, _, _, before, after) in enumerate(items):
    sources = []
    for name in (before, after):
        data = (args.captures / name).read_bytes()
        assert data.startswith(b"\x89PNG\r\n\x1a\n"), name
        sources.append("data:image/png;base64," + base64.b64encode(data).decode())
    label = html.escape(items[i][1], quote=True)
    parts.append(f'<div class="frame" id="scene{i}" hidden><img alt="{label}, v1.45" src="{sources[1]}"><div class="layer"><img alt="{label}, v1.44" src="{sources[0]}"></div><div class="line"></div><span class="tag before">AVANT · 1.44</span><span class="tag after">APRÈS · 1.45</span></div>')
import json
parts.append('</div><p class="note">Les images montrent le rendu du jeu avec des scènes préparées. Les contrôles portent sur les orientations, l’échelle et les écarts entre versions. Les adaptations restent à comparer à des vues primaires autorisées avant de certifier la fidélité artistique 1:1.</p><footer>12 COMPARAISONS · CAPTURES DU MOTEUR · AUCUNE CONNEXION NÉCESSAIRE</footer></main><script>')
parts.append('const scenes='+json.dumps([{'title':i[1],'description':i[2]} for i in items],ensure_ascii=False)+';')
parts.append("""let selected=0;const frames=[...document.querySelectorAll('.frame')];
function select(i){selected=i;frames.forEach((f,j)=>f.hidden=i!==j);document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));document.getElementById('title').textContent=scenes[i].title;document.getElementById('description').textContent=scenes[i].description;splitView()}
function splitView(){const v=document.getElementById('split').value,f=frames[selected];f.querySelector('.layer').style.clipPath='inset(0 '+(100-v)+'% 0 0)';f.querySelector('.line').style.left=v+'%'}
function nativeSize(){const active=document.getElementById('viewer').classList.toggle('native');document.getElementById('native').setAttribute('aria-pressed',active)}select(0)
</script></html>""")
args.sortie.parent.mkdir(parents=True, exist_ok=True)
args.sortie.write_text("".join(parts))
print(args.sortie, args.sortie.stat().st_size, "octets,", len(items), "comparaisons")
