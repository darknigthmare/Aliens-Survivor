// node scripts/test_survival_art_v142.cjs <folder> [--base=sha] [--offline]
// Seven isolated, paused saves. Chromium renders real index.html and local assets.
// The setup places the observer, supplies and shots without claiming a playthrough.
const {chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto"),{execFileSync}=require("node:child_process");
const target=process.argv[2],base=process.argv.find(v=>v.startsWith("--base="))?.slice(7);
const offline=process.argv.includes("--offline"),mode=base?"before":offline?"offline":"web";
const http=require("node:http");
const html=process.env.SURVIVAL_HTML||"dist/offline/Aliens-Survivor.html";

const digest=b=>createHash("sha256").update(b).digest("hex");
// Render each prop with the same production function. The three vehicle cells
// use the in-game inspector, including orientation and layer selection.
async function workshop(offline){
  const load=name=>import((offline?"survivor/":"/prototype/")+name+".mjs");
  const {drawFilmProp,filmSectorArt}=await load("film-sector-art");
  const {FILM_SECTORS}=await load("film-sectors");
  const {drawCommonCrate,drawHostileShot,drawTracer}=await load("survival-art");
  const hangar=(await load("hangar-art")).loadHangarSprites();
  const films=Object.values(FILM_SECTORS);
  const defs=Object.fromEntries(films.map(def=>[def.film,def]));
  const art=Object.fromEntries(films.map(def=>[def.film,filmSectorArt(def,hangar)]));
  const images=new Set(Object.values(art).flatMap(a=>[...a.terrain,...Object.values(a.props)]));
  await Promise.all([...images].map(i=>i.decode()));

  const sheet=document.createElement("canvas"),ctx=sheet.getContext("2d");
  sheet.width=1380;sheet.height=1120;
  const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  const text=(s,x,y,color="#d8e4de",font="15px monospace")=>{
    ctx.fillStyle=color;ctx.font=font;ctx.fillText(s,x,y);
  };
  const accent="#f5ba66",muted="#91aaa9";
  rect("#081213",0,0,sheet.width,sheet.height);
  rect(accent,32,28,5,50);
  text("SURVIE   /   MATÉRIEL DE TERRAIN",56,54,"#e8eee8","bold 28px monospace");
  text("19 familles de décors   ·   3 variantes   ·   Ravitaillement et tirs",57,77,muted);
  ctx.textAlign="right";
  text("V1.42   /   PLANCHE DE CONTRÔLE",1344,54,accent);
  ctx.textAlign="left";
  const entries=[
    ["F79","console","Console"],["F79","pipes","Canalisations"],["F79","light","Balise"],
    ["F79","reactor","Réacteur"],["F79","steam","Évent"],["F79","table","Table"],
    ["F92","furnace","Four"],["F92","lead","Plomb en fusion"],["F92","cell","Cellule"],
    ["F92","barrel","Fût"],["F97","hoop","Panier"],["F97","tank","Cuve de clonage"],
    ["F97","water","Cuisine inondée"],["P12","urn","Ampoules"],["P12","head","Tête sculptée"],
    ["P12","orrery","Planétaire"],["C17","statue","Statue"],["C17","wheat","Blé"],
    ["C17","head","Sculpture"],["C17","urn","Urne"],["F24","pod","Capsule"],
    ["F24","tank","Réservoir"],["KIT","supplies","Aimant et soins"],["TIR","shots","Allié et hostiles"]
  ];
  for(const [i,[film,key,label]] of entries.entries()){
    const x=32+i%6*220,y=105+Math.floor(i/6)*178;
    const accent=defs[film]?.palette.accent??"#f5ba66";
    rect("#132123",x,y,214,171);rect("#1a2c2d",x,y+136,214,35);
    rect(accent,x,y+136,3,35);
    text(film,x+12,y+158,accent,"bold 14px monospace");
    text(label,x+52,y+158);
    ctx.save();ctx.translate(x+107,y+68);
    if(key==="supplies"){
      ctx.scale(2.5,2.5);
      drawCommonCrate(ctx,{kind:"magnet",x:-18,y:0},0,true);
      drawCommonCrate(ctx,{kind:"heal",x:18,y:0},0,true);
    }else if(key==="shots"){
      ctx.scale(2.6,2.6);
      drawTracer(ctx,{x:6,y:-11,vx:1,vy:0});
      for(const [j,kind] of ["kinetic","spore","scrap","gland_acid"].entries()){
        drawHostileShot(ctx,{x:-28+j*20,y:8,kind,vx:1,vy:0});
      }
    }else{
      const k=key==="water"?1:key==="steam"?1.3:1.55;
      ctx.scale(k,k);
      drawFilmProp(ctx,key,-.5,-.5,defs[film].palette,49,art[film].props);
    }
    ctx.restore();
  }

  const panel=document.querySelector("#m577"),canvas=panel.querySelector("canvas");
  const layer=panel.querySelector("select"),bearing=panel.querySelector("input");
  text("M577   /   INSPECTEUR DE L’APC",32,849,accent,"bold 17px monospace");
  const states=[["hull",0,"Caisse"],["turret",-34,"Tourelle  /  −34°"],["both",0,"Assemblage  /  0°"]];
  for(const [i,[key,angle,label]] of states.entries()){
    layer.value=key;bearing.value=angle;
    layer.dispatchEvent(new Event("input",{bubbles:true}));
    if(bearing.disabled!==(key==="hull")||panel.querySelector("output").value!==angle+"°")throw Error("M577 "+key);
    const x=32+440*i,y=867;
    rect("#132123",x,y,434,226);
    ctx.drawImage(canvas,x+16,y-3,canvas.width*.7,canvas.height*.7);
    rect("#1a2c2d",x,y+191,434,35);
    text(label,x+12,y+214);
  }
  return {png:sheet.toDataURL(),width:sheet.width,height:sheet.height,images:images.size,states};
}

const cases=[["f79",48,7],["f92",29,22],["f97",32,20],["p12",30,21],["c17",8,26],["f24",11,9],["apc"]];
(async()=>{
  fs.mkdirSync(target,{recursive:true});
  assert.ok(!base||!offline);
  if(base)assert.match(base,/^[a-f0-9]{7,40}$/i);
  const local=file=>import(path.resolve("prototype",file+".mjs"));
  const {create}=await local("core"),{starterWeapon}=await local("survival");
  const {newProfile,PROFILE_KEY,validProfile}=await local("meta"),{newProgression}=await local("progression");
  const {SAVE_KEY,serializeRun,restoreRun}=await local("save");
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  const errors=[],sources=new Map(),reports=[];
  const server=offline?http.createServer((req,res)=>{
    if(req.url.split("?")[0]!=="/offline/Aliens-Survivor.html")return res.writeHead(404).end();
    res.writeHead(200,{"content-type":"text/html; charset=utf-8"});
    fs.createReadStream(html).pipe(res);
  }):null;
  try{
    if(offline){
      fs.accessSync(html);
      await new Promise((resolve,reject)=>server.on("error",reject).listen(0,"127.0.0.1",resolve));
    }
    const origin=offline?"http://127.0.0.1:"+server.address().port:"http://localhost:8195";
    const entry=origin+(offline?"/offline/Aliens-Survivor.html":"/prototype/index.html");
    const profile=newProfile();profile.progression=newProgression(true);assert.ok(validProfile(profile));
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:"reduce"});
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",async route=>{
      const u=new URL(route.request().url()),file=u.pathname.slice(1);
      if(offline&&u.origin+u.pathname===entry)return route.continue();
      if(offline||u.origin!==origin){errors.push("External request "+u.href);return route.abort();}
      if(!/^(prototype\/[a-z\d-]+\.(mjs|css|html)|assets\/[a-z\d_\/-]+\.(png|webp|wav))$/i.test(file)){
        errors.push("Unknown file "+file);return route.abort();
      }
      const types={".mjs":"text/javascript",".html":"text/html",".css":"text/css",".png":"image/png",".webp":"image/webp",".wav":"audio/wav"};
      try{
        if(!sources.has(file))sources.set(file,base&&file.startsWith('prototype/')?execFileSync("git",["show",base+":"+file]):fs.readFileSync(file));
        return route.fulfill({contentType:types[path.extname(file)],body:sources.get(file)});
      }catch(e){errors.push(String(e));return route.abort()}
    });

    for(const [id,x,y] of cases){
      const mission="mission_survival_"+id,s=create(1000,starterWeapon(mission),mission);
      Object.assign(s.p,x?{x:(x+.5)*32,y:(y+.5)*32}:{x:s.exit.x-60,y:s.exit.y});
      s.paused=true;s.nextSpawn=1e9;
      const crateY=s.p.y+(["f97","f24"].includes(id)?-48:7);
      s.crates.push({kind:"heal",x:s.p.x-76,y:crateY},{kind:"magnet",x:s.p.x-112,y:crateY});
      for(const [i,kind] of ["kinetic","spore","scrap","gland_acid"].entries()){
        s.enemyShots.push({kind,x:s.p.x-85+i*34,y:s.p.y+54,vx:110,vy:0,damage:5,life:100});
      }
      const raw=serializeRun(s);assert.ok(restoreRun(raw).paused);
      const rows=[[PROFILE_KEY,JSON.stringify(profile)],[SAVE_KEY,raw],["as-volume","0"]];
      await page.addInitScript(({rows,mission})=>{
        if(new URLSearchParams(location.search).get("contrat")===mission){
          for(const [key,value] of rows)localStorage.setItem(key,value);
        }
      },{rows,mission});
      await page.goto(entry+"?contrat="+mission+"&reprendre=1",{waitUntil:"networkidle"});
      if(errors.length)throw Error(errors.slice(0,6).join(", "));
      await page.waitForFunction(()=>document.querySelector("#save-status")?.textContent.includes("restaurée"),null,{timeout:6500});
      const canvas=await page.locator("#game").evaluate(async c=>{
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        return {label:c.getAttribute("aria-label"),png:c.toDataURL(),width:c.width,height:c.height};
      });
      const png=Buffer.from(canvas.png.split(",")[1],"base64");
      assert.ok(png.length>9000,mission);
      const file=id+".png";
      fs.writeFileSync(path.join(target,file),png);
      reports.push({mission,width:canvas.width,height:canvas.height,label:canvas.label,file,sha256:digest(png)});
      console.error(mode,mission,canvas.label,png.length);
    }
    let sheet;
    if(!base){
      const {png,...info}=await page.evaluate(workshop,offline);
      const data=Buffer.from(png.split(",")[1],"base64");
      sheet={...info,file:"atelier.png",sha256:digest(data)};
      fs.writeFileSync(path.join(target,sheet.file),data);
    }
    assert.deepEqual(errors,[]);
    if(offline)sources.set("offline/Aliens-Survivor.html",fs.readFileSync(html));
    const hashes=Object.fromEntries([...sources.entries()].filter(([name])=>name.endsWith(".mjs")||name.startsWith("offline/")).map(([name,data])=>[name,digest(data)]));
    console.log(JSON.stringify({version:"1.42",mode,base,browser:browser.version(),
      method:"Profil local avec les autorisations antérieures. Sept points de vue préparés, jeu en pause, deux caisses et quatre tirs ajoutés. Capture du canevas de jeu. Aucun résultat de partie ni victoire octroyés.",
      reports,sheet,hashes,errors},null,2));
  }finally{server?.close();await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
