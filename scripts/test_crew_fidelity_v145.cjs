// node scripts/test_crew_fidelity_v145.cjs <dossier> [commit-avant]
// Paquetages ORI. Deux échelles réelles du jeu, huit caps et six rôles.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2],base=process.argv[3];
assert.ok(target);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
  fs.mkdirSync(target,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  const reports=[],errors=[];
  try{
    for(const phase of base?["before","after"]:["after"]){
      const context=await browser.newContext(),page=await context.newPage();
      page.on("pageerror",e=>errors.push(String(e)));
      await page.route("**/*",route=>{
        const u=new URL(route.request().url()),file=u.pathname.slice(1);
        if(u.origin!=="http://localhost:8176")return route.abort();
        if(!file)return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset=utf-8><canvas></canvas>"});
        if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return route.abort();
        const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
        return route.fulfill({contentType,body:phase==="before"&&file==="prototype/world-crew-art.mjs"?
          execFileSync("git",["show",base+":"+file]):fs.readFileSync(file)});
      });
      await page.goto("http://localhost:8176/");
      const {png,...report}=await page.evaluate(async()=>{
        const {drawFieldMarine,roleColours}=await import("/prototype/world-crew-art.mjs");
        const {loadMarineSprites}=await import("/prototype/marine.mjs");
        const {roles}=await import("/prototype/world-specialists.mjs");
        const art=loadMarineSprites();
        await Promise.all([...Object.values(art.legs),...Object.values(art.torso)].map(im=>im.decode()));
        const cols=["E","SE","S","SO","O","NO","N","NE"],left=160,top=112,w=128,h=116;
        const board=document.querySelector("canvas");board.width=left+8*w+24;board.height=top+6*h+54;
        const g=board.getContext("2d");g.fillStyle="#091216";g.fillRect(0,0,board.width,board.height);
        g.fillStyle="#b6e4cc";g.font="bold 14px monospace";g.fillText("HADLEY  /  TENUES DE TERRAIN  ·  V1.45",24,28);
        g.fillStyle="#e4ede8";g.font="bold 27px sans-serif";g.fillText("Paquetages aux deux échelles du jeu",24,65);
        g.textAlign="center";g.font="bold 15px monospace";cols.forEach((v,i)=>g.fillText(v,left+(i+.5)*w,95));
        let draws=0,colourPixels=0;
        const cell=document.createElement("canvas");cell.width=cell.height=640;
        const c=cell.getContext("2d",{willReadFrequently:true});
        for(const [row,m] of roles.entries()){
          const y=top+row*h;
          g.textAlign="left";g.font="bold 19px sans-serif";g.fillStyle="#e4ede8";g.fillText(m.name,24,y+34);
          g.font="12px monospace";g.fillStyle=roleColours[m.role];g.fillText(m.label,24,y+54);
          g.fillStyle="#96aca6";g.fillText("14 px/m",24,y+79);g.fillText("25 px/m",24,y+97);
          for(let col=0;col<8;col++){
            const x=left+col*w;g.fillStyle="#19272a";g.fillRect(x+1,y+1,w-2,h-2);
            const unit={x:0,y:0,heading:col*Math.PI/4,role:m.role,hp:100,moving:false,stride:0,shotAt:-100};
            const weapon=m.role==="marine"?"weapon_m41a":m.role==="scout"?"weapon_motion_tracker":"weapon_pistol";
            for(const [scale,cy] of [[14,31],[25,83]]){
              g.save();g.translate(x+w/2,y+cy);g.scale(scale,scale);
              drawFieldMarine(g,unit,{tick:60,time:1,zone:"lv426"},art,weapon,0,true);g.restore();draws++;
            }
            c.reset();c.translate(320,320);c.scale(512/2.912,512/2.912);
            drawFieldMarine(c,unit,{tick:60,time:1,zone:"lv426"},art,weapon,0,true);
            const pixels=c.getImageData(0,0,640,640).data;
            for(let i=0;i<pixels.length;i+=4){
              const max=Math.max(pixels[i],pixels[i+1],pixels[i+2]),min=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
              if(pixels[i+3]&&max>175&&max-min>60)colourPixels++;
            }
          }
        }
        g.textAlign="left";g.fillStyle="#9eb4ad";g.font="13px monospace";
        g.fillText("14 px/m dehors · 25 px/m à l’intérieur · PNG du corps inchangés · rôles ORI",24,board.height-22);
        return {draws,directions:8,roles:6,scales:[14,25],colourPixels,png:board.toDataURL()};
      });
      assert.equal(report.draws,96);
      fs.writeFileSync(path.join(target,"nominal-"+phase+".png"),Buffer.from(png.split(",")[1],"base64"));
      reports.push({phase,...report});await context.close();
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"report.json"),JSON.stringify({browser:browser.version(),base:base??null,reports,errors},null,2)+"\n");
    console.log(JSON.stringify(reports));
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
