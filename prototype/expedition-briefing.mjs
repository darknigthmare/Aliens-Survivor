// Display only. The simulations own squad membership, cargo and movement.
export const orderName={follow:"Suivre",hold:"Tenir",cover:"Couvrir",retreat:"Repli"};
export const roleName={marine:"Marine",medic:"Médecin",scout:"Éclaireur"};

export function logisticsPoints(world,s){
  const points=[];
  for(const m of s.squad?.members??[]){
    if(!m.aboard)points.push({zone:m.zone,x:m.x,y:m.y,member:m.id,route:"ally-"+m.id,label:m.name+" · "+roleName[m.role]});
  }
  if(s.freight){
    for(const c of s.freight.crates)if(c.state==="waiting")points.push({...c,route:"crate-"+c.id,label:"Caisse de fret "+c.id});
    points.push({...world.freight.dock,route:"dock",label:"Quai de livraison"});
  }
  return points;
}

// Selecting a vehicle leads to its door. Once inside the loader, point to
// the closest available load or to the delivery bay, without changing saves.
export function loaderTarget(world,s,v){
  if(!s.freight||v?.kind!=="loader")return null;
  let nearest=null,best=Infinity;
  for(const c of s.freight.crates){
    if(c.state==="held")return {...world.freight.dock,label:"Livrer la caisse "+c.id,route:"dock"};
    if(c.state!=="waiting"||c.zone!==v.zone)continue;
    const d=Math.hypot(c.x-v.x,c.y-v.y);
    if(d<best){nearest=c;best=d;}
  }
  return nearest&&{...nearest,label:"Charger la caisse "+nearest.id,route:"crate-"+nearest.id};
}

export function squadReadout(summary,total,finished){
  const {recruited,down,aboard,evacuated}=summary;
  const status=finished?evacuated+" évacué"+(evacuated>1?"s":""):aboard+" à bord";
  return "Équipe "+recruited+"/"+total+" · "+down+" à secourir · "+status;
}

export function freightReadout(freight,count){
  const held=freight.crates.find(c=>c.state==="held");
  return "Fret "+count+"/"+freight.crates.length+(held?" · Caisse "+held.id+" chargée":"")+
    " · "+freight.supplies+" soin"+(freight.supplies>1?"s":"")+" au quai";
}

export function vehicleReadout(v,braking){
  const heading=["E","SE","S","SO","O","NO","N","NE"][(Math.round(v.heading/(Math.PI/4))+8)%8];
  const state=braking?"Frein":v.speed<0?"Recul":"Cap "+heading;
  return Math.round(Math.abs(v.speed)*3.6)+" km/h · "+state;
}

export function pilotInstructions(vehicles){
  const kinds=new Set(vehicles.map(v=>v.kind));
  return "V, X / Carré ou Monter pour embarquer. Haut accélère, bas engage la marche arrière, gauche et droite orientent le véhicule. Maintenez Maj, RB / R1 ou Frein pour vous immobiliser avant de descendre."+
    (kinds.has("dropship")?" En Cheyenne, F ou B / Rond pour décoller et atterrir à faible vitesse sur une aire dégagée.":"")+
    (kinds.has("loader")?" Le Power Loader pivote même à l’arrêt.":"");
}

const shortcuts={keyboard:{interact:"E",board:"V",fly:"F",brake:"Maj"},pad:{interact:"A / ×",board:"X / □",fly:"B / ○",brake:"RB / R1"}};
export function fieldPrompt(input,v,action,nearLabel,freightHint){
  const hint=(key,text)=>input==="touch"?text:shortcuts[input][key]+" · "+text;
  if(!v){
    const board=nearLabel&&hint("board","Monter · "+nearLabel);
    return [action&&hint("interact",action.label),board].filter(Boolean).join("   /   ");
  }
  const speed=Math.abs(v.speed);
  if(v.kind==="loader"&&freightHint){
    if(action?.type==="freight"){
      const direction=action.label===freightHint?"":"   /   "+freightHint;
      return hint("interact",action.label)+direction;
    }
    return speed>.1?hint("brake",freightHint.startsWith("Freiner")?freightHint:"Frein · "+freightHint):freightHint;
  }
  if(v.airborne)return speed>2?hint("brake","Freiner pour atterrir"):hint("fly","Atterrir");
  if(v.kind==="dropship")return hint("fly","Décoller")+"   /   "+hint("board","Descendre");
  return speed>.65?hint("brake","Freiner"):hint("board","Descendre");
}
