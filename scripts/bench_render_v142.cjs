// From the repository root with its Git history, Playwright and Chromium:
// CHROMIUM_PATH=/usr/bin/chromium node scripts/bench_render_v142.cjs > bench142.json
// Both builds use the repository's images. All requests are fulfilled locally.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const {readFileSync,existsSync}=require("node:fs");
const assert=require("node:assert/strict");
// --profiles compares two modes of this checkout. Only the standard mode uses full DPR.
const profiles=process.argv.includes("--profiles");
const previous="f3064a8923d8fe35634004b19047671e7ce53219";
const cache=new Map();
const load=(file,old)=>{
  const baseline=old&&!profiles&&file.startsWith("prototype/");
  const key=(baseline?"base":"head")+file;
  if(!cache.has(key))cache.set(key,baseline?execFileSync("git",["show",previous+":"+file]):readFileSync(file));
  return cache.get(key);
};
const {createHash}=require("node:crypto");
const webpSource="assets/original/expedition/surfaces.webp";
const fixtures=[
  ["equipe","hadley","lv426",1002,447],
  ["apc","hadley","lv426",1031,453],
  ["loader","hadley","lv426",1059,451],
  ["littoral","fury161","fury-coast",54,97],
  ["bloc-a","hadley","block-a",29,12.67],
  ["horde","hadley-horde","lv426",1002,447,100]
];
if(profiles)fixtures.push(["extraction","hadley-horde","lv426",999,453,100]);
if(process.env.STRESS==="1")for(const size of [500,1500])fixtures.push(["horde","hadley-horde","lv426",1002,447,size]);
const quick=process.env.QUICK==="1",frames=quick?6:24,warm=quick?4:8;
const configs=quick?[{width:844,height:390,dpr:2,reduced:!profiles}]:[
  {width:390,height:844,dpr:2,reduced:false},
  {width:844,height:390,dpr:2,reduced:!profiles},
  {width:1440,height:900,dpr:1,reduced:false}
];
async function trial(browser,config,old){
  const {width,height,dpr}=config,errors=[],webp=[];
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    if(url.origin!=="http://localhost:8176"){errors.push(url.origin);return route.abort();}
    if(!file)return route.fulfill({contentType:"text/html",body:"<!doctype html><canvas></canvas>"});
    if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file)){
      errors.push("Unknown file "+file);return route.abort();
    }
    const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
    if(contentType==="image/webp")webp.push(file);
    try { await route.fulfill({contentType,body:load(file,old)}); }
    catch(e){errors.push(String(e));await route.abort();}
  });
  try{
    await page.goto("http://localhost:8176/");
    const result=await page.evaluate(async({width,height,dpr,reduced,fixtures,old,warm,frames,profiles})=>{
      localStorage.setItem("as-reduced-fx",reduced?"1":"0");
      localStorage.setItem("as-volume","0");

      const {beginWorld,interact}=await import("/prototype/world-engine.mjs");
      const {hadley}=await import("/prototype/world-hadley.mjs");
      const {hadleyHorde}=await import("/prototype/world-horde.mjs");
      const {otherWorlds}=await import("/prototype/world-sites.mjs");
      const {drawScene,loadWorldArt}=await import("/prototype/world-render.mjs");
      const {mobilize}=await import("/prototype/world-specialists.mjs");
      const {defenseAction}=await import("/prototype/world-defense.mjs");
      const canvas=document.querySelector("canvas");
      const light=profiles&&!old,density=light?1:dpr;
      canvas.width=width*density;canvas.height=height*density;
      const ctx=canvas.getContext("2d",{willReadFrequently:true,alpha:!profiles});
      ctx.scale(density,density);
      const art=loadWorldArt(hadley);
      drawScene(ctx,width,height,hadley,beginWorld(hadley),art,null,light);
      const images=new Set(),seen=new Set();
      function collect(a){
        if(!a||typeof a!=="object"||seen.has(a))return;
        seen.add(a);
        if(a instanceof Image)images.add(a);
        else if(!(a instanceof HTMLCanvasElement))Object.values(a).forEach(collect);
      }
      collect(art);
      await Promise.all([...images].map(im=>im.decode()));
      await document.fonts.ready;
      if(!old&&(!art.surfaces||art.surfaces.naturalWidth!==1254||art.surfaces.naturalHeight!==1254))
        throw Error("WebP atlas failed");
      let drawn=0,apcs=0,torsos=0;
      const torsosSet=new Set(Object.values(art.marine.torso));
      const countImages=ctx.drawImage.bind(ctx);
      ctx.drawImage=function(image,...args){
        if(image===art.creatures.prowl_a||image===art.creatures.prowl_b||image===art.creatures.crawl_a||image===art.creatures.crawl_b)drawn++;
        if(image===art.vehicles.apc)apcs++;
        if(torsosSet.has(image))torsos++;
        return countImages(image,...args);
      };
      const cases=fixtures.map(([id,site,zone,x,y,size=0])=>{
        const world=[hadley,hadleyHorde,...otherWorlds].find(w=>w.id===site);
        const s=beginWorld(world);
        if(id==="horde"||id==="extraction"){
          defenseAction(world,s,"barricade");defenseAction(world,s,"generator");
          if(s.defense.items.length!==2)throw Error("Missing defenses");
        }
        if(site!=="fury161"){
          for(let n=0;n<3;n++)interact(world,s);
          mobilize(world,s);
          if(s.squad.members.filter(m=>m.recruited).length!==6)throw Error("Incomplete setup "+id);
        }
        s.zone=zone;
        s.seat=s.vehicles.findIndex(v=>v.kind===id);
        const v=s.vehicles[s.seat];
        if(id==="apc"){
          if(profiles)s.convoy.mode="auto";
          s.medevac.carrier="apc";s.stretcher.stability=78;
          Object.assign(s.convoy.escort,{state:"close",x:x-7,y:y-6,heading:.26});
          s.squad.members.forEach(m=>{m.aboard=true;});
        }
        if(id==="loader")Object.assign(s.works,{phase:"carry",method:"loader",index:1});
        const contacts=s.horde?.enemies??[];
        contacts.length=0;
        for(let i=0;i<size;i++){
          const kind=i%55===0?"elite":i%4===0?"hugger":"warrior";
          contacts.push({kind,id:i+1,hp:30,zone:s.zone,moving:true,elite:kind==="elite"});
        }
        function move(frame){
          const t=frame/60,px=x+1.5*Math.sin(t*2);
          s.time=79+t;s.tick=4740+frame;
          if(id==="extraction"){
            s.time=s.horde.elapsed=920+t;s.tick=55200+frame;s.horde.hold=20+t;
          }
          Object.assign(s.player,{x:px,y,moving:true,heading:t,stride:frame*1.6%40});
          if(v)Object.assign(v,{x:px,y,heading:.24*t,speed:3*Math.cos(t*2),stride:frame*.19});
          if(id==="apc")s.convoy.escort.x=px-7;
          if(s.squad&&id!=="apc")s.squad.members.forEach((m,i)=>{
            Object.assign(m,{zone,x:px-5+2*i,y:y+2,heading:i*.79+t,moving:true,stride:(6*i+1.6*frame)%40});
          });
          for(let i=0;i<size;i++){
            const angle=i*2.39996+.41*t,r=4+i%8;
            const e=contacts[i];
            e.x=px+r*Math.cos(angle);e.y=y+r*Math.sin(angle);e.heading=angle+Math.PI;
          }
        }
        return {id,s,world,size,move};
      });
      const timings=[];
      for(const {id,s,world,size,move} of cases){
        const times=[];
        let minTorsos=99;
        for(let frame=0;frame<warm+frames;frame++){
          move(frame);
          drawn=0;apcs=0;torsos=0;
          const start=performance.now();
          drawScene(ctx,width,height,world,s,art,null,light);
          ctx.getImageData(0,0,1,1);
          if(frame>=warm)times.push(performance.now()-start);
          if(size&&drawn!==size)throw Error("Expected "+size+" contacts, drew "+drawn);
          if(id==="apc"&&!apcs)throw Error("Missing APC");
          if(id==="loader"&&!torsos)throw Error("Missing pilot");
          minTorsos=Math.min(minTorsos,torsos);
        }
        timings.push({times,minTorsos});
      }
      // Isolated, untimed three-lap replay from cold texture state. Observe the
      // private WeakMap for this atlas and the actual canvas ground texture only.
      const probeArt=loadWorldArt(hadley),probes=[],tiles=[];
      const original=WeakMap.prototype.set;
      let atlas=null,ground=null;
      WeakMap.prototype.set=function(k,v){
        if((!old||profiles)&&k===probeArt.surfaces&&v instanceof Map)atlas=v;
        if(k===ctx&&v?.art===probeArt&&v.tile)ground=v.tile;
        return original.call(this,k,v);
      };
      try{
        drawScene(ctx,width,height,hadley,beginWorld(hadley),probeArt,null,light);
        collect(probeArt);
        await Promise.all([...images].map(im=>im.decode()));
        for(let lap=0;lap<3;lap++){
          let maxGround=0;
          for(const {id,s,world,move} of cases)if(id!=="horde"&&id!=="extraction")for(const frame of [0,9,24,64]){
            move(frame);
            drawScene(ctx,width,height,world,s,probeArt,null,light);
            maxGround=Math.max(maxGround,ground?ground.width*ground.height:0);
          }
          const tiles=atlas?[...atlas.values()].filter(a=>a instanceof OffscreenCanvas||a instanceof HTMLCanvasElement):[];
          probes.push({legacy:probeArt.patterns.size,atlasEntries:atlas?.size??0,tiles:tiles.length,
            tilePixels:tiles.reduce((v,t)=>v+t.width*t.height,0),maxGroundPixels:maxGround});
        }
      }finally{WeakMap.prototype.set=original;}
      return {timings,probes,keys:atlas?[...atlas.keys()]:[]};
    },{...config,fixtures,old,warm,frames,profiles});
    assert.deepEqual(errors,[]);
    if(!old||profiles){
      assert.ok(webp.includes(webpSource));
      assert.equal(result.probes[2].tiles,4);
      assert.ok(result.probes[2].atlasEntries<=24);
      assert.ok(result.probes[2].maxGroundPixels<=2600000);
    }
    assert.deepEqual(result.probes[0],result.probes[1]);
    assert.deepEqual(result.probes[1],result.probes[2]);
    return result;
  }finally{await page.close();}
}
function summary(times){
  times.sort((a,b)=>a-b);
  const percentile=p=>+times[Math.ceil(times.length*p)-1].toFixed(2);
  return {frames:times.length,p50Ms:percentile(.5),p95Ms:percentile(.95)};
}
(async()=>{
  const executablePath=process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined);
  const browser=await chromium.launch({executablePath}),rows=[];
  try{

    const cacheChecks=[];
    for(const config of configs){
      const samples=[true,false,false,true];
      const base=fixtures.map(()=>[]),current=fixtures.map(()=>[]);
      const cacheRows={...config};
      const minTorsos=fixtures.map(()=>100);
      for(const old of samples){
        const {timings,probes,keys}=await trial(browser,config,old);
        timings.forEach(({times,minTorsos:min},i)=>{
          (old?base:current)[i].push(...times);
          minTorsos[i]=Math.min(minTorsos[i],min);
        });
        cacheRows[old?"base":"current"]={...probes[2],keys};
        console.error(config.width,profiles?(old?"standard":"allégé"):(old?"base":"v142"),timings.map(t=>summary(t.times).p50Ms));
      }
      cacheChecks.push(cacheRows);
      fixtures.forEach(([scene,site,zone,x,y,contacts=0],i)=>rows.push({...config,scene,site,zone,x,y,contacts,minTorsos:minTorsos[i],base:summary(base[i]),current:summary(current[i])}));
    }
    const hashes=Object.fromEntries([...cache].filter(([k])=>k.startsWith("headprototype/")||k==="head"+webpSource)
      .map(([k,b])=>[k.slice(4),createHash("sha256").update(b).digest("hex")]));
    console.log(JSON.stringify({version:profiles?"1.43":"1.42",previous:profiles?null:previous,
      comparison:profiles?"base = standard, current = terrain allégé à densité 1. Effets actifs des deux côtés. Extraction à 920 s avec 100 contacts.":undefined,browser:browser.version(),frames,warm,hashes,
      method:"Chromium sans écran, Canvas 2D logiciel et relecture d’un pixel par image. Ordre ABBA, "+warm+" images de chauffe puis "+frames+" mesures par passage. Groupe à pied, APC et escorte avec caisson médical, Power Loader en charge, côte, bloc A et horde sur la piste à 79 s, tous les visuels préchargés. Les contacts de la horde sont comptés au dessin.",
      limits:"Temps de dessin seul sur machine partagée. Caméra et contacts animés par des trajectoires imposées, sans simulation, interface, mixage, mesure de mémoire, cadence d’affichage ou garantie sur appareil mobile. Au-delà de 110 contacts les charges sont synthétiques.",
      cacheMethod:"Après les mesures, trois tours des cinq scènes sans horde à quatre instants par scène sur une nouvelle instance graphique. Le nombre d’entrées de cache et les surfaces de tuiles doivent rester stables après le premier tour. Cette vérification couvre les scènes et formats testés et non la mémoire générale du navigateur.",cacheChecks,rows},null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
