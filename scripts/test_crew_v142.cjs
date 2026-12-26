// node scripts/test_crew_v142.cjs <sortie> [base-commit] depuis la racine du dépôt.
// Rendu des calques de l’expédition sur fond transparent, sans instance du jeu.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2],base=process.argv[3];
if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
  fs.mkdirSync(target,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  try{
    const page=await browser.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>{
      const u=new URL(route.request().url()),file=u.pathname.slice(1);
      if(u.origin!=="http://localhost:8176")return route.abort();
      if(!file)return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset=utf-8><canvas></canvas>"});
      if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return route.abort();
      if(base&&file.startsWith("prototype/"))return route.fulfill({contentType:"text/javascript",body:execFileSync("git",["show",base+":"+file])});
      return route.fulfill({path:file,contentType:file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp"});
    });
    await page.goto("http://localhost:8176/");
    const reports=[];
    for(const mode of ["escouade","civils","gestes"]){
      const {png,...report}=await page.evaluate(async mode=>{
        const {drawFieldMarine,drawRampMarine,roleColours}=await import("/prototype/world-crew-art.mjs");
        const {drawWorker}=await import("/prototype/world-civilian-art.mjs");
        const {loadMarineSprites}=await import("/prototype/marine.mjs");
        const {roles}=await import("/prototype/world-specialists.mjs");
        const art=loadMarineSprites();
        await Promise.all([...Object.values(art.legs),...Object.values(art.torso)].map(im=>im.decode()));
        const roster=mode==="civils"?["mina","ivo","elio","sora","sacha","A0","A1","B0","B1","D0","D1"]:roles.map(m=>m.role);
        const cols=mode==="gestes"?["Repos","Appui G","Appui D","Visée","Tir","Au sol","Rampe","Chargement"]:["E","SE","S","SO","O","NO","N","NE"];
        const w=168,h=mode==="civils"?130:166,left=190,top=112;
        const board=document.querySelector("canvas");
        board.width=left+cols.length*w+20;board.height=top+roster.length*h+25;
        const g=board.getContext("2d");
        g.fillStyle="#091216";g.fillRect(0,0,board.width,board.height);
        g.fillStyle="#b6e4cc";g.font="bold 14px monospace";
        g.fillText("HADLEY    /    TENUES DE TERRAIN    •    1.42",24,28);
        g.fillStyle="#e4ede8";g.font="bold 27px sans-serif";
        g.fillText(({escouade:"Équipements de l’escouade",civils:"Tenues des civils et des habitants",gestes:"Appuis, visée et embarquement"})[mode],24,62);
        g.textAlign="center";g.font="bold 15px monospace";g.fillStyle="#b6e4cc";
        cols.forEach((name,i)=>g.fillText(name,left+(i+.5)*w,94));
        const cell=document.createElement("canvas");cell.width=cell.height=640;
        const ctx=cell.getContext("2d",{willReadFrequently:true});
        const snapshots=new Set();
        let margin=320,protectedPixels=0;
        for(const [j,id] of roster.entries()){
          const label=roles.find(m=>m.role===id),y=top+j*h;
          g.textAlign="left";g.font="bold 21px sans-serif";g.fillStyle="#e3efe9";
          g.fillText(label?.name??(id.length===2?"Bloc "+id[0]+"  •  "+(Number(id[1])+1):id[0].toUpperCase()+id.slice(1)),24,y+h/2-3);
          g.font="15px monospace";g.fillStyle=roleColours[id]??"#beccc8";
          g.fillText(label?.label??(id.length===2?"Logements":id==="sacha"?"Blessée":"Secours"),24,y+h/2+20);
          for(let i=0;i<8;i++){
            const x=left+i*w;
            g.fillStyle="#172329";g.fillRect(x+1,y+1,w-2,h-2);
            const gesture=mode==="gestes",heading=gesture?0:i*Math.PI/4;
            const fire=gesture&&i===4;
            const m={x:0,y:0,heading,role:id,hp:gesture&&i===5?0:100,state:id==="sacha"?"down":"escorted",
              shotAt:fire?1:gesture&&i===3?.89:-100,aimX:1,aimY:fire?0:-1,moving:gesture&&(i===1||i===2),stride:i===1?10:30};
            ctx.reset();ctx.translate(320,320);ctx.scale(512/2.912,512/2.912);
            if(mode==="civils")drawWorker(ctx,id,m,true);
            else if(gesture&&i===6)drawRampMarine(ctx,art,id,heading,10);
            else{
              const weapon=!m.hp?"unarmed":id==="marine"?"weapon_m41a":id==="scout"&&m.shotAt<0?"weapon_motion_tracker":"weapon_pistol";
              const sprites=gesture&&i===7?{legs:{},torso:{}}:art;
              drawFieldMarine(ctx,m,{tick:60,time:1,zone:"lv426"},sprites,weapon,0,!gesture);
            }
            const pixels=ctx.getImageData(0,0,640,640).data;
            if(mode==="escouade"){
              // Comparaison à l'échelle native contre les deux couches brutes
              // projetées au même cap. L'armement dépasse le bord avant du kit.
              const reference=document.createElement("canvas");
              reference.width=reference.height=640;
              const r=reference.getContext("2d");
              r.translate(320,320);r.scale(512/2.912,512/2.912);r.rotate(heading);
              r.drawImage(art.legs.idle,-1.456,-1.456,2.912,2.912);
              r.drawImage(art.torso[id==="marine"?"m41a":id==="scout"?"tracker_read":"service_pistol"],
                -1.456,-1.456,2.912,2.912);
              const src=new Uint32Array(r.getImageData(0,0,640,640).data.buffer);
              const dst=new Uint32Array(pixels.buffer),c=Math.cos(heading),s=Math.sin(heading);
              for(let k=0;k<src.length;k++){
                const dx=k%640-319.5,dy=Math.floor(k/640)-319.5;
                const u=dx*c+dy*s,v=dy*c-dx*s;
                if(u>-132&&u<90&&v>-104&&v<83)continue;
                if(src[k]!==dst[k])throw Error(id+" "+i+" recouvrement hors paquetage à "+u+", "+v);
                if(src[k])protectedPixels++;
              }
            }
            let opaque=0,hash=0;
            for(let k=3;k<pixels.length;k+=4)if(pixels[k]){
              const px=(k>>2)%640,py=Math.floor(k/2560);
              margin=Math.min(margin,px,py,639-px,639-py);
              opaque++;hash=Math.imul(hash^pixels[k-3]^pixels[k-2]<<8^pixels[k-1]<<16^k,16777619);
            }
            if(opaque<7000)throw Error(mode+" "+id+" "+i+" couche vide");
            snapshots.add(hash);
            const size=mode==="civils"?222:182;
            g.drawImage(cell,x+(w-size)/2,y+(h-size)/2,size,size);
          }
        }
        return {mode,cols,roster,margin,unique:snapshots.size,...mode==="escouade"&&{protectedPixels},png:board.toDataURL()};
      },mode);
      assert.ok(report.margin>=8,mode);
      assert.equal(report.unique,report.roster.length*8,mode);
      if(mode==="escouade")assert.ok(report.protectedPixels>0);
      fs.writeFileSync(path.join(target,mode+".png"),Buffer.from(png.split(",")[1],"base64"));
      reports.push(report);
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"crew-art.json"),JSON.stringify({browser:browser.version(),reports,errors},null,2)+"\n");
    console.log("OK",reports.map(r=>[r.mode,r.unique,r.margin]));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
