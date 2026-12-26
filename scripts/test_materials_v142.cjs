// node scripts/test_materials_v142.cjs <folder> [base-commit] [--motion]
// Render deterministic world snapshots in Chromium. No writes to player profiles.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2],base=process.argv.slice(3).find(a=>!a.startsWith("--"));
const scenes=process.argv.includes("--fidelity")?[
  ["hypersommeil","nostromo","nostromo-a",12,28.5],
  ["carre","nostromo","nostromo-a",33,27],
  ["narcissus","nostromo","nostromo-shuttle",17,10],
  ["machines","nostromo","nostromo-c",35,10],
  ["escouade","hadley","lv426",1034,469,"squad"],
  ["warrior-pied","hadley","lv426",1047,450,"warrior-foot"],
  ["warrior-apc","hadley","lv426",1047,450,"warrior-apc"],
  ["warrior-vol","hadley","lv426",1047,450,"warrior-dropship"],
]:process.argv.includes("--motion")?[
  ["logements","hadley","block-a",16,12],
  ["famille","hadley","block-d",86,45],
  ["refectoire","hadley","block-d",24,11],
  ["chirurgie","hadley","operations",20,13],
  ["medlab","hadley","operations",15,34],
  ["morgue","hadley","operations",55,33],
  ["fonderie","fury161","fury-foundry",38,27],
  ["piston","fury161","fury-foundry",64,18],
  ["galerie","fury161","fury-foundry",28,9],
  ["couloir","hadley","block-a",14,13,"squad",1.9],
  ["marche","hadley","lv426",1034,469,"squad",2.5],
  ["chenal","hadley","lv426",1128,477,"apc",3],
  ["appuis","hadley","lv426",1047,440,"loader",1.65],
  ["secours","hadley","lv426",1029,459,"aid",4],
  ["portage","hadley","lv426",1029,459,"aid",4],
  ["sas","hadley","block-a",30,65,"lock"],
  ["ruche","hadley","hive",23,43],
]:[
  ["quai","hadley","lv426",1002,447],["piste","hadley","lv426",1047,450],
  ["partie-commune","hadley","block-a",29,12.67],["service","hadley","service",11,316],
  ["operations","hadley","operations",20,15],["barrage","hadley","lv426",990,558],
  ["littoral","fury161","fury-coast",54,97],["fonderie","fury161","fury-foundry",38,27],
  ["plateforme","planet4","p4-valley",90,136],["transit","sevastopol","sev-transit",26,23],
  ["cryogenie","nostromo","nostromo-a",10,25],["ruche","hadley","hive",23,43],
  ["atelier","hadley","lv426",1045,451,"loader"],["vol","hadley","lv426",992,441,"dropship"],
  ["equipe","hadley","block-a",14,13,"squad"],["colonne","hadley","lv426",1031,453,"apc"],
  ["route","hadley","lv426",1100,477],["seuil","hadley","block-a",30,65,"lock"],
];
(async()=>{
  fs.mkdirSync(target,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  const errors=[],sources=new Map(),reports=[];
  try{
    const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
    page.on("pageerror",e=>errors.push(e.message));
    // Include lazily loaded sprites (creatures, hardware, transitions).
    await page.addInitScript(()=>{
      window.loadedImages=new Set();
      window.Image=class extends window.Image{
        constructor(...args){super(...args);window.loadedImages.add(this)}
      };
    });
    await page.route("**/*",async route=>{
      const u=new URL(route.request().url()),file=u.pathname.slice(1);
      if(u.origin!=="http://localhost:8176")return route.abort();
      if(!file)return route.fulfill({contentType:"text/html",body:"<!doctype html><body style='margin:0'><canvas width='960' height='540'></canvas>"});
      if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file)){
        errors.push("Unknown file "+file);return route.abort();
      }
      const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
      try{
        if(!sources.has(file))sources.set(file,base&&file.startsWith('prototype/')?execFileSync("git",["show",base+":"+file]):fs.readFileSync(file));
        return route.fulfill({contentType,body:sources.get(file)});
      }catch(e){errors.push(String(e));return route.abort()}
    });
    await page.goto("http://localhost:8176/");
    for(const scene of scenes){
      const result=await page.evaluate(async([id,worldId,zone,x,y,special,zoom=1])=>{
        const images=window.loadedImages;
        images.clear();
        localStorage.setItem("as-volume","0");
        const {beginWorld,interact,blocked,getZone}=await import("/prototype/world-engine.mjs");
        const {hadley}=await import("/prototype/world-hadley.mjs");
        const {otherWorlds}=await import("/prototype/world-sites.mjs");
        const {drawScene,loadWorldArt}=await import("/prototype/world-render.mjs");
        const world=[hadley,...otherWorlds].find(w=>w.id===worldId);
        const s=beginWorld(world);
        const area=getZone(world,zone);
        if(blocked(area,x,y))throw Error("Invalid camera "+id);
        if(special==="squad"){
          const {mobilize}=await import("/prototype/world-specialists.mjs");
          for(let i=0;i<3;i++)interact(world,s);
          mobilize(world,s);
          s.squad.members.forEach((m,i)=>Object.assign(m,{zone,x:x-5+2*i,y:y+2,heading:i*.79,moving:true,stride:6*i}));
          if(s.squad.members.length!==6||s.squad.members.some(m=>blocked(area,m.x,m.y)))throw Error("Invalid squad");
        }else if(special==="lock"){
          Object.assign(s.colony,{phase:"alert",isolated:true,locks:[true,false,false]});
        }else if(special?.startsWith("warrior-")){
          const vehicle=special.slice(8);
          if(vehicle!=="foot"){
            s.seat=s.vehicles.findIndex(v=>v.kind===vehicle);
            Object.assign(s.vehicles[s.seat],{x,y,heading:0,airborne:vehicle==="dropship"});
          }
          s.enemies=[{id:1,kind:"warrior",x:x+2.7,y:y+2,zone,hp:100,moving:true,
            motion:{phase:"prowl",stride:12,remaining:0,heading:Math.PI,facing:"west"}}];
        }else if(special&&special!=="aid"){
          s.seat=s.vehicles.findIndex(v=>v.kind===special);
          Object.assign(s.vehicles[s.seat],{x,y,heading:0,airborne:special==="dropship"});
          if(special==="loader")Object.assign(s.works,{phase:"carry",method:"loader",index:1});
          if(special==="apc"){
            Object.assign(s.convoy.escort,{state:"close",x:x-7,y:y-6,heading:.26});
            s.medevac.carrier="apc";s.stretcher.stability=78;
          }
        }
        s.zone=zone;Object.assign(s.player,{x,y});
        s.time=37;s.tick=2220;
        if(special==="aid"){
          const {stepWorld}=await import("/prototype/world-engine.mjs");
          interact(world,s);
          for(let i=0;i<(id==="secours"?172:255);i++)stepWorld(world,s,{},1/60);
          if(s.stretcher.phase!==(id==="secours"?"stabilize":"carry"))throw Error("Invalid rescue "+id);
        }
        const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
        ctx.setTransform(zoom,0,0,zoom,0,0);
        const art=loadWorldArt(world);
        const paint=()=>drawScene(ctx,canvas.width/zoom,canvas.height/zoom,world,s,art,null);
        await document.fonts.ready;
        for(let tries=0;tries<4;tries++){
          paint();
          const batch=[...images].filter(im=>im.src&&!im.naturalWidth);
          if(!batch.length)break;
          await Promise.all(batch.map(im=>im.decode()));
        }
        if(["marche","chenal","appuis"].includes(id)){
          const speed=id==="marche"?4.5:id==="chenal"?14:3.2;
          const actor=s.vehicles[s.seat]??s.player;
          for(let step=-24;step<=0;step++){
            s.time=79+step/12;s.tick=Math.round(s.time*60);
            const dx=step/12*speed;
            Object.assign(actor,{x:x+dx,y,speed,moving:true,stride:((step+24)*speed*22/12)%40});
            if(id==="marche")s.squad.members.forEach((m,i)=>{
              Object.assign(m,{heading:0,x:actor.x-2-1.6*Math.abs(i-2.5),y:y+1.55*(i-2.5),stride:(actor.stride+i*5)%40});
              if(blocked(area,m.x,m.y))throw Error("Obstacle during march");
            });
            if(id==="appuis")actor.stride=((step+24)/12*speed/1.6*2*Math.PI)%(2*Math.PI);
            if(id==="chenal")s.convoy.escort.x=actor.x-7;
            paint();
          }
        }
        paint();
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const palette=new Set();let opaque=true;
        for(let i=0;i<pixels.length;i+=4){
          palette.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);if(pixels[i+3]!==255)opaque=false;
        }
        const sea=id==="littoral"?new Set(new Uint32Array(ctx.getImageData(105,10,200,112).data.buffer)).size:null;
        const warriorFrame=special?.startsWith("warrior-")&&[...images].some(im=>im.src.includes("/prowl_b/west_000.png")&&im.naturalWidth>0);
        return {id,worldId,zone,x,y,zoom,colors:palette.size,opaque,sea,warriorFrame};
      },scene);
      assert.ok(result.opaque&&result.colors>100,JSON.stringify(result));
      if(!base&&result.sea!==null)assert.ok(result.sea>100,"Collision overlay hiding water");
      if(!base&&scene[0].startsWith("warrior-"))assert.ok(result.warriorFrame,"Detailed warrior lost on boarding");
      await page.screenshot({path:path.join(target,scene[0]+".png")});
      reports.push(result);
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"scenes.json"),JSON.stringify({browser:browser.version(),reports,errors},null,2));
    console.log("OK",reports.length,target);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
