import {test} from "node:test";
import assert from "node:assert/strict";
import {drawHadleyRain} from "./field-fx.mjs";
import {hadleyWeather} from "./world-atmosphere.mjs";
import {groundScale} from "./mission-projection.mjs";
import {beginWorld,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import * as sound from "./world-space-audio.mjs";

function rainFrame(verticalScale,sky=hadleyWeather(80)){
  const c={x:0,y:0,w:660/14,h:380/(14*verticalScale),scale:14,verticalScale};
  let state={a:14,d:14*verticalScale,e:0,f:0},stack=[],point;
  const lines=[],ellipses=[];
  const screen=(x,y)=>[state.a*x+state.e,state.d*y+state.f];
  const ctx={save(){stack.push({...state});},restore(){state=stack.pop();},
    translate(x,y){state.e+=x*state.a;state.f+=y*state.d;},scale(x,y){state.a*=x;state.d*=y;},
    beginPath(){},stroke(){},moveTo(x,y){point=screen(x,y);},lineTo(x,y){lines.push([point,screen(x,y)]);},
    ellipse(x,y,rx,ry){ellipses.push([...screen(x,y),rx*state.a,ry*state.d]);}};
  drawHadleyRain(ctx,c,80,sky);
  assert.equal(stack.length,0);
  return {lines,ellipses};
}

test("la pluie conserve longueur, angle et budget écran en trois quarts",()=>{
  const top=rainFrame(1),oblique=rainFrame(groundScale("three-quarter"));
  assert.ok(top.lines.length>30);
  assert.equal(oblique.lines.length,top.lines.length,"le sol élargi ne doit pas multiplier les gouttes écran");
  for(let i=0;i<top.lines.length;i++)for(let axis=0;axis<2;axis++){
    const delta=frame=>frame.lines[i][1][axis]-frame.lines[i][0][axis];
    assert.ok(Math.abs(delta(top)-delta(oblique))<1e-8,"la trajectoire aérienne ne s'écrase pas avec le sol");
  }
  assert.equal(oblique.ellipses.length,top.ellipses.length);
  for(let i=0;i<top.ellipses.length;i++){
    assert.ok(Math.abs(oblique.ellipses[i][2]-top.ellipses[i][2])<1e-8);
    assert.ok(Math.abs(oblique.ellipses[i][3]-top.ellipses[i][3]*groundScale("three-quarter"))<1e-8,
      "les impacts appartiennent toujours au plan du sol");
  }
});

test("la demande explicite d'effets réduits supprime la pluie animée",()=>{
  assert.deepEqual(rainFrame(groundScale("three-quarter"),hadleyWeather(80,true)),{lines:[],ellipses:[]});
});

test("le mix extérieur suit le front et le souffle local, reste sec en intérieur et ne modifie pas la sauvegarde",()=>{
  assert.equal(typeof sound.weatherMix,"function");
  const s=beginWorld(hadley),z=getZone(hadley,s.zone),before=encodeWorld(s);
  const calm=sound.weatherMix(s,z,hadleyWeather(0)),storm=sound.weatherMix(s,z,hadleyWeather(80));
  assert.ok(storm.rain>calm.rain+.1);assert.ok(storm.wind>calm.wind);
  assert.deepEqual(sound.weatherMix(s,{...z,exterior:false},hadleyWeather(80)),{wind:0,rain:0,wash:0,pan:0});
  assert.equal(encodeWorld(s),before);
  const v=s.vehicles.find(v=>v.kind==="dropship");
  Object.assign(v,{zone:s.zone,x:s.player.x+8,y:s.player.y,airborne:true});
  const right=sound.weatherMix(s,{...z,walls:[]},hadleyWeather(80));
  assert.ok(right.wash>0&&right.pan>0);
  v.x=s.player.x-8;assert.ok(sound.weatherMix(s,{...z,walls:[]},hadleyWeather(80)).pan<0);
  v.x=s.player.x+90;assert.equal(sound.weatherMix(s,z,hadleyWeather(80)).wash,0);
  v.x=s.player.x+8;v.airborne=false;assert.equal(sound.weatherMix(s,z,hadleyWeather(80)).wash,0);
  v.airborne=true;v.zone="operations";assert.equal(sound.weatherMix(s,z,hadleyWeather(80)).wash,0);
});
