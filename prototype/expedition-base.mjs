import {ROOMS,PACKAGES,baseOptions,atBase} from "./world-base.mjs";
import {MISSIONS} from "./world-career.mjs";
import {bondStatus} from "./world-specialists.mjs";
import {steerDialog} from "./expedition-pad.mjs";
import {endingTerminal} from "./world-ending.mjs";
import {drawEndingTerminal} from "./world-ending-art.mjs";
import {generatorStatus} from "./world-generator.mjs";

const get=id=>document.getElementById("base-"+id);
const element=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
// Original oblique room sections, drawn with the same cutaway and grid.
const moduleArt={
  ops:'<path d="M25 42V23l26-13v16L25 42m51-14V11l26 13v17L76 28M30 26l15-8m37 0 15 8M23 45l15 7 11-6-15-7zM77 46l12 6 14-7-11-6z"/><path class="lit" d="M41 36l22-11 22 11-22 11zM41 36v7l22 11V47m0 7 22-11v-7"/><path d="m52 35 7-2 2 3 6-4 9 4-10 5zM63 14v10m-5-5h10M55 56v4l8 4 8-4v-4"/>',
  clinic:'<path d="M24 37V22l25-12v15zM28 29l6-3 2-5 3 5 5-6M79 13v21m-5-20h10v9l-5 2m4 10 5 3M43 40l12 6 27-14-12-6zM55 46v7l27-14v-7M43 40v7l12 6m14-8v6l-12 6-8-4M29 43l9 5v8l-9-5zm61 3v9l10-6v-8z"/><path class="lit" d="M56 11h5V6h6v5h5v6h-5v5h-6v-5h-5zM62 30l7-3 10 5-7 3z"/>',
  hangar:'<path d="M20 42V25l7-4 4 2v17l-7 4zm76-21 7 3v18l-7 4-4-2V27zM25 24l34-17 9 1 32 16M38 52l43-22 11 5-43 23zM74 59l28-14M22 44l28-14M53 64l14-7"/><path class="lit" d="M36 37l27-14 16 7v9L52 53l-16-8zM36 37l16 8 27-15M52 45v8M40 36l7-8 16-8 9 4 7 6M47 28l10 5 15-8M57 33l-5 9"/><path d="M62 11v5m4-4v4M39 41l6 3M64 45v5l5-3v-4m-13 6v5l4-2v-5"/>',
  quarters:'<path d="M55 10l9-4 11 6v12l-9 5-11-5zM55 10l11 6 9-4m-9 4v13M49 49l14-7 14 7-14 7zM63 56v8M54 61l9 4 10-5M55 37l8-4 9 4-8 4z"/>'+
    [0,1].map(t=>'<g transform="'+(t?'translate(126 0) scale(-1 1)':'')+'"><path class="lit" d="M22 31l22-11 9 5-22 11zM22 31v15l9 5V36m0 15 22-11V25"/><path d="m22 41 22-11 9 5-22 11zM44 21l8 4-6 3-8-4zM34 35v15m7-18v14m-7-6 7-4m-7 9 7-4"/></g>').join("")
};
function schematic(id){
  return '<svg viewBox="0 0 126 78" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">'+
    '<path opacity=".6" d="M4 40 63 10l59 30-59 30zM4 40v5l59 30 59-30v-5M63 70v5"/>'+
    '<path opacity=".4" stroke-dasharray="2 2" d="m12 35 60 30m-20 0 60-30M13 44l57-30m-17-1 59 32"/>'+
    moduleArt[id]+'</svg>';
}

export function commandConsole(onAction){
  const panel=get("panel"),plan=get("plan"),options=get("options");
  let room="ops",current,site,briefing,armed=false;
  for(const [id,title] of Object.entries(ROOMS)){
    const tile=element("button","");
    tile.dataset.room=id;
    tile.setAttribute("aria-controls","base-room");
    tile.innerHTML=schematic(id);
    tile.append(element("b",title),element("small",""));
    tile.onclick=()=>{room=id;armed=false;paint();};
    plan.append(tile);
  }
  get("close").onclick=()=>panel.close();
  function paint(message=""){
    const s=current,b=s.base,c=s.career,team=s.squad.members,ready=atBase(site,s);
    get("location").textContent=String(c.stage+1).padStart(2,"0")+" / "+MISSIONS[c.stage].title;
    get("stock").textContent="Stock "+b.stock+" / 30";
    for(const t of plan.children){
      t.setAttribute("aria-pressed",String(t.dataset.room===room));
      t.querySelector("small").textContent="Niv. "+b.rooms[t.dataset.room];
    }
    get("deployment").textContent=b.prep?"Soutien · "+PACKAGES[b.prep]+" / "+(b.used?"Livré":"Prêt"):
      b.deployed?"Sortie en cours · Aucun soutien":"Choisissez un soutien avant de quitter la plateforme.";
    get("room-title").textContent=ROOMS[room]+" · Niveau "+b.rooms[room];
    const rows=get("details");
    rows.replaceChildren();
    function row(name,detail){
      const line=document.createElement("div");
      line.append(element("b",name),element("span",detail));rows.append(line);
    }
    if(room==="hangar"){
      get("readout").textContent="Énergie, transmission et direction. La flotte revient à la plateforme entre deux sorties.";
      for(const v of s.vehicles)row(({apc:"APC",loader:"Power Loader",dropship:"Cheyenne"})[v.kind],
        ["fuel","drive","steering"].map(k=>Math.floor(v.maintenance[k])+" %").join("  /  ")+
        " · Flancs G "+Math.floor(s.recovery.sides[v.kind].left)+" % / D "+Math.floor(s.recovery.sides[v.kind].right)+" %");
    }else if(room==="ops"){
      get("readout").textContent="Un seul soutien par sortie, choix définitif. Matériaux · "+s.defense.materials;
      // BL-LORE-25 : état du générateur principal, réparable à pied sur place.
      row("Générateur principal",generatorStatus(s));
    }else{
      const clinic=room==="clinic";
      get("readout").textContent=clinic?"Une perte est définitive. Relevez les équipiers à terre sur le terrain.":
        "À 20 de lien, un binôme proche réduit les dégâts. À 60, sa cadence augmente aussi.";
      if(clinic)row("Vous",Math.ceil(s.hp)+" / 100 PV");
      for(const m of team){
        const r=c.roster[m.id],pair=bondStatus(s,m);
        row(m.name,r.lost?"Perdu":!m.hp?"À terre":clinic?
          (r.injured?"Blessé · ":"")+Math.ceil(m.hp)+" / "+m.maxHp+" PV":
          (pair.partner?pair.partner.name+" · "+pair.score+" / 100":m.recruited?"En service":"Réserve")+
          " · Moral "+s.morale.crew[m.id].morale+" · Stress "+s.morale.crew[m.id].stress);
      }
    }
    options.replaceChildren();
    for(const action of baseOptions(site,s,room)){
      const opt=element("button","");
      opt.dataset.base=action.id;
      opt.classList.toggle("selected",b.prep===action.id);
      opt.disabled=!!action.locked;
      opt.append(element("b",action.label),element("span",action.cost?"−"+action.cost+" stock":"Gratuit"),
        element("small",action.detail));
      if(action.locked&&ready)opt.append(element("em",action.locked));
      opt.onclick=()=>{
        paint(onAction(room,action.id));
        if(!panel.open)return;
        const next=options.querySelector('[data-base="'+action.id+'"]:enabled')||plan.querySelector('[aria-pressed="true"]');
        next.focus({preventScroll:true});
      };
      options.append(opt);
    }
    if(room==="ops")terminal(s,ready);
    get("feedback").textContent=message||(!ready?"Consultation à distance. Revenez à pied à moins de 8 m du départ ou de la plateforme.":
      briefing?"Les choix seront sauvegardés au lancement de la campagne.":"Chaque décision est enregistrée dans le journal de campagne.");
  }
  // BL-LORE-15 — terminal de fin : visible une fois débloqué, jamais lancé
  // seul. Premier temps : armer. Second temps : confirmer, ou annuler.
  function terminal(s,ready){
    const t=endingTerminal(s,ready);
    if(!t.visible||t.closed||briefing){armed=false;return;}
    const box=element("section",""),icon=document.createElement("canvas");
    box.className="ending-terminal";box.dataset.armed=String(armed);
    icon.width=120;icon.height=72;icon.setAttribute("aria-hidden","true");
    const pen=icon.getContext?.("2d");
    if(pen)drawEndingTerminal(pen,icon.width,icon.height,armed);
    box.append(icon,element("b","Terminal de fin"),element("small",t.reason+". Le terminal propose de clore la campagne. "+
      "Rien ne l’impose : vous pouvez continuer à jouer et y revenir plus tard."));
    const button=(id,label,note,run)=>{
      const b=element("button","");b.dataset.base=id;
      b.append(element("b",label),element("span",note));b.onclick=run;box.append(b);return b;
    };
    if(t.locked){
      armed=false;box.append(element("em",t.locked));
    }else if(!armed){
      button("ending-arm","Armer la séquence","Étape 1 sur 2",()=>{armed=true;paint();
        options.querySelector('[data-base="ending-cancel"]')?.focus({preventScroll:true});});
    }else{
      box.append(element("em","Action irréversible. Toute l’équipe et les personnes présentes mourront. "+
        "La campagne sera close dans la sauvegarde et ne pourra plus être reprise. Le Cheyenne est déjà reparti sans passager ; "+
        "l’APC, les défenses posées et les postes de secours seront détruits ; l’outillage de la colonie restera sur place."));
      button("ending-cancel","Annuler","Rien ne change",()=>{armed=false;paint();});
      button("ending","Déclencher définitivement","Étape 2 sur 2",()=>{
        armed=false;
        const message=onAction("ops","ending");
        if(panel.open)paint(message);
      });
    }
    options.append(box);
  }
  function show(world,s,intro){
    site=world;current=s;briefing=intro;room="ops";armed=false;
    paint();panel.showModal();plan.firstElementChild.focus({preventScroll:true});
    panel.querySelector(".base-scroll").scrollTop=0;
  }
  function steer(edges){
    if(edges.has("door")||edges.has("pause"))return panel.close();
    if(edges.has("left"))edges.add("up");
    if(edges.has("right"))edges.add("down");
    steerDialog(panel,edges);
  }
  return {panel,show,steer};
}
