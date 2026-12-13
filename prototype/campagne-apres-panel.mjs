// BL-LORE-16 — Panneau de la campagne « Après » : écran de lancement (mode de mort, difficulté)
// bilan de sortie par équipier, et bilan final de campagne après la dernière sortie. Seul module de la campagne qui touche au DOM ; les textes et
// les choix viennent de campagne-apres-v142.mjs (fonctions pures, testées sous Node).
// Modèle : panneau de la campagne de Hadley (expedition-career.mjs). Aucun visuel nouveau.
import {apresChoices} from "./campagne-apres-v142.mjs";

const $=id=>document.getElementById("apres-"+id);
const element=(type,text)=>{const node=document.createElement(type);node.textContent=text;return node;};

// onLaunch(death, difficulty) lance la campagne ; onNext() passe à la sortie suivante ou la refait.
export function apresConsole(onLaunch,onNext){
  const panel=$("panel"),launch={death:"normal",difficulty:""};
  let mode="";
  function options(key,host,entries){
    const buttons=entries.map(([id,text])=>{
      const button=element("button",text);
      button.type="button";button.dataset.value=id;
      button.onclick=()=>{launch[key]=id;for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.value===id));};
      return button;
    });
    $(host).replaceChildren(...buttons);
    (buttons.find(b=>b.dataset.value===launch[key])??buttons[0]).onclick();
  }
  function show(next){
    mode=next;
    $("launch").hidden=mode!=="launch";$("bilan").hidden=mode!=="bilan";
    $("close").hidden=mode!=="bilan";$("feedback").textContent="";
    if(!panel.open)panel.showModal();
    ($("go").hidden?$("close"):$("go")).focus();
  }
  // Le lancement ne se referme pas sans choix : il n'existe pas de campagne sans réglages.
  panel.oncancel=e=>{if(mode==="launch")e.preventDefault();};
  $("close").onclick=()=>panel.close();
  $("go").onclick=()=>mode==="launch"?onLaunch(launch.death,launch.difficulty):onNext();
  return {
    panel,
    error(text){$("feedback").textContent=text;},
    launch(card,preset){
      const choices=apresChoices();
      launch.death=preset.death;launch.difficulty=preset.difficulty;
      options("death","death-modes",choices.death);
      options("difficulty","difficulty-modes",choices.difficulty);
      $("title").textContent=card.title;$("brief").textContent=card.brief;
      $("go").hidden=false;$("go").textContent="Commencer la campagne";
      show("launch");
    },
    bilan(view){
      $("title").textContent=view.title;$("brief").textContent=view.outcome;
      $("figures").textContent=view.figures;
      // v1.44 (défaut D7) : au bilan final, l'équipe n'est listée qu'une fois, dans le compte rendu de campagne
      // (état en fin de campagne) ; la liste de la sortie est vidée et masquée.
      const final=view.final??null;
      $("team").hidden=!!final;
      $("team-titre").hidden=!!final;
      $("team").replaceChildren(...(final?[]:view.team).map(m=>{
        const item=element("li","");
        item.dataset.state=m.state;
        item.append(element("strong",m.name),element("span",m.label));
        return item;
      }));
      // Dernière sortie accomplie : compte rendu de campagne, une ligne par paragraphe, puis l'état
      // de chaque équipier en fin de campagne.
      $("final").hidden=!final;
      const roll=element("ul","");
      roll.replaceChildren(...(final?.team??[]).map(m=>{
        const item=element("li","");
        item.dataset.state=m.state;
        item.append(element("strong",m.name),element("span",m.label));
        return item;
      }));
      $("final").replaceChildren(...(final?[element("h3",final.title),...final.lines.map(line=>element("p",line)),roll]:[]));
      $("go").hidden=!view.next;$("go").textContent=view.next;
      show("bilan");
    }
  };
}
