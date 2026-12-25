// Optional evidence renderer: npm install --no-save @napi-rs/canvas in a separate tool environment.
// Renders the real game modules on native Canvas; does not automate or replace browser gameplay.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const canvasPackage=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas' : '@napi-rs/canvas';
const {createCanvas,Image:NativeImage}=require(canvasPackage);
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
const pending=[];
globalThis.Image=class extends NativeImage {
 set src(value){
  const previousError=this.onerror;
  pending.push(new Promise((resolve,reject)=>{this.onload=()=>{this.decode().then(resolve,reject)};this.onerror=error=>{previousError?.(error);reject(error)};}));
  super.src=value instanceof URL?fileURLToPath(value):value;
 }
};
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}};
const mod=async name=>import(pathToFileURL(root+'/prototype/'+name));
const {INDIVIDUAL_SPRITES}=await mod('individual-sprite-registry-v145.mjs');
const {loadIndividualSprite,individualSpriteReady,drawIndividualHero,drawIndividualWeapon,drawIndividualResource}=await mod('individual-sprites-v145.mjs');
const {drawIndividualScenery}=await mod('individual-scenery-v145.mjs');
const {dessinerCaseArt}=await mod('quartiers-art-v144.mjs');
const {derelictPlan}=await mod('quartiers-derelict-v144.mjs');
const ids=['sergeant_apone','cpl_ferro','bishop','annalee_call','arch_expedition_scientist','arch_scavenger','arch_synth_2142','weapon_m41a','weapon_pistol','weapon_f44aa','weapon_motion_tracker','weapon_auriga_pistol','prop_derelict_floor','prop_derelict_wall','prop_space_jockey','prop_base_generator','prop_base_generator_destroyed','prop_derelict_exterior','prop_engineer_floor','prop_engineer_pillar','prop_engineer_niche'];
const resources=Object.fromEntries(ids.filter(id=>INDIVIDUAL_SPRITES[id]).map(id=>[id,loadIndividualSprite(id)]));
await Promise.all(pending);
for(const [id,res]of Object.entries(resources))if(!individualSpriteReady(res))throw Error('PNG decode failed: '+id);
const out=root+'/docs/art/evidence/v145';mkdirSync(out,{recursive:true});
function surface(title){const canvas=createCanvas(1600,900),ctx=canvas.getContext('2d');ctx.fillStyle='#101b1c';ctx.fillRect(0,0,1600,900);ctx.fillStyle='#d5e9d8';ctx.font='bold 30px sans-serif';ctx.fillText(title,36,48);return{canvas,ctx};}
const {canvas,ctx}=surface('V145 · Rendu des modules du jeu · poses initiales');
const specimens=[['sergeant_apone','weapon_m41a'],['cpl_ferro','weapon_pistol'],['bishop','weapon_motion_tracker'],['annalee_call','weapon_auriga_pistol'],['arch_scavenger','weapon_f44aa'],['arch_synth_2142','weapon_f44aa']];
const results=[];
for(let i=0;i<specimens.length;i++){
 const [crewId,weaponId]=specimens[i],x=270+(i%3)*530,y=230+Math.floor(i/3)*375;
 ctx.fillStyle='#193033';ctx.fillRect(x-235,y-115,470,290);
 ctx.save();ctx.translate(x,y);ctx.scale(4,4);
 const run={crewId,weaponId,p:{x:0,y:0,marineHeading:0}};
 results.push({crewId,weaponId,hero:drawIndividualHero(ctx,run),weapon:drawIndividualWeapon(ctx,run)});
 ctx.restore();ctx.font='19px sans-serif';ctx.fillStyle='#d5e9d8';ctx.fillText(crewId,x-215,y+135);ctx.font='16px sans-serif';ctx.fillText(weaponId+' · échelle ×4',x-215,y+160);
}
ctx.font='17px sans-serif';ctx.fillText('Rendu natif Canvas des fonctions du jeu ; ce document ne remplace pas un test de partie dans le navigateur.',36,872);
writeFileSync(out+'/renderer-operators.png',canvas.toBuffer('image/png'));
const scene=surface('V145 · Derelict · habillage du plan existant');
const plan=derelictPlan(12345),s={seed:12345,grid:plan.base,quartiers:{lieu:'derelict'},terrain:{quartiers:plan.defs.map(q=>({...q,ouvert:true}))}};
scene.ctx.save();scene.ctx.translate(800,490);scene.ctx.scale(1.6,1.6);scene.ctx.translate(-114.5*32,-25.5*32);
for(let y=18;y<34;y++)for(let x=101;x<128;x++)dessinerCaseArt(scene.ctx,s,plan,plan.defs,x,y);
const seat=drawIndividualScenery(scene.ctx,s);
drawIndividualHero(scene.ctx,{crewId:'arch_expedition_scientist',p:{x:111*32,y:26*32,marineHeading:0}});
scene.ctx.restore();scene.ctx.font='17px sans-serif';scene.ctx.fillText('Le siège utilise le bloc solide existant de 3 × 3 cases. Carte originale du jeu ; proportions du décor à revoir.',36,872);
writeFileSync(out+'/renderer-derelict.png',scene.canvas.toBuffer('image/png'));
const props=surface('V145 · Décors individuels · contrôle alpha sur damier');
const propsIds=['prop_derelict_exterior','prop_base_generator','prop_base_generator_destroyed','prop_engineer_pillar','prop_engineer_niche','prop_space_jockey'];
for(let i=0;i<propsIds.length;i++){
 const x=270+(i%3)*530,y=235+Math.floor(i/3)*365;
 for(let ty=-145;ty<145;ty+=20)for(let tx=-230;tx<230;tx+=20){props.ctx.fillStyle=(((tx+230)/20+(ty+145)/20)%2)?'#314748':'#1c3032';props.ctx.fillRect(x+tx,y+ty,20,20)}
 drawIndividualResource(props.ctx,resources[propsIds[i]],{x,y,width:310});props.ctx.fillStyle='#d5e9d8';props.ctx.font='18px sans-serif';props.ctx.fillText(propsIds[i],x-220,y+175);
}
writeFileSync(out+'/renderer-props.png',props.canvas.toBuffer('image/png'));
const result={method:'Native @napi-rs/canvas module rendering, not browser gameplay',viewport:[1600,900],decodedIds:Object.keys(resources),operators:results,derelictSeat:seat,passed:seat&&results.every(r=>r.hero&&r.weapon)};
writeFileSync(out+'/renderer-checks.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
