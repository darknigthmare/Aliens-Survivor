// node scripts/test_marine_identity_v147.cjs <folder> [baseline-commit]
// Paired real-renderer plates. All module and image requests use local files.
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
  await page.route("**/*",r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!=="http://localhost:8176")return r.abort();
   if(!file)return r.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return r.abort();
   const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
   return r.fulfill({contentType,body:phase==="before"&&file.startsWith("prototype/")?execFileSync("git",["show",base+":"+file]):fs.readFileSync(file)});
  });
  await page.goto("http://localhost:8176/");
  const data=await page.evaluate(async()=>{
   const {drawMarine,loadMarineSprites}=await import("/prototype/marine.mjs");
   const sprites=loadMarineSprites();await Promise.all([...Object.values(sprites.legs),...Object.values(sprites.torso),...Object.values(sprites.crew)].map(im=>im.decode()));
   const identities=[
    ["Dallas · tenue","nostromo_dallas","weapon_nostromo_incinerator"],
    ["Brett · tenue","nostromo_brett","weapon_cattle_prod"],
    ["Parker · tenue","nostromo_parker","weapon_nostromo_incinerator"],
    ["Lambert · tenue","nostromo_lambert","weapon_nostromo_incinerator"]
   ];
   const c=document.querySelector("canvas"),g=c.getContext("2d",{willReadFrequently:true});
   const names=["E","SE","S","SO","O","NO","N","NE"],draws=[];
   const make=(crewId,weaponId,heading,shot=false,reload=false)=>({tick:20,crewId:crewId.startsWith("nostromo_")?"marine":crewId,costumeId:crewId.startsWith("nostromo_")?crewId:undefined,weaponId,p:{x:0,y:0,r:11,marineStride:0,marineHeading:heading,marineTravelHeading:heading,marineLastStep:-1,marineLastShot:shot?20:-1,cooldown:0,reload:reload?30:0,invuln:0}});
   function background(title,rows){
    c.width=1520;c.height=100+rows*158;g.fillStyle="#091416";g.fillRect(0,0,c.width,c.height);
    g.fillStyle="#b4dec9";g.font="bold 13px monospace";g.textAlign="left";g.fillText("SURVIVOR / COSTUMES ET ÉQUIPEMENTS / V1.47",24,27);
    g.fillStyle="#e4eeea";g.font="bold 26px system-ui";g.fillText(title,24,61);
    g.font="13px monospace";g.textAlign="center";g.fillStyle="#a8d1c0";
    names.forEach((s,i)=>g.fillText(s,220+(i+.5)*160,89));
   }
   function cell(row,i,run){
    const x=220+i*160,y=100+row*158;
    g.fillStyle="#1a2c2e";g.fillRect(x+1,y+1,158,156);
    const before=JSON.stringify(run);
    g.save();g.translate(x+80,y+54);g.scale(2.2,2.2);drawMarine(g,run,sprites);g.restore();
    g.save();g.translate(x+80,y+123);drawMarine(g,run,sprites);g.restore();
    if(before!==JSON.stringify(run))throw Error("renderer modified simulation");
    const pixels=g.getImageData(x+1,y+1,158,156).data;
    let hash=0;for(let j=0;j<pixels.length;j++)hash=Math.imul(hash^pixels[j],16777619);
    draws.push({crewId:run.crewId,costumeId:run.costumeId,weapon:run.weaponId,heading:i,hash});
   }
   background("Uniformes et coiffes propres aux opérateurs",identities.length);
   identities.forEach(([name,id,weapon],row)=>{
    g.textAlign="left";g.fillStyle="#e4eeea";g.font="bold 17px system-ui";g.fillText(name,24,100+row*158+65);
    g.fillStyle="#9ab8ad";g.font="12px monospace";g.fillText("× 2,2 puis taille native",24,100+row*158+88);
    names.forEach((_,i)=>cell(row,i,make(id,weapon,i*Math.PI/4)));
   });
   const uniformPng=c.toDataURL();
   const arms=[["Betty · repos","annalee_call","weapon_auriga_pistol"],["Betty · tir","annalee_call","weapon_auriga_pistol"],["Betty · recharge","annalee_call","weapon_auriga_pistol"],
    ["Covenant · repos","walter","weapon_covenant_rifle"],["Covenant · tir","walter","weapon_covenant_rifle"],["Covenant · recharge","walter","weapon_covenant_rifle"]];
   background("Profils portés et appuis des armes",arms.length);
   arms.forEach(([name,id,weapon],row)=>{
    g.textAlign="left";g.fillStyle="#e4eeea";g.font="bold 17px system-ui";g.fillText(name,24,100+row*158+65);
    g.fillStyle="#9ab8ad";g.font="12px monospace";g.fillText("× 2,2 puis taille native",24,100+row*158+88);
    names.forEach((_,i)=>cell(row,i,make(id,weapon,i*Math.PI/4,row%3===1,row%3===2)));
   });
   return {uniformPng,weaponsPng:c.toDataURL(),draws};
  });
  assert.equal(data.draws.length,80);assert.equal(new Set(data.draws.map(x=>x.crewId)).size,3);
  for(const [name,key] of [["civilians","uniformPng"],["weapons","weaponsPng"]])fs.writeFileSync(path.join(out,name+"-"+phase+".png"),Buffer.from(data[key].split(",")[1],"base64"));
  reports.push({phase,draws:data.draws});await context.close();
 }
 assert.deepEqual(errors,[]);
 if(base){const changed=reports[1].draws.filter((r,i)=>r.hash!==reports[0].draws[i].hash);assert.equal(changed.length,80);}
 fs.writeFileSync(path.join(out,"identity-art.json"),JSON.stringify({browser:browser.version(),base:base||null,scope:"F79 cosmetic preferences and F97/C17 carried profiles; no hero identities or balance changed; artistic approval pending",reports,errors},null,2)+"\n");
 console.log("PASS",reports.map(r=>[r.phase,r.draws.length]),"render pairs, no state changes");
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
