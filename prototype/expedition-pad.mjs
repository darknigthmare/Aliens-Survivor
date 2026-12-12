import {sampleGamepad} from "./gamepad.mjs";

let previous, allowed=true;
export function readExpeditionPad(){
  if(!allowed || document.hidden || !document.hasFocus() || !navigator.getGamepads){
    previous=null;return null;
  }
  let pads;
  try{pads=Array.from(navigator.getGamepads());}
  catch(error){if(error.name==="SecurityError")allowed=false;previous=null;return null;}
  const live=pads.filter(pad=>pad?.connected && pad.mapping==="standard");
  const pad=live.find(pad=>pad.index===previous?.index) || live[0];
  if(!pad){previous=null;return null;}
  previous=sampleExpeditionPad(pad,previous);
  return previous;
}

export function sampleExpeditionPad(pad,previous){
  const sample=sampleGamepad(pad,previous);
  if(sample.edges.has("noisemaker"))sample.edges.add("squad");
  sample.brake=sample.pressed.has("medical");
  const mapHeld=!!pad.buttons[8]?.pressed;
  if(previous?.index===pad.index && mapHeld&&!previous.mapHeld)sample.edges.add("map");
  sample.mapHeld=mapHeld;
  sample.defenseHeld=!!pad.buttons[11]?.pressed;
  if(previous?.index===pad.index&&sample.defenseHeld&&!previous.defenseHeld)sample.edges.add("defense");
  sample.recoveryHeld=!!pad.buttons[10]?.pressed;
  if(previous?.index===pad.index&&sample.recoveryHeld&&!previous.recoveryHeld)sample.edges.add("recovery");
  sample.fire=!!pad.buttons[7]?.pressed;
  const rx=pad.axes[2]||0,ry=pad.axes[3]||0;
  if(Math.hypot(rx,ry)>.25)sample.aim=Math.atan2(ry,rx);
  return sample;
}

export function steerDialog(dialog,edges){
  const controls=[...dialog.querySelectorAll("button,select,input,summary,a")].filter(el=>!el.disabled && el.getClientRects().length && (el.tagName==="SUMMARY" || !el.closest("details:not([open])")));
  if(!controls.length)return;
  const index=controls.indexOf(document.activeElement);
  const item=controls[Math.max(0,index)];
  const vertical=Number(edges.has("down"))-Number(edges.has("up"));
  const horizontal=Number(edges.has("right"))-Number(edges.has("left"));
  if(vertical){controls[(Math.max(index,0)+vertical+controls.length)%controls.length].focus();return;}
  if(horizontal && item instanceof HTMLSelectElement && item.options.length){
    for(let n=1;n<=item.options.length;n++){
      const next=(item.selectedIndex+n*horizontal+item.options.length)%item.options.length;
      if(!item.options[next].disabled){item.selectedIndex=next;break;}
    }
    return;
  }
  if(horizontal && item.type==="range"){
    if(horizontal>0)item.stepUp();else item.stepDown();
    item.dispatchEvent(new Event("input"));return;
  }
  if(edges.has("confirm")){
    if(item instanceof HTMLSelectElement)item.dispatchEvent(new Event("change"));
    else item.click();
  }
}
