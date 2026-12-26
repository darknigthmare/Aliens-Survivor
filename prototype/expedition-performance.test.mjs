import {test} from "node:test";
import assert from "node:assert/strict";
import {adaptiveField,activity,fieldProfiles,frameHistory,frameReport,fieldDensity} from "./expedition-performance.mjs";

test("adaptation après deux fenêtres lentes, retour stable et délai doublé si la qualité rechute",()=>{
  const control=adaptiveField();
  let t=0,light=control.sample(0,false);
  const burst=(ms,count)=>{for(let i=0;i<count;i++)light=control.sample(t+=ms,light);};
  burst(50,40);assert.equal(light,false);
  burst(20,100);burst(50,40);assert.equal(light,false);
  control.suspend();t+=65000;control.sample(t,false);burst(50,40);
  assert.equal(light,true);assert.equal(control.changes(),1);
  burst(16,749);assert.equal(light,true);
  burst(16,1);assert.equal(light,false);
  burst(40,100);assert.equal(light,true);
  burst(16,1499);assert.equal(light,true);
  burst(16,1);assert.equal(light,false);assert.equal(control.changes(),4);
  control.reset();assert.equal(control.changes(),0);
});

test("les blocages récurrents comptent même à cadence moyenne élevée, une pause isolée ne compte pas",()=>{
  const control=adaptiveField();
  let t=0,light=false;
  for(const time of [0,5,70000,NaN])assert.equal(control.sample(time,light),false);
  control.sample(t,false);
  for(let n=0;n<200;n++)light=control.sample(t+=n%5===0?65:10,light);
  assert.equal(light,true);
  for(let n=0;n<1500;n++)light=control.sample(t+=20,light);
  assert.equal(light,true);
});

test("the light field canvas caps density at one and leaves low density screens alone",()=>{
  for(const [dpr,normal,light] of [[3,2,1],[1.5,1.5,1],[1,1,1],[.8,.8,.8],[0,1,1],[NaN,1,1]]){
    assert.equal(fieldDensity(dpr,false),normal);assert.equal(fieldDensity(dpr,true),light);
  }
});
test("only the most recent 30 active seconds contribute to the mean and slow intervals",()=>{
  const h=frameHistory();
  h.sample(0,390,844);h.sample(100,390,844);
  for(let n=1;n<=1500;n++)h.sample(100+20*n,390,844);
  const a=h.read();
  assert.deepEqual(a,{width:390,height:844,frames:1500,ms:30000,fps:50,p95:20,slow:0});
  assert.match(frameReport(a),/50,0 images/);assert.match(frameReport(a),/30,0 s/);
  assert.deepEqual(h.read(),a);
});
test("the 95th percentile uses nearest rank and the slow threshold is strictly over 50 ms",()=>{
  const h=frameHistory();
  for(let n=0;n<20;n++)h.sample(50*n,800,400);
  h.sample(1100,800,400);
  assert.equal(h.read().p95,50);assert.equal(h.read().slow,1);
  h.sample(1165,800,400);
  assert.equal(h.read().p95,65);assert.equal(h.read().slow,2);
});
test("pauses and background intervals are excluded, then rotation and reset clear the sample",()=>{
  const h=frameHistory();
  h.sample(0,780,1688);h.sample(16,780,1688);
  h.suspend();h.sample(70000,780,1688);h.sample(70016,780,1688);
  assert.equal(h.read().ms,32);assert.equal(h.read().frames,2);
  h.sample(70033,1688,780);assert.equal(h.read(),null);
  h.sample(70050,1688,780);assert.equal(h.read().frames,1);
  h.reset();assert.equal(h.read(),null);
  assert.match(frameReport(h.read()),/quelques secondes/);
});
test("a wrapped buffer and isolated stalls still return finite presentation rates",()=>{
  const h=frameHistory();
  for(let i=0;i<20000;i++)h.sample(i*10,480,640);
  assert.equal(h.read().frames,3000);assert.equal(h.read().fps,100);
  h.sample(280000,480,640);h.sample(280020,480,640);
  assert.equal(h.read().frames,1);assert.equal(h.read().ms,20);
});

const field=(seat=-1,mode="idle")=>({zone:"lv426",seat,convoy:{mode},
  vehicles:[{kind:"loader"},{kind:"apc"},{kind:"dropship"}]});

test("les six activités séparent l’APC manuel du convoi et donnent priorité à l’extraction",()=>{
  const states=[field(),field(0),field(1),field(1,"auto"),field(2),{...field(1,"auto"),horde:{hold:.1}}];
  const keys=["walk","loader","apc","convoy","dropship","extract"];
  assert.deepEqual(states.map(activity),keys);
  assert.equal(activity(field(1,"stopping")),"convoy");
  assert.equal(activity({...field(1),relief:{phase:"transit"}}),"convoy");
  assert.equal(activity({...field(1,"paused"),horde:{hold:0}}),"apc");
  assert.equal(activity({...field(),relief:{phase:"transit"}}),"walk");
  const profiles=fieldProfiles();
  for(const [i,s] of states.entries()){
    for(let n=0;n<=50;n++)profiles.sample(i*5000+n*(20+i),s,390,844,2,false);
  }
  const rows=profiles.compare();
  assert.deepEqual(rows.map(r=>r.key),keys);
  for(const [i,{samples:[normal,light]}] of rows.entries()){
    assert.equal(normal.frames,50);
    assert.equal(normal.ms,50*(20+i));
    assert.equal(normal.p95,20+i);
    assert.equal(light,null);
  }
});

test("chaque colonne requiert une seconde active et au moins deux intervalles",()=>{
  const profiles=fieldProfiles(),s=field();
  const sample=(t,light=false)=>profiles.sample(t,s,390,844,2,light);
  sample(0);sample(500);sample(999);
  assert.deepEqual(profiles.compare(),[]);
  sample(1000);
  const [first]=profiles.compare();
  assert.equal(first.samples[0].ms,1000);
  assert.equal(first.samples[1],null);
  sample(7000,true);sample(8000,true);
  assert.deepEqual(profiles.compare(),[first]);
  sample(8050,true);
  const rows=profiles.compare();
  assert.equal(rows.length,1);
  assert.deepEqual(rows[0].samples[0],first.samples[0]);
  assert.equal(rows[0].samples[1].ms,1050);
  assert.equal(rows[0].samples[1].frames,2);
});

test("la reprise exclut l’arrière-plan, les changements d’activité et l’autre résolution",()=>{
  const profiles=fieldProfiles(),foot=field(),apc=field(1);
  function burst(now,s,light){
    for(let n=0;n<=20;n++)profiles.sample(now+n*25,s,390,844,2,light);
  }
  burst(0,foot,false);profiles.suspend();profiles.suspend();
  burst(80000,foot,false);burst(90000,apc,false);
  burst(100000,foot,false);burst(110000,foot,true);
  burst(120000,foot,false);burst(130000,foot,true);
  const rows=profiles.compare();
  assert.deepEqual(rows.map(r=>r.key),["walk"]);
  const [standard,light]=rows[0].samples;
  assert.deepEqual(standard,{width:390,height:844,frames:80,ms:2000,fps:40,p95:25,slow:0});
  assert.deepEqual(light,{...standard,frames:40,ms:1000});
  profiles.reset();assert.deepEqual(profiles.compare(),[]);
  burst(140000,foot,true);assert.deepEqual(profiles.compare(),[]);
});

test("secteur, rotation ou densité changés effacent les deux profils avant le prochain intervalle",()=>{
  for(const [zone,w,h,dpr] of [["block-a",390,844,2],["lv426",844,390,2],["lv426",390,844,3]]){
    const profiles=fieldProfiles(),s=field();
    for(const light of [false,true])for(const t of [0,500,1000])
      profiles.sample((light?2000:0)+t,s,390,844,2,light);
    assert.ok(profiles.compare()[0].samples.every(Boolean));
    s.zone=zone;
    profiles.sample(10000,s,w,h,dpr,true);
    assert.deepEqual(profiles.compare(),[]);
    for(const t of [10500,11000])profiles.sample(t,s,w,h,dpr,true);
    const [normal,light]=profiles.compare()[0].samples;
    assert.equal(normal,null);
    assert.deepEqual([light.width,light.height,light.ms],[w,h,1000]);
  }
});
