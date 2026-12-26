// DURATION=30 node scripts/bench_mobile_v144.cjs > mobile.json
// Profils tactiles Playwright. Aucun accès aux capteurs ni au réseau public.
// Chaque passage pilote drawScene sur les mêmes trajectoires et compte les
// intervalles de présentation. Le moteur, le HUD et les commandes sont testés à part.
const {chromium,webkit,devices}=require("playwright");
const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const seconds=Number(process.env.DURATION||30);
assert.ok(seconds>=4&&seconds<=600);
const origin="http://127.0.0.1:8123";
async function run(kind,device){
  const browser=await kind.launch({executablePath:kind===chromium?(process.env.CHROMIUM_PATH||"/usr/bin/chromium"):webkit.executablePath()});
  try{
    const page=await browser.newPage(devices[device]),errors=[];
    page.on("pageerror",err=>errors.push(String(err)));
    await page.route("**/*",route=>{
      const url=new URL(route.request().url()),file=url.pathname.slice(1);
      if(url.origin===origin){
        if(!file)return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;overflow:hidden"><canvas></canvas>'});
        if(/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file)){
          const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
          return route.fulfill({contentType,body:readFileSync(file)});
        }
      }
      errors.push(url.href);return route.abort();
    });
    await page.goto(origin);
    const screen=await page.evaluate(async()=>{
      localStorage.setItem("as-volume","0");localStorage.setItem("as-reduced-fx","0");
      const {beginWorld,interact}=await import("/prototype/world-engine.mjs");
      const {hadley}=await import("/prototype/world-hadley.mjs");
      const {hadleyHorde}=await import("/prototype/world-horde.mjs");
      const {drawScene,loadWorldArt}=await import("/prototype/world-render.mjs");
      const {mobilize}=await import("/prototype/world-specialists.mjs");
      const {adaptiveField,fieldDensity,activity}=await import("/prototype/expedition-performance.mjs");
      const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d",{alpha:false});
      const w=innerWidth,h=innerHeight,dpr=devicePixelRatio,art=loadWorldArt(hadley);
      canvas.style.width=w+"px";canvas.style.height=h+"px";
      const collected=new Set(),images=[];
      function collect(v){
        if(!v||typeof v!=="object"||collected.has(v))return;
        collected.add(v);
        if(v instanceof Image)images.push(v);
        else if(!(v instanceof HTMLCanvasElement))Object.values(v).forEach(collect);
      }
      drawScene(ctx,w,h,hadley,beginWorld(hadley),art,null);collect(art);
      await Promise.all(images.map(i=>i.decode()));
      if(!art.surfaces?.naturalWidth)throw Error("Atlas absent");
      window.measure=async({scene,profile,seconds})=>{
        const convoy=scene==="convoy",world=convoy?hadley:hadleyHorde,s=beginWorld(world);
        for(let i=0;i<3;i++)interact(world,s);
        mobilize(world,s);
        if(s.squad.members.filter(m=>m.recruited).length!==6)throw Error("Équipe absente");
        if(convoy){
          s.seat=s.vehicles.findIndex(v=>v.kind==="apc");s.convoy.mode="auto";
          s.squad.members.forEach(m=>{m.aboard=true;});
          Object.assign(s.convoy.escort,{state:"close",heading:0});
          s.medevac.carrier="apc";s.stretcher.stability=78;
        }else{
          s.horde.enemies=Array.from({length:100},(_,i)=>({id:i+1,kind:i%4?"warrior":"hugger",zone:s.zone,hp:30,moving:true}));
          s.horde.hold=15;
        }
        if(activity(s)!==scene)throw Error("Phase incorrecte");
        const auto=adaptiveField(),times=[],lightTimes=[];
        let light=profile==="light",first,last;
        function draw(t){
          const density=fieldDensity(dpr,light);
          if(canvas.width!==w*density||canvas.height!==h*density){
            canvas.width=w*density;canvas.height=h*density;
          }
          ctx.setTransform(density,0,0,density,0,0);
          const x=convoy?1031+12*Math.sin(.63*t):999+1.6*Math.sin(t),y=453;
          s.time=79+t;s.tick=Math.floor(s.time*60);
          Object.assign(s.player,{x,y,heading:t,moving:true,stride:t*80%40});
          if(convoy){
            Object.assign(s.vehicles[s.seat],{x,y,heading:0,speed:7.56*Math.cos(.63*t)});
            Object.assign(s.convoy.escort,{x:x-7,y:y-6});
          }else{
            s.time=s.horde.elapsed=900+(t%30);s.horde.hold=Math.max(.001,t%30);
            s.squad.members.forEach((m,i)=>Object.assign(m,{zone:s.zone,x:x+2*i-5,y:y+2,heading:i+t,moving:true,stride:(6*i+80*t)%40}));
            s.horde.enemies.forEach((e,i)=>{
              const a=i*2.39996+.41*t,r=4+i%8;
              Object.assign(e,{x:x+r*Math.cos(a),y:y+r*Math.sin(a),heading:a+Math.PI});
            });
          }
          drawScene(ctx,w,h,world,s,art,null,light);
        }
        for(let n=0;n<10;n++)draw(n/60);
        await new Promise((resolve,reject)=>{
          function frame(now){
            try{
              first??=now;
              if(last!==undefined){times.push(now-last);if(light)lightTimes.push(now-last);}
              last=now;
              if(profile==="auto")light=auto.sample(now,light);
              draw((now-first)/1000);
              if(now-first<seconds*1000)requestAnimationFrame(frame);else resolve();
            }catch(err){reject(err);}
          }
          requestAnimationFrame(frame);
        });
        function stats(a){
          const sorted=[...a].sort((a,b)=>a-b);
          return {frames:a.length,fps:+(a.length*1000/a.reduce((x,y)=>x+y,0)).toFixed(1),p95Ms:+sorted[Math.ceil(a.length*.95)-1].toFixed(1)};
        }
        function edge(values){
          const result=[];let total=0;
          for(const dt of values){total+=dt;result.push(dt);if(total>=Math.min(seconds/3,10)*1000)break;}
          return stats(result);
        }
        return {scene,profile,...stats(times),start:edge(times),end:edge([...times].reverse()),
          seconds:+((last-first)/1000).toFixed(1),changes:auto.changes(),lightSeconds:+(lightTimes.reduce((a,b)=>a+b,0)/1000).toFixed(1)};
      };
      return {w,h,dpr,images:images.length};
    });
    console.error(kind.name(),screen);
    const rows=[];
    for(const scene of ["convoy","extract"])for(const profile of ["standard","light","auto"]){
      const row=await page.evaluate(args=>window.measure(args),{scene,profile,seconds});
      assert.ok(row.frames>2&&row.seconds>=seconds,JSON.stringify(row));
      console.error(device,scene,profile,row.fps,row.p95Ms,row.changes);
      rows.push(row);
    }
    assert.deepEqual(errors,[]);
    return {engine:kind.name(),version:browser.version(),device,screen,rows};
  }finally{await browser.close();}
}
(async()=>{
  const results=[];
  for(const [kind,device] of [[chromium,"Pixel 7"],[webkit,"iPhone 13"]]){
    if(process.env.ENGINE&&process.env.ENGINE!==kind.name())continue;
    results.push(await run(kind,device));
  }
  assert.ok(results.length);
  console.log(JSON.stringify({seconds,physicalDevices:0,temperature:null,results},null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
