#!/usr/bin/env python3
"""Assemble les captures originales des contrôles v1.49 dans un guide autonome."""
import argparse
import base64
import html
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("captures", type=Path)
parser.add_argument("sortie", type=Path)
args = parser.parse_args()
items = [('Pas latéraux', 'Garder la visée pendant le pas de côté', 'Les jambes disposent de cycles propres, rendus depuis le rig sous huit caps. Les quatre tenues partagent les mêmes appuis, avec leur teinte et leurs bottes conservées.', 'civilian-locomotion149-qa/strafe_left-before.png', 'civilian-locomotion149-qa/strafe_left-after.png'), ('Recul', 'Reculer sans retourner le buste', 'Le recul suit huit appuis sous huit caps. La sélection dépend du déplacement relatif à la visée. Les contacts restent sur le plan du rig et ne constituent pas une IK de terrain.', 'civilian-locomotion149-qa/backward-before.png', 'civilian-locomotion149-qa/backward-after.png'), ('Équipe', 'Six rôles, mains et réserves distinctes', 'Chaque rôle atteint sa réserve puis ramène le chargeur vers son arme. Les minuteries et les quantités viennent du combat existant, sans changer les cadences.', 'team149-before/team-reload-detail.png', 'team149-after/team-reload-detail.png'), ('Huit caps', 'Conserver les contacts de recharge', 'Les deux bras gardent leur longueur et les mains suivent leur point de prise. Les gestes sont des adaptations projetées, avec les sources d’armes préservées.', 'team149-before/team-reload-directions.png', 'team149-after/team-reload-directions.png'), ('Cheyenne', 'Jambes, vérins et patins mobiles', 'Seize coques sans train peint accompagnent quatre montages articulés. La montée précède le repli et les patins rejoignent le plan de sol au posé.', 'gear149-before/gear-detail.png', 'gear149-after/gear-detail.png'), ('Effets réduits', 'Le train dans les poses au sol et en vol', 'Le rendu réduit choisit la pose canonique de l’état de vol. La reprise conserve cet état sans sérialiser un demi-repli visuel.', 'gear149-before/gear-reduced.png', 'gear149-after/gear-reduced.png'), ('Guerrier', 'Corps et bras réellement séparés', 'Les coupes et les morceaux viennent des volumes du modèle existant. Sept poses et huit angles conservent le même plan de sol. La séparation reste cosmétique et ne modifie pas les récompenses.', 'trauma149-before/leftArm.png', 'trauma149-after/leftArm.png'), ('Queue', 'Trajectoire, retombée et dépouille', 'La pièce possède un ancrage continu, une ombre au sol et sept poses propres. Les jets d’acide sont visuels. Le descripteur de la partie séparée est conservé dans la sauvegarde.', 'trauma149-before/tail.png', 'trauma149-after/tail.png')]
head = """<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atelier visuel · Aliens Survivor · v1.49</title><style>
*{box-sizing:border-box}body{margin:0;background:#0a1417;color:#e5ebe8;font:16px/1.5 system-ui,sans-serif}main{max-width:1280px;width:94%;margin:auto}header{display:flex;justify-content:space-between;border-bottom:1px solid #536e65;padding:20px 0;font:600 12px monospace;letter-spacing:1.6px;color:#b1d6c6}.kicker{color:#f2bb79;font:600 12px monospace;letter-spacing:1.3px}h1{font-size:clamp(28px,4vw,48px);letter-spacing:-.04em;margin:8px 0 12px}p{color:#b9cfca;max-width:810px;margin:0 0 18px}nav{display:flex;flex-wrap:wrap;gap:7px;margin:20px 0}button{font:600 14px system-ui;cursor:pointer;background:#142427;color:#d9e8e1;border:1px solid #4d6962;border-radius:3px;padding:9px 13px}button:hover{border-color:#fdc080}button[aria-pressed=true]{color:#10251c;background:#c0e0cb}button:focus-visible,input:focus-visible{outline:2px solid #ffc981;outline-offset:3px}.toolbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:15px 0}input{width:min(380px,58vw);accent-color:#e4b979}label{color:#d5e0d9;font-size:14px}.frame{position:relative;overflow:hidden;border:1px solid #5b7b70;background:#18282c;line-height:0}.frame img{display:block;width:100%;height:auto}.layer{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}.line{position:absolute;inset:0 auto 0 50%;width:2px;background:#ffe4ac;pointer-events:none}.tag{position:absolute;top:10px;padding:8px 10px;font:600 12px monospace;background:#0b1415e8;color:#f8e9c9;border:1px solid #718a7e;pointer-events:none}.before{left:10px}.after{right:10px}.native{overflow:auto;max-height:80vh}.native .frame{width:max-content}.native img{width:auto;max-width:none}footer{margin:22px 0 28px;padding-top:16px;border-top:1px solid #49635c;color:#8fb7a8;font:12px monospace}.note{font-size:14px}.frame[hidden]{display:none}#viewer{margin-bottom:20px}@media(max-width:600px){main{width:96%}header{font-size:10px;letter-spacing:.5px}button{padding:9px;font-size:12px}nav{gap:5px}.tag{font-size:10px;padding:6px}.note{font-size:13px}}[hidden]{display:none!important}
</style><main><header><span>ALIENS / SURVIVOR</span><span>ATELIER VISUEL · V1.49</span></header>
<nav aria-label="Comparaisons">"""
parts = [head]
for i, (tab, *_) in enumerate(items):
    parts.append(f'<button onclick="select({i})">{html.escape(tab)}</button>')
parts.append('</nav><div class="kicker">COMPARAISON AVEC LA V1.48</div><h1 id="title"></h1><p id="description"></p><div class="toolbar"><label for="split">Avant / Après</label><input id="split" type="range" min="0" max="100" value="0" oninput="splitView()"><button id="native" aria-pressed="false" onclick="nativeSize()">Taille native</button></div><div id="viewer">')
for i, (_, _, _, before, after) in enumerate(items):
    sources = []
    for name in (before, after):
        data = (args.captures / name).read_bytes()
        assert data.startswith(b"\x89PNG\r\n\x1a\n"), name
        sources.append("data:image/png;base64," + base64.b64encode(data).decode())
    label = html.escape(items[i][1], quote=True)
    parts.append(f'<div class="frame" id="scene{i}" hidden><img alt="{label}, v1.49" src="{sources[1]}"><div class="layer"><img alt="{label}, v1.48" src="{sources[0]}"></div><div class="line"></div><span class="tag before">AVANT · 1.48</span><span class="tag after">APRÈS · 1.49</span></div>')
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
