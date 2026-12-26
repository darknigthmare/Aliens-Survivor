// node scripts/test_civilian_views_v148.cjs <capture-folder> [baseline-commit]
// Paired captures through the actual marine renderer, with lazy views decoded
// cell by cell. All requests are intercepted and served from this checkout.
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const out=process.argv[2],base=process.argv[3];assert.ok(out);
if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
 const reports=[],errors=[];
 try{
  for(const phase of base?["before","after"]:["after"]){
   const context=await browser.newContext(),page=await context.newPage();
   page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(()=>{
    window.imageQueue=[];
    window.Image=class extends Image{constructor(...a){super(...a);window.imageQueue.push(this)}};
   });
   await page.route("**/*",r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!=="http://localhost:8176")return r.abort();
    if(!file)return r.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><canvas></canvas>'});
    if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return r.abort();
    const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
    return r.fulfill({contentType,body:phase==="before"&&file.startsWith("prototype/")?execFileSync("git",["show",base+":"+file]):fs.readFileSync(file)});
   });
   await page.goto("http://localhost:8176/");
   const data=await page.evaluate(async phase=>{
    const {drawMarine,loadMarineSprites,marineLayers}=await import("/prototype/marine.mjs");
    const views=phase==="after"?await import("/prototype/civilian-views.mjs"):null;
    const sprites=loadMarineSprites();await Promise.all(window.imageQueue.splice(0).map(im=>im.decode()));
    const identities=[
     ["Dallas","nostromo_dallas","weapon_nostromo_incinerator"],
     ["Brett","nostromo_brett","weapon_cattle_prod"],
     ["Parker","nostromo_parker","weapon_nostromo_incinerator"],
     ["Lambert","nostromo_lambert","weapon_nostromo_incinerator"],
    ];
    const c=document.querySelector("canvas"),g=c.getContext("2d",{willReadFrequently:true}),warm=document.createElement("canvas").getContext("2d");
    const headings=["E","SE","S","SO","O","NO","N","NE"],draws=[];
    const make=(costumeId,weaponId,heading,stride=0,moving=false,aim=heading)=>({tick:20,crewId:"marine",costumeId,weaponId,p:{x:0,y:0,r:11,marineStride:stride,marineHeading:aim,marineTravelHeading:heading,marineLastStep:moving?20:-1,marineLastShot:aim!==heading?20:-1,cooldown:0,reload:0,invuln:0}});
    function background(title,rows,labels){
     c.width=1520;c.height=100+rows*158;g.fillStyle="#091416";g.fillRect(0,0,c.width,c.height);
     g.fillStyle="#b4dec9";g.font="bold 13px monospace";g.textAlign="left";g.fillText("SURVIVOR / VUES CIVILES / V1.48",24,27);
     g.fillStyle="#e4eeea";g.font="bold 26px system-ui";g.fillText(title,24,61);
     g.font="13px monospace";g.textAlign="center";g.fillStyle="#a8d1c0";
     labels.forEach((s,i)=>g.fillText(s,220+(i+.5)*160,89));
    }
    async function cell(row,i,run){
     // Demand and decode at most this cell's torso, legs and next gait. Loading
     // the whole matrix at once would exceed the deliberately small LRU bank.
     for(let round=0;round<4;round++){
      warm.save();drawMarine(warm,run,sprites);warm.restore();
      const requested=window.imageQueue.splice(0).filter(im=>im.src);
      if(!requested.length)break;
      await Promise.all(requested.map(im=>im.decode()));
     }
     if(views){
      const layers=marineLayers(run);
      if(!views.civilianFrame("torso",layers.torso,run.costumeId,layers.torsoAngle))throw Error("missing torso view");
      if(!views.civilianFrame("legs",layers.legs,run.costumeId,layers.legAngle))throw Error("missing gait view");
      const metrics=views.civilianViewMetrics();
      if(metrics.retainedImages>24||metrics.tintSurfaces>16)throw Error("unbounded civilian bank");
     }
     const x=220+i*160,y=100+row*158,before=JSON.stringify(run);
     g.fillStyle="#1a2c2e";g.fillRect(x+1,y+1,158,156);
     for(const [dy,zoom] of [[54,2.2],[123,1]]){
      g.save();g.translate(x+80,y+dy);g.scale(zoom,zoom);drawMarine(g,run,sprites);g.restore();
     }
     if(before!==JSON.stringify(run))throw Error("renderer modified simulation");
     const pixels=g.getImageData(x+1,y+1,158,156).data;
     let hash=0;for(let j=0;j<pixels.length;j++)hash=Math.imul(hash^pixels[j],16777619);
     draws.push({costumeId:run.costumeId,weapon:run.weaponId,heading:run.p.marineTravelHeading,aim:run.p.marineHeading,stride:run.p.marineStride,pose:marineLayers(run).legs,hash});
    }
    background("Costumes Nostromo · huit caps réels",4,headings);
    for(let row=0;row<identities.length;row++){
     const [label,id,weapon]=identities[row];
     g.textAlign="left";g.fillStyle="#e4eeea";g.font="bold 18px system-ui";g.fillText(label,24,100+row*158+65);
     g.fillStyle="#9ab8ad";g.font="12px monospace";g.fillText("× 2,2 et taille native",24,100+row*158+88);
     for(let i=0;i<8;i++)await cell(row,i,make(id,weapon,i*Math.PI/4));
    }
    const viewsPng=c.toDataURL();
    background("Huit appuis · hanches et visée indépendantes",2,headings.map((_,i)=>"Pas "+i));
    for(let row=0;row<2;row++){
     const heading=row*Math.PI/2,aim=heading+(row?Math.PI/2:0);
     g.textAlign="left";g.fillStyle="#e4eeea";g.font="bold 17px system-ui";g.fillText(row?"Marche S / visée O":"Marche E / visée E",24,100+row*158+65);
     g.fillStyle="#9ab8ad";g.font="12px monospace";g.fillText("× 2,2 et taille native",24,100+row*158+88);
     for(let i=0;i<8;i++)await cell(row,i,make("nostromo_dallas","weapon_nostromo_incinerator",heading,i*5,true,aim));
    }
    const metrics=views?.civilianViewMetrics();
    if(views){views.clearCivilianViews();if(views.civilianViewMetrics().retainedDecodedBytesEstimate!==0)throw Error("uncleared views");}
    return {viewsPng,gaitPng:c.toDataURL(),draws,metrics};
   },phase);
   assert.equal(data.draws.length,48);
   for(let row=0;row<2;row++)assert.equal(new Set(data.draws.slice(32+row*8,40+row*8).map(r=>r.pose)).size,8);
   for(const [name,key] of [["civilians","viewsPng"],["gait","gaitPng"]])fs.writeFileSync(path.join(out,name+"-"+phase+".png"),Buffer.from(data[key].split(",")[1],"base64"));
   reports.push({phase,draws:data.draws,metrics:data.metrics});await context.close();
  }
  assert.deepEqual(errors,[]);
  if(base)assert.equal(reports[1].draws.filter((r,i)=>r.hash!==reports[0].draws[i].hash).length,48);
  fs.writeFileSync(path.join(out,"civilian-views.json"),JSON.stringify({browser:browser.version(),base:base||null,scope:"Actual marine renderer; native and zoom; F79 cosmetics; fixed camera views and shared gait; no simulation mutation. Artistic approval pending.",reports,errors},null,2)+"\n");
  console.log("PASS",reports.map(r=>[r.phase,r.draws.length]),"render pairs, no state changes, bounded views");
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
