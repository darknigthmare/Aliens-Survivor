#!/usr/bin/env python3
"""Galerie locale v1.42 ou v1.43 (--motion)."""
from argparse import ArgumentParser
import json
from pathlib import Path
import shutil

WORLDS = {"hadley": "Hadley’s Hope", "planet4": "Planète 4", "fury161": "Fiorina 161",
          "sevastopol": "Sevastopol", "nostromo": "Nostromo"}

SCENES = {
    "quai": ("Quai de départ", "Comparez le balisage de la plateforme et les équipements des premières recrues."),
    "piste": ("Piste Est", "Suivez les joints du revêtement et les marquages qui bordent les postes du chantier."),
    "partie-commune": ("Bloc A", "Les joints, les montants de cloison et les grilles donnent du relief au passage central."),
    "service": ("Coursive de service", "Repérez les attaches des parois et les raccords du caillebotis."),
    "operations": ("Bloc E · Chirurgie", "Inspectez le lit médical, la table de chirurgie et le balisage de la salle."),
    "barrage": ("Brise-vent", "Les plaques de protection, les renforts et les fixations rythment le barrage."),
    "littoral": ("Littoral", "Observez la surface de l’eau et le liseré d’écume au bord du rivage."),
    "fonderie": ("Fonderie", "Suivez les contours métalliques des cloisons et les joints de la passerelle."),
    "plateforme": ("Aire d’atterrissage", "Comparez le marquage du sol et le raccord de la plateforme au terrain."),
    "transit": ("Accès au transit", "Repérez le seuil et les montants des passages de la station."),
    "cryogenie": ("Cryogénie", "Comparez les cloisons et la circulation autour des capsules du pont A."),
    "ruche": ("Ruche", "Vue témoin. La résine et les volumes organiques gardent leur apparence propre."),
    "atelier": ("Power Loader", "Inspectez les bras, les pinces et le poste du pilote au niveau du chantier."),
    "vol": ("Cheyenne en vol", "Examinez la silhouette, les feux et l’ombre portée de la navette au-dessus du quai."),
    "equipe": ("Escouade à pied", "Distinguez les équipements sur le dos et les épaules des équipiers visibles."),
    "colonne": ("Transport blindé", "Comparez la lecture du toit de l’APC et des repères au sol depuis le véhicule."),
    "route": ("Voie de circulation", "Suivez la chaussée, les raccords latéraux et les marques de guidage."),
    "seuil": ("Seuil de liaison", "Les montants et le balisage signalent la fermeture du sas de liaison."),
}

PLATES = [
    ("crew142/escouade.png", "Escouade", "Six rôles vus sous huit angles. Repérez la trousse, l’antenne et les sangles."),
    ("crew142/civils.png", "Habitants et civils", "Comparez les vêtements des groupes à évacuer et la posture de Sacha au sol."),
    ("crew142/gestes.png", "Postures", "De l’appui de marche à la rampe du véhicule, vérifiez l’alignement des accessoires."),
    ("vehicles142/vehicles.png", "Véhicules et charges", "Huit orientations par engin ou charge. Chaque ligne utilise sa propre échelle."),
    ("survival142/atelier.png", "Équipement de survie", "Décors, fournitures, tirs et détails du M577."),
]

MOTION_SCENES = {
    "fonderie": ("Four de la fonderie", "Observez la couronne de métal autour du four et les reflets de la coulée sous les grilles."),
    "piston": ("Commande du piston", "La conduite relie le pupitre de commande au mécanisme hydraulique."),
    "galerie": ("Galerie technique", "Les ventilateurs alternent avec les grilles numérotées le long de la passerelle."),
    "logements": ("Logements du bloc A", "D’un lit à l’autre, les tapis changent de couleur et les photos remplacent le journal."),
    "famille": ("Chambre du bloc D", "Une lumière chaude éclaire la commode. Repérez la silhouette qui se détache sur le tapis."),
    "refectoire": ("Réfectoire", "Des tasses et des journaux restent près des tables. Les lampes murales laissent les passages libres."),
    "chirurgie": ("Bloc opératoire", "Les bandes lumineuses encadrent le lit et la table de chirurgie. Les instruments sont à droite."),
    "medlab": ("Medlab", "Suivez le circuit qui relie les trois cuves au poste de contrôle."),
    "morgue": ("Salle E04", "Comparez l’éclairage du lit et les panneaux des cloisons de part et d’autre de la salle."),
    "couloir": ("Escouade dans le bloc A", "Comparez les appuis des six équipiers et la position des mains selon l’orientation."),
    "marche": ("Marche sous la pluie", "Les empreintes permettent de suivre la formation sur la piste mouillée."),
    "chenal": ("Convoi médical", "Repérez les deux traces de pneus et les projections d’eau à l’arrière du blindé."),
    "appuis": ("Pas du Power Loader", "Les larges empreintes du chargeur alternent de part et d’autre de sa trajectoire."),
    "secours": ("Stabilisation de Sacha", "Observez la couverture et les premières sangles pendant que le cercle de soins se remplit."),
    "portage": ("Portage manuel", "Après la stabilisation, la civière pivote derrière le marine. Comparez les poignées et les attaches."),
    "sas": ("Sas du bloc A", "Le voyant rouge signale la fermeture du sas entre les logements A05 et A06."),
    "ruche": SCENES["ruche"],
}

MOTION_PLATES = [
    ("crew143/gestes.png", "Appuis, tir et recul", "Suivez les gestes des six équipiers. Le changement de chargeur est une animation visuelle."),
    ("crew143/caps.png", "Huit orientations", "Observez le passage de la main droite à la ceinture sous huit angles, au même instant."),
    ("rescue143/secours.png", "Évacuation de Sacha", "Seize vues montrent les soins, le portage, le passage par l’APC et l’interruption du transfert."),
]

SURVIVAL = [
    ("survival142/f79.png", "Nostromo", "Passerelle et pont grillagé."),
    ("survival142/f92.png", "Fiorina 161", "Le four de l’abattoir."),
    ("survival142/f97.png", "Auriga", "Les cuves et les eaux du laboratoire."),
    ("survival142/p12.png", "LV-223", "La chambre du dôme."),
    ("survival142/c17.png", "Planète 4", "Le champ de blé et le parvis de basalte."),
    ("survival142/f24.png", "Renaissance", "Les capsules de la baie médicale."),
    ("survival142/apc.png", "Extraction en APC", "La balise du transport M577."),
]


def build(root, out, motion=False):
    def copy(name):
        src, dest = root / name, out / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
        if dest.read_bytes() != src.read_bytes():
            raise ValueError(f"Copie incomplète de {name}")
        return name

    catalog = MOTION_SCENES if motion else SCENES
    old, new = ("1.42", "1.43") if motion else ("1.41", "1.42")

    def reports(dirname):
        data = json.loads((root / dirname / "scenes.json").read_text(encoding="utf-8"))
        rows = data["reports"]
        if data.get("errors") or len(rows) != len(catalog) or {r["id"] for r in rows} != set(catalog):
            raise ValueError(f"Série de vues invalide dans {dirname}")
        return {r["id"]: r for r in rows}

    before, after = reports("avant"), reports("apres")
    scenes, plates = [], []
    for key, (title, note) in catalog.items():
        r = after[key]
        zoom = r.get("zoom", 1)
        if (any(before[key][k] != r[k] for k in ("worldId", "zone", "x", "y"))
                or before[key].get("zoom", 1) != zoom):
            raise ValueError(f"Cadrages différents pour {key}")
        if motion and zoom != 1:
            note += " Grossissement ×" + str(zoom).replace(".", ",") + "."
        scenes.append(dict(title=title, note=note, site=WORLDS[r["worldId"]],
                           before=copy(f"avant/{key}.png"), src=copy(f"apres/{key}.png")))
    if (root / "avant/ruche.png").read_bytes() != (root / "apres/ruche.png").read_bytes():
        raise ValueError("La vue témoin de la ruche a changé")
    for name, title, note in ([] if motion else SURVIVAL):
        note += " Partie de Survie préparée et mise en pause."
        scenes.append(dict(title=title, note=note, site="Survie",
                           before=copy(f"survival142-before/{Path(name).name}"), src=copy(name)))
    for name, title, note in (MOTION_PLATES if motion else PLATES):
        site = "Survie" if name.startswith("survival142/") else "Expéditions"
        plates.append(dict(title=title, note=note, site=site, src=copy(name)))
    data = json.dumps([scenes, plates], ensure_ascii=False)
    page = HTML.replace("__OLD__", old).replace("__NEW__", new)
    page = page.replace("__HANDLE__", "83%" if motion else "50%").replace("__DATA__", data)
    (out / "index.html").write_text(page, encoding="utf-8")
    print(f"{len(scenes)} comparaisons et {len(plates)} planches dans {out}")


HTML = r"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Aliens Survivor · Galerie de terrain</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--a:#b0f2d2;--b:#839e99;--p:#101d20;--line:#34474a;--text:#e9efeb;--gold:#ffce85}
body{margin:0;background:#091114;color:var(--text);font:16px/1.45 system-ui,sans-serif}
main{width:min(1280px,94%);margin:auto;padding:20px 0}
header,.bar,nav,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{padding-bottom:18px;border-bottom:1px solid var(--line)}
.brand,.meta,.loc,.chip,b,footer,.index{font:600 12px/1.4 ui-monospace,monospace;letter-spacing:.085em;text-transform:uppercase}
.brand{font-size:14px;color:var(--a);display:flex;gap:12px;align-items:center}
.brand svg{width:37px;height:37px}
.brand small{display:block;color:#a1b6b3;font-size:11px;font-weight:400;margin-top:3px}
button{color:#dbe7e2;background:var(--p);border:1px solid var(--line);border-radius:4px;padding:0 15px;min-height:44px;font:600 14px system-ui;cursor:pointer}
button:hover{background:#1d3335;color:white;border-color:var(--a)}
button:focus-visible,dialog div:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
button[aria-pressed=true]{color:#102522;background:var(--a);border-color:var(--a)}
nav,.row{gap:5px}
.layout{display:grid;grid-template-columns:minmax(0,960px) 1fr;gap:24px;padding-top:22px}
aside,article{min-width:0}
article{display:flex;flex-direction:column;gap:15px}
.meta{color:var(--a);display:flex;gap:10px;align-items:center}
.index{color:var(--gold);border-right:1px solid var(--line);padding-right:10px}
h1{font-size:clamp(23px,2.4vw,36px);line-height:1.13;margin:6px 0 0;letter-spacing:-.03em}
.jump{font-size:22px;width:46px;padding:0}
#frame{--cut:50%;position:relative;display:grid;isolation:isolate;overflow:hidden;background:#05090b;box-shadow:0 0 0 1px var(--line);aspect-ratio:16/9}
#frame img{display:block;width:100%;height:100%;object-fit:contain;position:absolute;inset:0;pointer-events:none}
#frame.survival{aspect-ratio:8/5}
#frame:focus-within{outline:3px solid var(--a);outline-offset:3px}
#old{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
.chip{position:absolute;top:12px;font-size:11px;background:#071317e8;padding:6px 10px;border-radius:2px}
#left{left:12px;color:#e8e4d8}
#right{right:12px;color:var(--a)}
#rule{position:absolute;left:var(--cut);top:0;bottom:0;background:var(--a);width:2px;box-shadow:0 0 3px #000;transform:translateX(-1px)}
#rule::before{content:"‹  ›";font:700 23px/36px system-ui;text-align:center;white-space:pre;position:absolute;top:__HANDLE__;left:50%;width:40px;height:40px;transform:translate(-50%,-50%);border:2px solid var(--a);border-radius:50%;color:var(--a);background:#091519}
#split{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
#split::-webkit-slider-thumb{-webkit-appearance:none;width:2px;height:100%}
#split{-webkit-appearance:none}
#split::-moz-range-thumb{width:2px;height:100%;border:0}
.tip{font-size:14px;color:#a7bbb7}
p{margin:0;font-size:16px;color:#d0dedb;max-width:72ch}
aside h2{color:#b4c9c6;font:600 13px ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;margin:0 0 14px}
#list{display:grid;gap:6px;max-height:min(74vh,720px);overflow:auto;padding:4px;scrollbar-color:#466062 transparent}
#list button{width:100%;height:72px;display:grid;grid-template-columns:78px 1fr;gap:12px;align-items:center;padding:7px;text-align:left;background:transparent;border-color:transparent}
#list img{display:block;width:78px;height:54px;object-fit:cover;border-radius:2px}
#list button:hover{background:#14272b}
#list [aria-current=true]{border-color:#85bca7;background:#1a3031}
#list button span{font-size:14px}
.loc{display:block;color:#a4bfba;font-size:10px;margin-bottom:3px}
footer{color:#8ba4a3;border-top:1px solid var(--line);padding-top:16px;margin-top:24px;font-size:11px}
dialog{background:#101b1e;border:1px solid #6e9791;padding:12px;color:var(--text);width:96vw;max-width:none;max-height:none}
dialog::backdrop{background:#03090bf5}
dialog div{overflow:auto;max-height:calc(94dvh - 92px);margin-top:12px}
dialog img{display:block;margin:auto}
dialog strong{font-size:17px}
[hidden],#frame.plate .comparison{display:none!important}
#frame.plate{cursor:zoom-in}
@media(max-width:1020px){
.layout{gap:14px;grid-template-columns:minmax(0,1fr) 216px}
#list button{grid-template-columns:60px 1fr;gap:7px}
#list img{width:60px;height:45px}
#list button span{font-size:13px}
#list{max-height:560px}
.tip{max-width:200px}
}
@media(max-width:760px){
main{padding-top:12px}
.layout{grid-template-columns:1fr;padding-top:16px;gap:18px}
header{flex-wrap:wrap;padding-bottom:12px}
.brand{font-size:13px}
.brand svg{width:30px}
header nav{width:100%}
nav button{flex:1}
article{gap:11px}
#buttons{flex-wrap:wrap;gap:8px}
#presets{width:100%}
#presets button{flex:1;padding:0 4px}
.tip{max-width:none;font-size:13px}
p{font-size:15px}
#list{display:flex;max-height:none}
#list button{flex:none;width:145px;height:auto;display:block;padding:5px}
#list img{width:100%;height:70px;margin-bottom:6px}
aside h2{margin-bottom:5px}
.chip{top:6px;font-size:10px;padding:5px}
#left{left:6px}#right{right:6px}
footer{flex-wrap:wrap}
}
@media(min-width:761px) and (max-height:550px){
main{padding:6px 0;width:98%}
header{padding-bottom:6px}
.layout{padding-top:8px}
article{gap:8px}
h1{font-size:20px;margin-top:1px}
#frame{width:min(100%,calc((100dvh - 178px) * 16 / 9));min-width:280px;align-self:center}
#frame.survival{width:min(100%,calc((100dvh - 178px) * 8 / 5))}
#list{max-height:calc(100dvh - 114px)}
}
</style>
</head>
<body>
<main>
<header>
<div class="brand"><svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2">
<path d="M2 14V3h11M27 3h11v11M2 26v11h11m14 0h11V26M20 5v30"/><circle cx="20" cy="20" r="10"/><path d="M20 10a10 10 0 0 1 0 20z" fill="currentColor"/>
</svg><div>Aliens / Survivor<small>Galerie de terrain · v__NEW__</small></div></div>
<nav aria-label="Collections">
<button id="scenes" aria-pressed="true">Comparaisons</button>
<button id="plates" aria-pressed="false">Planches</button>
</nav>
</header>
<div class="layout">
<article>
<div class="bar">
<div aria-live="polite" aria-atomic="true">
<div class="meta"><span class="index" id="count"></span><span id="site"></span></div>
<h1 id="title"></h1>
</div>
<div class="row"><button id="prev" class="jump" aria-label="Vue précédente">←</button><button id="next" class="jump" aria-label="Vue suivante">→</button></div>
</div>
<div id="frame">
<img id="current" alt="">
<img id="old" class="comparison" alt="">
<span id="left" class="chip comparison">Avant · __OLD__</span>
<span id="right" class="chip comparison">Après · __NEW__</span>
<span id="rule" class="comparison"></span>
<input id="split" class="comparison" type="range" min="0" max="100" value="50" aria-label="Position de la séparation">
</div>
<div id="buttons" class="bar">
<div class="row" id="presets">
<button data-cut="100">Avant</button>
<button data-cut="50">Moitié</button>
<button data-cut="0">Après</button>
</div>
<button id="zoom" hidden>Agrandir</button>
<span id="hint" class="tip"></span>
</div>
<p id="note"></p>
</article>
<aside aria-labelledby="heading"><h2 id="heading"></h2><div id="list"></div></aside>
</div>
<footer><span>Prototype · __NEW__</span><span>Vues de contrôle du jeu</span></footer>
</main>
<dialog id="detail" aria-labelledby="caption">
<header><strong id="caption"></strong><button id="close" autofocus>Fermer</button></header>
<div tabindex="0" aria-label="Vue en taille réelle"><img id="large" alt=""></div>
</dialog>
<script>
const groups=__DATA__,q=id=>document.getElementById(id);
const number=n=>String(n).padStart(2,"0");
const indices=[0,0],split=q("split"),list=q("list"),detail=q("detail");
let group=0;
function adjust(){
  const v=Number(split.value);
  q("frame").style.setProperty("--cut",v+"%");
  q("rule").hidden=!v||v===100;
  q("left").hidden=v<30;
  q("right").hidden=v>70;
  split.setAttribute("aria-valuetext",v+" % avant, "+(100-v)+" % après");
  for(const b of q("presets").children)b.setAttribute("aria-pressed",Number(b.dataset.cut)===v);
}
function show(index){
  const rows=groups[group],n=(index+rows.length)%rows.length,item=rows[n];
  indices[group]=n;
  q("frame").classList.toggle("survival",!group&&item.site==="Survie");
  q("count").textContent=number(n+1)+" / "+number(rows.length);
  q("site").textContent=item.site;
  q("title").textContent=item.title;
  q("current").src=item.src;
  q("current").alt=item.title+(group?"":" après modification");
  if(!group){
    q("old").src=item.before;
    q("old").alt=item.title+" avant modification";
  }
  q("note").textContent=item.note;
  for(const [i,b] of Array.from(list.children).entries())b.setAttribute("aria-current",i===n);
  const selected=list.children[n];
  if(list.scrollHeight>list.clientHeight){
    list.scrollTop=selected.offsetTop-list.offsetTop+(selected.offsetHeight-list.clientHeight)/2;
  }else{
    list.scrollLeft=selected.offsetLeft-list.offsetLeft+(selected.offsetWidth-list.clientWidth)/2;
  }
}
function select(id){
  group=id;
  q("scenes").setAttribute("aria-pressed",!group);
  q("plates").setAttribute("aria-pressed",!!group);
  q("presets").hidden=!!group;
  q("zoom").hidden=!group;
  q("hint").textContent=group?"Ouvrez la planche pour lire les détails.":"Déplacez la ligne ou utilisez les flèches du curseur.";
  q("frame").classList.toggle("plate",!!group);
  q("heading").textContent=group?"Planches détaillées":"Vues de terrain";
  list.replaceChildren();
  groups[group].forEach((item,i)=>{
    const b=document.createElement("button"),img=new Image(),label=document.createElement("span"),loc=document.createElement("small");
    img.alt="";img.src=item.src;
    loc.className="loc";loc.textContent=number(i+1)+" · "+item.site;
    label.append(loc,item.title);b.append(img,label);
    b.onclick=()=>show(i);
    list.append(b);
  });
  show(indices[group]);
}
q("scenes").onclick=()=>select(0);
q("plates").onclick=()=>select(1);
q("prev").onclick=()=>show(indices[group]-1);
q("next").onclick=()=>show(indices[group]+1);
split.oninput=adjust;
for(const b of q("presets").children)b.onclick=()=>{split.value=b.dataset.cut;adjust()};
q("frame").onclick=q("zoom").onclick=()=>{
  if(group){
    const item=groups[group][indices[group]];
    q("caption").textContent=item.title;
    q("large").src=item.src;q("large").alt=item.title;
    detail.showModal();
    q("large").parentNode.scrollTo(0,0);
  }
};
q("close").onclick=()=>detail.close();
document.addEventListener("keydown",event=>{
  if(detail.open||event.target===split||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
    event.preventDefault();
    show(indices[group]+(event.key==="ArrowLeft"?-1:1));
  }
});
adjust();select(0);
</script>
</body></html>
"""


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--motion", action="store_true", help="Comparer les animations et décors des versions 1.42 et 1.43")
    parser.add_argument("racine", type=Path)
    parser.add_argument("sortie", type=Path)
    args = parser.parse_args()
    build(args.racine, args.sortie, args.motion)
