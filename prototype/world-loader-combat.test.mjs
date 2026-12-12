// BL-LORE-24 : frappe des pinces du Power Loader en campagne. Tests déterministes, sans navigateur.
import {test} from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {startCareer} from "./world-career.mjs";
import {launchCampaign} from "./world-progression.mjs";
import {HORDE,hadleyHorde,hordeDamage,hordeRange} from "./world-horde.mjs";
import {HORDE_CONTACT_XP} from "./world-contacts.mjs";
import {LOADER_STRIKE,loaderStrikeConfig,inLoaderStrike,loaderStrikeTargets,stepLoaderStrike,loaderStrikeEffect,drawLoaderStrike} from "./world-loader-combat.mjs";

const sight=()=>true;
function piloting(world=hadley){
  const s=world===hadley?startCareer(hadley):beginWorld(world);
  if(world===hadley)assert.ok(launchCampaign(s,"normal","colonial"));
  const seat=s.vehicles.findIndex(v=>v.kind==="loader"),v=s.vehicles[seat];
  s.seat=seat;Object.assign(s.player,{x:v.x,y:v.y});
  s.horde.nextSpawn=1e6;
  return {s,v,zone:hadley.zones.find(z=>z.id===s.zone)};
}
// Place un contact de horde en coordonnées polaires par rapport au cap de l'engin.
function contact(s,v,distance,bearing=0,hp=1,kind="warrior"){
  const a=v.heading+bearing,e={id:s.horde.nextId++,kind,zone:s.zone,x:v.x+Math.cos(a)*distance,y:v.y+Math.sin(a)*distance,
    hp,heading:0,moving:false,elite:kind==="elite"};
  s.horde.enemies.push(e);
  return e;
}

test("frappe : les réglages sont des données cohérentes avec le reste du moteur",()=>{
  assert.ok(Object.isFrozen(LOADER_STRIKE));
  for(const key of ["cooldown","range","arc","damage","flash","effect"])assert.ok(LOADER_STRIKE[key]>0,key);
  assert.ok(LOADER_STRIKE.arc<Math.PI*2&&LOADER_STRIKE.effect<LOADER_STRIKE.cooldown);
  // world-horde.mjs : un warrior blesse le pilote à moins de 1,45 m. Les pinces portent plus loin.
  assert.ok(LOADER_STRIKE.range>1.45);
  // world-vehicles.mjs refuse une sauvegarde dont l'animation de l'engin dépasse 0,18 s.
  assert.ok(LOADER_STRIKE.flash<=.18);
  // L'effet visuel se lit sur le délai : le tir à pied ne doit jamais l'allumer.
  assert.ok(HORDE.baseCooldown<LOADER_STRIKE.cooldown-LOADER_STRIKE.effect);
});

test("frappe : portée et arc, devant l'engin seulement",()=>{
  const v={x:10,y:10,heading:Math.PI/2},at=(d,b)=>({hp:5,x:v.x+Math.cos(v.heading+b)*d,y:v.y+Math.sin(v.heading+b)*d});
  const half=LOADER_STRIKE.arc/2;
  assert.ok(inLoaderStrike(v,at(LOADER_STRIKE.range-1e-6,0)));
  assert.ok(!inLoaderStrike(v,at(LOADER_STRIKE.range+.01,0)));
  assert.ok(inLoaderStrike(v,at(2,half-.01))&&inLoaderStrike(v,at(2,-half+.01)));
  assert.ok(!inLoaderStrike(v,at(2,half+.01))&&!inLoaderStrike(v,at(2,-half-.01)));
  assert.ok(!inLoaderStrike(v,at(1,Math.PI)),"un contact dans le dos n'est pas touché");
  assert.ok(!inLoaderStrike(v,{...at(1,0),hp:0}));
  // Le passage par ±π ne casse pas l'arc.
  assert.ok(inLoaderStrike({x:0,y:0,heading:Math.PI},{hp:1,x:-2,y:-.1}));
});

test("frappe : automatique à portée, balaie l'arc, rapporte l'XP, respecte la cadence",()=>{
  const {s,v,zone}=piloting();
  const front=contact(s,v,2.4,0),side=contact(s,v,2.4,.9),tough=contact(s,v,2,-.4,LOADER_STRIKE.damage+10);
  const behind=contact(s,v,2,Math.PI),far=contact(s,v,LOADER_STRIKE.range+2,0);
  assert.deepEqual(loaderStrikeTargets(s,v,zone,sight).map(c=>c.enemy),[front,side,tough]);
  assert.equal(stepLoaderStrike(s,v,zone,sight),3);
  assert.equal(s.horde.kills,2);
  assert.equal(s.horde.xp,2*HORDE_CONTACT_XP.warrior);
  assert.equal(tough.hp,10);
  assert.deepEqual(s.horde.enemies,[tough,behind,far]);
  assert.equal(s.horde.cooldown,LOADER_STRIKE.cooldown);
  assert.equal(v.flash,LOADER_STRIKE.flash);
  assert.equal(stepLoaderStrike(s,v,zone,sight),-1,"pas de seconde frappe avant la fin du délai");
  assert.equal(stepLoaderStrike(s,v,zone,sight,true),-1,"la touche de tir ne contourne pas le délai");
  s.horde.cooldown=0;
  assert.equal(stepLoaderStrike(s,v,zone,sight),1);
  assert.equal(s.horde.kills,3);
});

test("frappe : sans contact dans l'arc, rien ne part, sauf frappe manuelle à vide",()=>{
  const {s,v,zone}=piloting();
  const behind=contact(s,v,2,Math.PI);
  assert.equal(stepLoaderStrike(s,v,zone,sight),-1);
  assert.equal(s.horde.cooldown,0);
  assert.equal(stepLoaderStrike(s,v,zone,sight,true),0);
  assert.equal(s.horde.cooldown,LOADER_STRIKE.cooldown);
  assert.equal(behind.hp,1);
  // Un obstacle entre l'engin et le contact arrête la frappe.
  s.horde.cooldown=0;contact(s,v,2,0);
  assert.equal(stepLoaderStrike(s,v,zone,()=>false),-1);
});

test("frappe en jeu : cadence tenue par le moteur, élite entamée, sauvegarde valide",()=>{
  const {s,v}=piloting();
  const elite=contact(s,v,2.2,0,320,"elite");
  s.hurt=1e6; // on mesure la frappe, pas les blessures du pilote
  let last=elite.hp,strikes=0;
  for(let i=0;i<120;i++){
    stepWorld(hadley,s,{},1/60);
    if(elite.hp<last){strikes++;last=elite.hp;}
    assert.equal(s.shots.length,0,"le pilote ne tire pas");
    assert.equal((s.tracers??[]).length,0);
  }
  assert.equal(strikes,1+Math.floor((2-1/60)/LOADER_STRIKE.cooldown),"une frappe au premier pas, puis une par délai");
  assert.equal(elite.hp,320-strikes*LOADER_STRIKE.damage);
  s.hurt=0;
  assert.ok(decodeWorld(encodeWorld(s),hadley),"état rechargé après une frappe");
});

test("frappe manuelle : la touche de tir déclenche la frappe à vide, en campagne seulement",()=>{
  const {s,v}=piloting();
  stepWorld(hadley,s,{},1/60);
  assert.equal(loaderStrikeEffect(s),null);
  stepWorld(hadley,s,{fire:true},1/60);
  assert.ok(s.horde.cooldown>0&&v.flash>0);
  const fx=loaderStrikeEffect(s);
  assert.ok(fx&&fx.x===v.x&&fx.heading===v.heading&&fx.progress>=0&&fx.progress<1);
  for(let i=0;i<12;i++)stepWorld(hadley,s,{},1/60);
  assert.equal(loaderStrikeEffect(s),null,"l'effet s'éteint après "+LOADER_STRIKE.effect+" s");
  const survival=piloting(hadleyHorde);
  contact(survival.s,survival.v,2,0);
  stepWorld(hadleyHorde,survival.s,{fire:true},1/60);
  assert.equal(survival.s.horde.kills,0,"l'Expédition de survie garde sa règle");
  assert.equal(survival.v.flash,0);
});

test("frappe : à pied, le tir automatique reprend et n'allume pas l'effet",()=>{
  const {s,v}=piloting();
  s.seat=-1;
  contact(s,v,6,0);
  stepWorld(hadley,s,{},1/60);
  assert.equal(s.horde.kills,1);
  assert.equal(loaderStrikeEffect(s),null);
});

test("frappe : l'effet visuel ne trace qu'un arc et des éclats, sans image",()=>{
  const {s}=piloting();
  const calls=[],ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push(k);},set:(t,k,x)=>{t[k]=x;return true;}});
  assert.equal(drawLoaderStrike(ctx,s),false);
  assert.equal(calls.length,0);
  stepWorld(hadley,s,{fire:true},1/60);
  assert.equal(drawLoaderStrike(ctx,s),true);
  assert.ok(calls.includes("arc")&&calls.includes("stroke")&&!calls.includes("drawImage"));
  assert.equal(calls.filter(k=>k==="save").length,calls.filter(k=>k==="restore").length);
  assert.equal(drawLoaderStrike(ctx,s,true),true,"mouvement réduit : arc fixe");
});

test("escouade : elle continue de tirer pendant que le joueur pilote le Power Loader",()=>{
  const {s,v}=piloting();
  // Contact dans le dos de l'engin, hors de l'arc et hors de portée des pinces : seule l'escouade peut l'abattre.
  const target=contact(s,v,5,Math.PI,1);
  const marine=s.squad.members[0];
  Object.assign(marine,{recruited:true,zone:s.zone,x:target.x+Math.cos(v.heading+Math.PI)*3,y:target.y+Math.sin(v.heading+Math.PI)*3});
  const before=marine.shotAt;
  for(let i=0;i<60&&s.horde.kills===0;i++)stepWorld(hadley,s,{},1/60);
  assert.equal(s.horde.kills,1,"l'escouade abat le contact que l'engin ne peut pas atteindre");
  assert.ok(marine.shotAt>before,"le tir vient bien d'un membre de l'escouade");
  assert.equal(s.shots.length,0);
  assert.equal(v.flash,0,"l'engin n'a pas frappé");
  assert.equal(s.horde.xp,HORDE_CONTACT_XP.warrior,"l'élimination de l'escouade rapporte aussi l'XP");
});

test("frappe : les améliorations de niveau la renforcent comme le tir à pied (BL-LORE-30)",()=>{
  const {s,v,zone}=piloting();
  assert.deepEqual({...loaderStrikeConfig(s.horde)},{...LOADER_STRIKE},"rangs nuls : valeurs de base");
  Object.assign(s.horde.ranks,{damage:2,cadence:1,range:3});
  const c=loaderStrikeConfig(s.horde);
  assert.ok(Math.abs(c.damage-LOADER_STRIKE.damage*hordeDamage(s.horde)/HORDE.baseDamage)<1e-9);
  assert.ok(Math.abs(c.damage-90)<1e-9,"+25 % par rang de dégâts");
  assert.ok(Math.abs(c.cooldown-LOADER_STRIKE.cooldown*.88)<1e-9,"−12 % d'intervalle par rang de cadence");
  assert.ok(Math.abs(c.range-LOADER_STRIKE.range*hordeRange(s.horde)/HORDE.baseRange)<1e-9);
  assert.ok(c.range>LOADER_STRIKE.range&&c.arc===LOADER_STRIKE.arc);
  // Un contact hors de la portée de base est touché ; un contact à 70 PV tombe en une frappe.
  const far=contact(s,v,LOADER_STRIKE.range+.5,0,70);
  assert.equal(inLoaderStrike(v,far),false);
  assert.equal(loaderStrikeTargets(s,v,zone,sight).length,1);
  s.horde.cooldown=0;
  assert.equal(stepLoaderStrike(s,v,zone,sight),1);
  assert.ok(!s.horde.enemies.includes(far)||far.hp<=0);
  assert.ok(Math.abs(s.horde.cooldown-c.cooldown)<1e-9);
  const fx=loaderStrikeEffect(s);
  assert.ok(fx&&Math.abs(fx.range-c.range)<1e-9&&fx.progress===0);
  assert.ok(decodeWorld(encodeWorld(s),hadley),"sauvegarde valide avec la cadence améliorée");
});
