import {MISSIONS,missionCount,canExtend,canContinue,SPECIALTY_XP,SPECIALTIES,careerReport} from "./world-career.mjs";
import {frontierMeter,frontierLog} from "./world-frontier.mjs";
import {gridSummary} from "./world-grid.mjs";
import {reliefSummary,transferDuration,convoyCount} from "./world-relief.mjs";
import {roleName} from "./expedition-briefing.mjs";
import {steerDialog} from "./expedition-pad.mjs";
import {interimReview,finalReview,endingTerminal} from "./world-ending.mjs";
import {alertStatus} from "./world-alert.mjs";
import {DEATH_MODES,CAMPAIGN_DIFFICULTIES,awaitingLaunch,campaignClosed,closureReason,progressionSummary} from "./world-progression.mjs";
import {DEFAULT_DIFFICULTY} from "./difficulty.mjs";
import {FREEPLAY_OFFER,canFreeplay,freeplayCard,freeplayPanel,freeplaySummary} from "./world-freeplay.mjs";

const $=id=>document.getElementById("career-"+id);
const element=(type,text)=>{
  const node=document.createElement(type);node.textContent=text;return node;
};
const plur=(n,label)=>n+" "+label+(n>1?"s":"");

export function frontierHud(s){
  const f=s.frontier,box=document.getElementById("frontier-status");
  if(box.dataset.phase!==(f?.phase??""))box.dataset.phase=f?.phase??"";
  const meter=frontierMeter(s);
  box.hidden=!meter;
  if(!meter)return;
  const gauge=document.getElementById("frontier-value");
  gauge.hidden=!meter.duration;
  gauge.value=f.phase==="window"?1-meter.fraction:meter.fraction;
  box.classList.toggle("warning",meter.interrupted||f.phase==="window");
  for(const [id,value] of [["title",meter.title],["count",meter.duration?meter.left.toFixed(1).replace(".",",")+" s":""],["hint",meter.hint]]){
    const node=document.getElementById("frontier-"+id);
    if(node.textContent!==value)node.textContent=value;
  }
}

function story(s){
  const final=finalReview(s);
  const f=s.frontier,offer=!final&&canContinue(s),ending=s.freeplay?null:interimReview(s);
  $("frontier").hidden=!offer;
  $("story").hidden=!offer&&!f&&!final;
  if($("story").hidden)return;
  if(final){
    // BL-LORE-15 — état final : sort du matériel et raccord au film.
    $("story-title").textContent="État final · "+final.cause;
    $("story-line").textContent="La campagne est close. Ce bilan reste consultable.";
    $("calls").hidden=true;
    $("story-ledger").replaceChildren(...final.lines.map(line=>element("span",line)));
    return;
  }
  $("story-title").textContent=offer?"Appel du poste Est · 5 nouvelles sorties":ending?ending.label+" · "+ending.title:"Relève · Canal 06";
  $("story-line").textContent=offer?"Sacha ne peut plus marcher. Le réseau de la colonie s’éteint secteur par secteur. Votre équipe peut encore intervenir.":ending?.text??f.message.text;
  $("calls").hidden=offer;
  $("story-ledger").replaceChildren();
  if(!f)return;
  const lines=[f.transferred+" patients · "+f.condition+" %"];
  if(f.care||s.stretcher.done)lines.push("Sacha · "+(f.care||s.stretcher.care)+" %");
  if(f.convoy||s.driver.phase==="complete")lines.push((f.convoy===2||s.driver.assisted>=55&&s.driver.landed>0)?"Convoi · Équipage":"Convoi · Manuel");
  if(s.grid.phase!=="idle")lines.push(gridSummary(s));
  if(f.links)lines.push(["","Abri alimenté","Tour alimentée","Deux lignes rétablies"][f.links]);
  $("story-ledger").append(...lines.map(line=>element("span",line)));
  $("calls").querySelector("ol").replaceChildren(...frontierLog(s).map(text=>element("li",text)));
}

export function convoyHud(s){
  const panel=document.getElementById("convoy-status"),b=s.relief;
  panel.hidden=s.career?.stage!==4||s.recovery.patient!=="safe"||b.phase==="delivered"||s.result!=="playing";
  if(panel.hidden)return;
  const loading=b.phase==="awaiting",duration=transferDuration(b);
  const v=s.vehicles[s.seat],active=v?.kind===b.carrier,stopped=b.elapsed>0;
  const percent=loading||stopped?Math.floor(b.elapsed/duration*100):Math.ceil(b.stability);
  const limit=v?.airborne?42:18;
  const fast=active&&Math.abs(v.speed)>limit;
  const n=convoyCount(s);
  const title=stopped?(loading?"Embarquement":"Transfert"):loading?"Au quai · "+n+" personnes":n+" à bord · "+(b.carrier==="apc"?"APC":"Cheyenne");
  const hint=stopped?"Restez à l’arrêt · "+(duration-b.elapsed).toFixed(1).replace(".",",")+" s":
    loading?"Stationnez sur la piste pendant 2,5 s":!active?"Reprenez le transport médical":
    (fast?"Ralentissez":"Stabilité")+" · "+Math.floor(limit*3.6)+" km/h max · arrêt "+duration+" s";
  panel.classList.toggle("warning",fast||b.stability<45);
  document.getElementById("convoy-title").textContent=title;
  document.getElementById("convoy-count").textContent=percent+" %";
  document.getElementById("convoy-hint").textContent=hint;
  document.getElementById("convoy-value").value=percent;
}

export function careerConsole(onAction){
  const panel=$("panel");
  let opening=false,pending=null;
  function showChoice(text="",callback=null){
    pending=callback;$("feedback").textContent=text;
    $("cancel").hidden=$("confirm").hidden=!callback;
    $("base").disabled=!!callback;
    $("extend").disabled=!!callback;
    $("frontier").disabled=$("free").disabled=!!callback;
    if(callback)$("cancel").focus();
  }
  function close(){
    if(pending){showChoice();$("close").focus();}
    else if(!opening)panel.close();
    else $("back").focus();
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  $("close").onclick=$("cancel").onclick=close;
  $("confirm").onclick=()=>pending?.();
  // BL-LORE-18 : mort du joueur et difficulté de la horde, choisies une fois au lancement.
  const launch={death:"normal",difficulty:DEFAULT_DIFFICULTY};
  function options(key,host,entries){
    const buttons=entries.map(([id,text])=>{
      const button=element("button",text);
      button.type="button";button.dataset.value=id;
      button.onclick=()=>{launch[key]=id;for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.value===id));};
      return button;
    });
    $(host).replaceChildren(...buttons);
    buttons.find(b=>b.dataset.value===launch[key]).onclick();
  }
  options("death","death-modes",Object.entries(DEATH_MODES).map(([id,mode])=>[id,mode.label+" · "+mode.effect]));
  options("difficulty","difficulty-modes",CAMPAIGN_DIFFICULTIES.map(d=>[d.id,d.label]));
  $("launch").onclick=()=>onAction("launch",launch.death,launch.difficulty);
  $("advance").onclick=()=>onAction("advance");
  $("frontier").onclick=()=>showChoice("Poursuivre la campagne avec cette équipe ? La sortie 6 remplacera le bilan du convoi dans la sauvegarde.",()=>onAction("frontier"));
  $("extend").onclick=()=>showChoice("Poursuivre avec cette équipe et sa base ? La sortie 4 remplacera ce bilan dans la sauvegarde.",()=>onAction("extend"));
  // BL-LORE-27 : sortie libre depuis le bilan de la dixième sortie, puis à chaque retour.
  $("free").onclick=()=>showChoice(FREEPLAY_OFFER.confirm,()=>onAction("free"));
  function paint(world,s,intro=false,notice=""){
    opening=intro;
    const c=s.career,report=careerReport(world,s),records=report?.next??c,mission=freeplayCard(s)??MISSIONS[c.stage];
    const final=finalReview(s),terminal=!final&&!intro&&endingTerminal(s).visible;
    $("extend").hidden=!canExtend(s)||!!final;
    story(s);
    $("relief").hidden=!canExtend(s)&&!s.relief;
    $("relief").textContent=canExtend(s)?"Appel du quai · Deux sorties facultatives. Des civils sont bloqués dans le monte-charge. Dégagez-les, puis organisez un convoi médical. L’équipe, les pertes et les véhicules vous suivent.":reliefSummary(s);
    $("back").hidden=$("launch").hidden=!intro;
    $("close").hidden=intro;
    $("base").hidden=!s.base||!!final||!!report&&!terminal;
    $("base").textContent=intro?"Préparer à la base":report?"Terminal de fin · Opérations":"Consulter la base";
    const closed=!final&&campaignClosed(s);
    $("death").hidden=!intro||!awaitingLaunch(s);
    $("progress").textContent=[progressionSummary(s),alertStatus(s),s.frontier?freeplaySummary(s):""].filter(Boolean).join(" · ");
    $("free").hidden=!canFreeplay(s)||!!final||closed;
    $("free").textContent=s.freeplay?FREEPLAY_OFFER.next:FREEPLAY_OFFER.first;
    $("advance").hidden=!report||report.finished||!!final||closed;
    $("advance").textContent=report?.log.won?"Déployer · "+MISSIONS[c.stage+1]?.title:"Repartir avec les survivants";
    $("title").textContent=final?final.title:report?.finished?(s.frontier?"Bilan intermédiaire · Dixième sortie":"Campagne accomplie"):report?.log.won?"Extraction réussie":
      report?"Liaison perdue":mission.title;
    $("brief").textContent=final?final.text:report?
      plur(report.log.home,"équipier")+" à bord · "+plur(report.log.lost,"perte")+
        ((s.relief||s.frontier)&&!report.log.rescued?". ":" · "+plur(report.log.rescued,"civil")+" à l’abri sur cette sortie. ")+
        (report.finished?(s.frontier?"Les dix sorties sont terminées. Ce bilan est intermédiaire : seul le terminal de fin, aux Opérations de la base, clôt la campagne. Le journal radio reste accessible ici.":s.relief?"Le poste médical a pris le relais. Les cinq sorties sont terminées.":"La transmission est passée. Le dossier reste consultable depuis le journal."):
          MISSIONS[records.stage].brief):mission.brief;
    if(closed){
      $("title").textContent="Campagne close · "+closureReason(s);
      $("brief").textContent="Le dossier de cette équipe est clos et ne peut plus repartir. Il reste consultable. « Nouvelle campagne », dans le menu de pause, en ouvre un autre.";
    }
    const free=!final&&!closed&&freeplayPanel(s);
    if(free){$("title").textContent=free.title;$("brief").textContent=free.brief;}
    $("risk").hidden=!!report;
    $("track").replaceChildren(...MISSIONS.slice(0,missionCount(s)).map((m,i)=>{
      const li=element("li",m.title);
      li.title=String(i+1)+" · "+m.title;
      if(i<records.stage)li.className="past";
      else if(i===records.stage)li.setAttribute("aria-current","step");
      return li;
    }));
    $("stores").textContent=plur(records.kits,"soin")+" en réserve · Stock "+s.base.stock+(report?.income?" + "+report.income:"");
    $("roster").replaceChildren(...s.squad.members.map(m=>{
      const r=records.roster[m.id],row=element("article",""),main=element("div","");
      const result=report?.team.find(t=>t.id===m.id);
      if(r.lost||final)row.className="casualty";
      const status=final?final.team[m.id]:r.lost?"Perte définitive":result?.status??(!m.recruited?"Disponible":m.hp?m.hp+" PV":"À terre");
      const specialty=r.specialty==="veteran"?SPECIALTIES[m.id]:SPECIALTIES[r.specialty];
      main.append(element("strong",m.name+" · "+roleName[m.id]),element("small",
        [status,r.injured?"Blessure persistante":"",r.xp+" XP"+(result?.gain?" (+"+result.gain+")":""),specialty].filter(Boolean).join(" · ")));
      row.append(main);
      function choice(skill,label,detail){
        const button=element("button",label);button.id="career-"+m.id+"-"+skill;
        button.onclick=()=>showChoice(m.name+" · "+detail,()=>onAction("train",m.id,skill));
        row.append(button);
      }
      if(!r.lost&&!report&&!intro){
        if(!r.specialty&&r.xp>=SPECIALTY_XP){
          choice("veteran","Vétéran",SPECIALTIES[m.id]+". Spécialisation définitive.");
          choice("survivor","Survivant",SPECIALTIES.survivor+". Spécialisation définitive.");
        }
        if(r.injured&&records.kits&&(!m.recruited||m.hp))choice("heal","Traiter","Soigner la blessure avec une réserve médicale ?");
      }
      return row;
    }));
    $("benefits").textContent=intro?"Sauvegarde distincte de l’exploration libre. Recrutez avec E à chaque départ. Une extraction rapporte 60 XP et ouvre le choix d’une spécialisation dans le dossier.":
      "Vétéran renforce le rôle de l’équipier. Survivant réduit les dégâts reçus. Une blessure réduit les PV de départ, la vitesse et les dégâts. Traitez-la ou laissez l’équipier en réserve une sortie réussie. Chaque civil évacué et chaque soin inutilisé au quai fournissent une réserve à l’extraction.";
    $("history").hidden=!records.history.length;
    $("history").querySelector("ol").replaceChildren(...records.history.map(r=>
      element("li",MISSIONS[r.stage].title+" · "+(r.won?"Extraction":"Échec")+" · "+r.home+" à bord · "+plur(r.lost,"perte"))));
    $("history").querySelector("ol").start=records.sorties-records.history.length+1;
    showChoice(notice);
    if(!panel.open){$("history").open=$("calls").open=false;panel.showModal();panel.querySelector(".career-sheet").scrollTop=0;}
    (intro?$("launch"):final?$("close"):canContinue(s)?$("frontier"):canExtend(s)?$("extend"):!$("free").hidden?$("free"):!$("advance").hidden?$("advance"):$("close")).focus({preventScroll:true});
  }
  function steer(edges){
    if(edges.has("door")||edges.has("pause"))return close();
    if(edges.has("left"))edges.add("up");
    if(edges.has("right"))edges.add("down");
    steerDialog(panel,edges);
  }
  return {panel,paint,steer,error:text=>showChoice(text)};
}
