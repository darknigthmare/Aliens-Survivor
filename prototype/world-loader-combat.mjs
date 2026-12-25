// BL-LORE-24 (bible v1.42, §2 et §5) : en campagne, le Power Loader se bat avec ses propres
// attaques. Le pilote ne tire pas ; l'escouade continue de tirer autour (world-squad.mjs).
// Module pur : aucun DOM, aucun hasard. Unités : mètres, secondes, radians.
// Classement : mécanique ORIGINALE (frappe des pinces d'un engin de manutention).
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";
import {signalField} from "./field-cues.mjs";
import {HORDE,hordeCooldown,hordeRange,hordeDamage} from "./world-horde.mjs";

// Valeurs PROVISOIRES, à régler au playtest. Mesure de réglage (sortie 2, pilote seul et immobile,
// 300 s simulées, quatre difficultés) : un pilote qui fait face au contact le plus proche tient les
// 300 s ; un pilote qui ne pivote jamais est débordé par l'arrière, d'où le rôle de l'escouade.
export const LOADER_STRIKE=Object.freeze({
  cooldown:.7,          // PROVISOIRE : délai entre deux frappes
  range:3.4,            // PROVISOIRE : portée depuis le centre de l'engin (les pinces sont à l'avant)
  arc:Math.PI,          // PROVISOIRE : ouverture totale, centrée sur le cap de l'engin (demi-plan avant)
  damage:60,            // PROVISOIRE : dégâts par contact touché ; la frappe balaie tout l'arc
  flash:.18,            // animation des bras déjà dessinée par world-loader-art.mjs (plafond sauvegardé)
  effect:.16            // durée de l'arc lumineux de la frappe
});

const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));

// BL-LORE-30 : les améliorations de niveau (dégâts, cadence, portée) renforcent la frappe dans la
// même proportion que le tir à pied. Rangs nuls : valeurs de LOADER_STRIKE, inchangées.
export function loaderStrikeConfig(h){
  if(!h?.ranks)return LOADER_STRIKE;
  return {...LOADER_STRIKE,
    cooldown:LOADER_STRIKE.cooldown*hordeCooldown(h)/HORDE.baseCooldown,
    range:LOADER_STRIKE.range*hordeRange(h)/HORDE.baseRange,
    damage:LOADER_STRIKE.damage*hordeDamage(h)/HORDE.baseDamage};
}

// Un contact est à portée de frappe : dans le secteur, vivant, devant l'engin, en vue directe.
export function inLoaderStrike(v,e,config=LOADER_STRIKE){
  const dx=e.x-v.x,dy=e.y-v.y,d=Math.hypot(dx,dy);
  return e.hp>0&&d<=config.range&&(d<1e-9||Math.abs(turn(Math.atan2(dy,dx)-v.heading))<=config.arc/2+1e-9);
}
export function loaderStrikeTargets(s,v,zone,clearSight,config=loaderStrikeConfig(s.horde)){
  const out=[];
  for(const contact of worldContacts(s)){
    const e=contact.enemy;
    if(e.zone===zone.id&&inLoaderStrike(v,e,config)&&clearSight(zone,v,e))out.push(contact);
  }
  return out;
}

// Un pas de combat de l'engin. Le délai est celui de la horde (« cooldown », déjà sauvegardé et déjà
// décompté par stepHorde) : le pilote ne tire pas, ce compteur est libre aux commandes de l'engin.
// Frappe automatique dès qu'un contact est dans l'arc ; « manual » (touche de tir) frappe même à vide.
// Retourne le nombre de contacts touchés, ou -1 si aucune frappe n'est partie.
export function stepLoaderStrike(s,v,zone,clearSight,manual=false){
  const h=s.horde;
  if(h.cooldown>0)return -1;
  const config=loaderStrikeConfig(h),targets=loaderStrikeTargets(s,v,zone,clearSight,config);
  if(!targets.length&&!manual)return -1;
  h.cooldown=config.cooldown;
  v.flash=LOADER_STRIKE.flash;
  signalField(s,"loaderStep",v.x,v.y,v.heading);
  // Les éliminations passent par la transition commune : XP, coffres d'élite, compteurs.
  for(const contact of targets)damageWorldContact(s,contact,config.damage);
  return targets.length;
}

// Effet visuel, dérivé de l'état sans rien sauvegarder : pendant « effect » secondes après la frappe.
// À cadence égale, le tir à pied ne remonte jamais le délai aussi haut (HORDE.baseCooldown < cooldown - effect).
export function loaderStrikeEffect(s){
  const v=s.vehicles?.[s.seat],config=loaderStrikeConfig(s.horde),left=(s.horde?.cooldown??0)-(config.cooldown-config.effect);
  if(!s.campaign||v?.kind!=="loader"||left<=0)return null;
  return {x:v.x,y:v.y,heading:v.heading,range:config.range,arc:config.arc,
    progress:Math.min(1,Math.max(0,1-left/config.effect))};
}

// Arc et éclats : formes originales simples, sans redessiner l'engin.
export function drawLoaderStrike(ctx,s,reduced=false){
  const fx=loaderStrikeEffect(s);
  if(!fx)return false;
  const k=reduced?1:fx.progress,half=fx.arc/2,r=fx.range*(reduced?1:.55+.45*k);
  ctx.save();ctx.translate(fx.x,fx.y);ctx.rotate(fx.heading);
  ctx.globalAlpha=reduced?.6:1-k*.8;
  ctx.strokeStyle="#ffd166";ctx.lineWidth=.16;ctx.lineCap="round";
  ctx.beginPath();ctx.arc(0,0,r,-half,half);ctx.stroke();
  ctx.fillStyle="#ffd16633";
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-half,half);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#fff4c2";ctx.lineWidth=.08;
  ctx.beginPath();
  for(const a of [-half*.6,0,half*.6]){
    ctx.moveTo(Math.cos(a)*r*.82,Math.sin(a)*r*.82);ctx.lineTo(Math.cos(a)*r*1.08,Math.sin(a)*r*1.08);
  }
  ctx.stroke();ctx.restore();
  return true;
}
