// From the repository root with its Git history, Playwright and Chromium:
// CHROMIUM_PATH=/usr/bin/chromium node scripts/bench_render_v141.cjs
// Both builds use the repository's images. All requests are fulfilled locally.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const {readFileSync,existsSync}=require("node:fs");
const assert=require("node:assert/strict");
const previous="dee131a121a640185c9de2da4adaecd2eeb91600";
const cache=new Map();
const load=(file,old)=>{
  const baseline=old&&file.startsWith("prototype/");
  const key=(baseline?"base":"head")+file;
  if(!cache.has(key))cache.set(key,baseline?execFileSync("git",["show",previous+":"+file]):readFileSync(file));
  return cache.get(key);
};
const fixtures=[100,500,1500];
const configs=[
  {width:390,height:844,dpr:2,reduced:false},
  {width:844,height:390,dpr:2,reduced:true},
  {width:1440,height:900,dpr:1,reduced:false}
];
async function trial(browser,config,old){
  const {width,height,dpr}=config,errors=[];
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    if(url.origin!=="http://localhost:8176")return route.abort();
    if(!file)return route.fulfill({contentType:"text/html",body:"<!doctype html><canvas></canvas>"});
    if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file)){
      errors.push("Unknown file "+file);return route.abort();
    }
    const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
    try { await route.fulfill({contentType,body:load(file,old)}); }
    catch(e){errors.push(String(e));await route.abort();}
  });
  try{
    await page.goto("http://localhost:8176/");
    const result=await page.evaluate(async({width,height,dpr,reduced,fixtures,old})=>{
      localStorage.setItem("as-reduced-fx",reduced?"1":"0");
      localStorage.setItem("as-volume","0");
      const {beginWorld,interact}=await import("/prototype/world-engine.mjs");
      const {hadleyHorde:world}=await import("/prototype/world-horde.mjs");
      const {drawScene,loadWorldArt}=await import("/prototype/world-render.mjs");
      const {mobilize}=await import("/prototype/world-specialists.mjs");
      const {defenseAction}=await import("/prototype/world-defense.mjs");
      const s=beginWorld(world);
      defenseAction(world,s,"barricade");defenseAction(world,s,"generator");
      for(let i=0;i<3;i++)interact(world,s);
      mobilize(world,s);
      if(s.squad.members.filter(m=>m.recruited).length!==6||s.defense.items.length!==2)throw Error("Incomplete setup");
      const canvas=document.querySelector("canvas");
      canvas.width=width*dpr;canvas.height=height*dpr;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      ctx.scale(dpr,dpr);
      const art=loadWorldArt(world);
      drawScene(ctx,width,height,world,s,art,null);
      const images=new Set();
      function collect(a){
        if(a instanceof Image)images.add(a);
        else if(a&&typeof a==="object"&&!(a instanceof HTMLCanvasElement))
          Object.values(a).forEach(collect);
      }
      collect(art);
      await Promise.all([...images].map(im=>im.decode()));
      if(!old){
        const {windows}=await import("/prototype/world-crowd-art.mjs");
        const probe=new OffscreenCanvas(512,512).getContext("2d",{willReadFrequently:true});
        for(const [pose,[x,y,w,h]] of Object.entries(windows)){
          const im=art.creatures[pose];
          if(im.naturalWidth!==512||im.naturalHeight!==512)throw Error("Dimensions "+pose);
          probe.clearRect(0,0,512,512);
          probe.drawImage(im,0,0);
          probe.clearRect(x+4,y+4,w-8,h-8);
          const pixels=probe.getImageData(0,0,512,512).data;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i])throw Error("Marge opaque "+pose);
        }
      }
      const timings=[],x=s.player.x,y=s.player.y;
      const contacts=s.horde.enemies;
      const countImages=ctx.drawImage.bind(ctx);
      let drawn=0;
      ctx.drawImage=function(image,...args){
        if(image===art.creatures.prowl_a||image===art.creatures.prowl_b||image===art.creatures.crawl_a||image===art.creatures.crawl_b)drawn++;
        return countImages(image,...args);
      };
      for(const size of fixtures){
        const times=[];
        contacts.length=0;
        for(let i=0;i<size;i++){
          const kind=i%55===0?"elite":i%4===0?"hugger":"warrior";
          contacts.push({kind,id:i+1,hp:30,zone:s.zone,moving:true,elite:kind==="elite"});
        }
        for(let frame=0;frame<32;frame++){
          const t=frame/60;
          s.time=79+t;s.tick=4740+frame;
          s.player.x=x+1.5*Math.sin(t*2);s.player.y=y;
          s.player.moving=true;s.player.heading=t;s.player.stride=frame*1.6%40;
          for(let i=0;i<contacts.length;i++){
            const angle=i*2.39996+.41*t,r=4+i%8;
            const e=contacts[i];
            e.x=s.player.x+r*Math.cos(angle);e.y=y+r*Math.sin(angle);e.heading=angle+Math.PI;
          }
          drawn=0;
          const start=performance.now();
          drawScene(ctx,width,height,world,s,art,null);
          ctx.getImageData(0,0,1,1);
          if(frame>=8)times.push(performance.now()-start);
          if(drawn!==size)throw Error("Expected "+size+" contacts, drew "+drawn);
        }
        timings.push(times);
      }
      return timings;
    },{...config,fixtures,old});
    assert.deepEqual(errors,[]);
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
    for(const config of configs){
      const base=fixtures.map(()=>[]),current=fixtures.map(()=>[]);
      for(const old of [true,false,false,true]){
        const times=await trial(browser,config,old);
        times.forEach((group,i)=>(old?base:current)[i].push(...group));
      }
      fixtures.forEach((contacts,i)=>rows.push({...config,contacts,base:summary(base[i]),current:summary(current[i])}));
    }
    console.log(JSON.stringify({version:"1.41",previous,browser:browser.version(),
      method:"Chromium sans écran, Canvas 2D logiciel et relecture d’un pixel par image. Ordre ABBA, 8 images de chauffe puis 24 mesures par passage et par charge. Six équipiers, deux défenses et 100, 500 ou 1 500 contacts mobiles visibles à chaque image sur la piste à 79 s, tous les visuels préchargés. Chaque dessin de contact est compté.",
      limits:"Temps de dessin seul sur machine partagée. Caméra et contacts animés par des trajectoires imposées, charges de laboratoire au-delà du plafond de jeu, sans simulation, interface, mixage, mesure de mémoire, cadence d’affichage ou garantie sur appareil mobile.",rows},null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
