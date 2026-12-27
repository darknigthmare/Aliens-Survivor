// node scripts/test_field_spray_v151.cjs <output-directory> [baseline-commit]
// Short component comparison: only field-fx.mjs changes between the two pages.
// A real expedition shot supplies the hit, clock and position in the full renderer.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process"),{createHash}=require("node:crypto");
const out=process.argv[2],base=process.argv[3]||"ef8a237";assert.ok(out);assert.match(base,/^[a-f0-9]{7,40}$/);
// Freeze supporting modules to keep parallel art work out of this comparison.
const modules=new Map(),archive=execFileSync("git",["archive",base,"prototype"],{maxBuffer:32*1024*1024});
for(let offset=0;offset+512<=archive.length;){
  const header=archive.subarray(offset,offset+512),name=header.toString("utf8",0,100).replace(/\0.*$/s,"");
  if(!name)break;
  const size=parseInt(header.toString("ascii",124,136).replace(/\0.*$/s,"").trim()||"0",8);
  if(name.endsWith(".mjs"))modules.set(name,archive.subarray(offset+512,offset+512+size));
  offset+=512+Math.ceil(size/512)*512;
}
const caller=modules.get("prototype/world-render.mjs").toString();
assert.ok(caller.includes("drawFieldFx(ctx,s,actor(s),.052,radioSent);"));
modules.set("prototype/world-render.mjs",Buffer.from(caller.replace("drawFieldFx(ctx,s,actor(s),.052,radioSent);","drawFieldFx(ctx,s,actor(s),.052,radioSent,lightCanvas);")));
const baseline=modules.get("prototype/field-fx.mjs"),current=fs.readFileSync("prototype/field-fx.mjs"),sha=bytes=>createHash("sha256").update(bytes).digest("hex");
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"}),errors=[],rows=[];
  try{
    for(const old of [true,false])for(const light of [false,true]){
      const page=await browser.newPage({viewport:{width:844,height:520},deviceScaleFactor:1});
      page.on("pageerror",error=>errors.push(String(error)));
      page.on("requestfailed",request=>errors.push(request.url()+": "+request.failure()?.errorText));
      await page.route("**/*",route=>{
        const url=new URL(route.request().url()),file=url.pathname.slice(1);
        if(url.origin!=="http://localhost:8176")return route.abort();
        if(!file)return route.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#0a1116}canvas{display:block}</style><canvas width="844" height="520"></canvas>'});
        if(file==="prototype/field-fx.mjs")return route.fulfill({contentType:"text/javascript",body:old?baseline:current});
        if(modules.has(file))return route.fulfill({contentType:"text/javascript",body:modules.get(file)});
        if(!/^assets\/[a-z\d_.\/-]+\.(png|webp|svg)$/i.test(file))return route.abort();
        return route.fulfill({path:file,contentType:file.endsWith(".webp")?"image/webp":file.endsWith(".svg")?"image/svg+xml":"image/png"});
      });
      await page.goto("http://localhost:8176/");
      const {native,zoom,save,...record}=await page.evaluate(async({light})=>{
        const check=(test,message)=>{if(!test)throw new Error(message)};
        localStorage.setItem("as-volume","0");localStorage.setItem("as-reduced-fx","0");
        const images=[],NativeImage=Image;
        globalThis.Image=class extends NativeImage{constructor(...args){super(...args);images.push(this)}};
        const {beginWorld,stepWorld,encodeWorld}=await import("/prototype/world-engine.mjs");
        const {hadley}=await import("/prototype/world-hadley.mjs");
        const {drawScene,loadWorldArt}=await import("/prototype/world-render.mjs");
        const {observeField,consumeField,signalField}=await import("/prototype/field-cues.mjs");
        const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d"),art=loadWorldArt(hadley);
        function fixture(){
          const s=beginWorld(hadley);s.enemies.forEach(e=>e.hp=0);
          s.player.y-=8;
          const target=s.enemies.find(e=>e.kind==="warrior");
          Object.assign(target,{zone:s.zone,x:s.player.x+5,y:s.player.y,hp:200});
          return s;
        }
        const s=fixture(),control=fixture();
        drawScene(ctx,844,520,hadley,s,art,null,light);
        let loaded=0;
        do{
          loaded=images.length;await Promise.all(images.filter(im=>im.src).map(im=>im.decode().catch(()=>{throw new Error("Image decode failed: "+im.src)})));
          drawScene(ctx,844,520,hadley,s,art,null,light);
        }while(images.length!==loaded);
        observeField(s);
        let hit=null,camera,impactAt=null,renderPure=true;
        for(let i=0;i<20;i++){
          const input={fire:i===0,aim:0};stepWorld(hadley,s,input,1/60);stepWorld(hadley,control,input,1/60);
          const cues=consumeField(s);
          for(const cue of cues){
            if(cue.id==="acid"&&!hit){hit=cue;impactAt=s.tick}
            signalField(s,cue.id,cue.x,cue.y,cue.angle);
          }
          const before=encodeWorld(s);camera=drawScene(ctx,844,520,hadley,s,art,null,light);
          // On-demand sprite sources can be assigned to existing Image objects.
          await Promise.all(images.filter(im=>im.src).map(im=>im.decode().catch(()=>{throw new Error("Image decode failed: "+im.src)})));
          camera=drawScene(ctx,844,520,hadley,s,art,null,light);
          renderPure=renderPure&&before===encodeWorld(s);
          check(before===encodeWorld(control),"render affected simulation, HP or stocks");
          if(impactAt!==null&&s.tick-impactAt===9)break;
        }
        check(hit&&hit.angle===0,"real shot did not supply the expected heading");
        check(renderPure,"renderer modified save");
        const save=encodeWorld(s),native=canvas.toDataURL();
        drawScene(ctx,844,520,hadley,s,art,null,light);
        check(canvas.toDataURL()===native,"paused game clock changed pixels");
        check(encodeWorld(s)===save,"paused repaint modified save");
        const detail=document.createElement("canvas");detail.width=480;detail.height=360;
        const g=detail.getContext("2d"),x=(hit.x-camera.x)*camera.scale,y=(hit.y-camera.y)*camera.scale;
        const crop={x:Math.round(x)-40,y:Math.round(y)-34,w:80,h:60};
        g.imageSmoothingEnabled=false;g.drawImage(canvas,crop.x,crop.y,crop.w,crop.h,0,0,480,360);
        return {native,zoom:detail.toDataURL(),save,light,tick:s.tick,impactAt,hit,age:s.tick-impactAt,
          hp:s.hp,targetHp:s.enemies.find(e=>e.hp>0).hp,kills:s.kills,
          stocks:{freight:s.freight,squadAmmo:s.squad?.ammo,maintenance:s.vehicles.map(v=>v.maintenance)},
          decodedImages:images.length,renderPure,pausedPixelsStable:true,crop,zoomFactor:6};
      },{light}).catch(error=>{throw new Error(String(error)+"; requests: "+errors.join("; "))});
      const name=(old?"before":"after")+(light?"-light":"");
      for(const [suffix,png]of[["native",native],["zoom",zoom]])fs.writeFileSync(path.join(out,name+"-"+suffix+".png"),Buffer.from(png.split(",")[1],"base64"));
      rows.push({version:old?"before":"after",...record,saveSha256:sha(save),nativeSha256:sha(native),zoomSha256:sha(zoom)});
      await page.close();
    }
    assert.deepEqual(errors,[]);
    assert.equal(new Set(rows.map(r=>r.saveSha256)).size,1);
    for(const light of [false,true])assert.notEqual(rows.find(r=>r.version==="before"&&r.light===light).nativeSha256,rows.find(r=>r.version==="after"&&r.light===light).nativeSha256);
    fs.writeFileSync(path.join(out,"field-spray-v151.json"),JSON.stringify({baseline:base,browser:browser.version(),
      method:"Full expedition renderer; supporting modules frozen to baseline with the lightCanvas caller argument applied identically. Only field-fx.mjs changes between pages; local assets stay shared. A prepared Warrior receives a real M41A shot. Nine real simulation ticks after impact, native 844×520 and a nearest-neighbour ×6 crop are captured. Whole encoded saves match an unrendered control at every step and between all four runs.",
      limits:"Prepared scene and software Chromium on shared computer; no gameplay balance, physical device, thermal or performance claim. The light captures use the same canvas size to isolate decorative FX quality.",
      sources:{before:sha(baseline),after:sha(current),engine:sha(modules.get("prototype/world-engine.mjs")),rendererWithLightCaller:sha(modules.get("prototype/world-render.mjs"))},rows,errors},null,2)+"\n");
    console.log("PASS four real rendered shot replays; equal complete saves, HP and stocks; eight native/zoom captures in "+out);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
