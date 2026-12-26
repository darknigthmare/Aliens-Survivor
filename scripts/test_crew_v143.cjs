// node scripts/test_crew_v143.cjs <dossier>. Prépare une cible durable à Hadley,
// puis projette les poses du tir déclenchant la première recharge de chaque rôle.
const {chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2];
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
      return route.fulfill({path:file,contentType:file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp"});
    });
    await page.goto("http://localhost:8176/");
    const reports=[];
    for(const mode of ["gestes","caps"]){
      const {png,...report}=await page.evaluate(async mode=>{
        const {drawFieldMarine,roleColours}=await import("/prototype/world-crew-art.mjs");
        const {crewReload}=await import("/prototype/world-crew-motion.mjs");
        const {loadMarineSprites}=await import("/prototype/marine.mjs");
        const {beginWorld,interact}=await import("/prototype/world-engine.mjs");
        const {hadley}=await import("/prototype/world-hadley.mjs");
        const {stepSquad,commandSquad}=await import("/prototype/world-squad.mjs");
        const {roles,mobilize}=await import("/prototype/world-specialists.mjs");
        const art=loadMarineSprites();
        await Promise.all([...Object.values(art.legs),...Object.values(art.torso)].map(im=>im.decode()));
        const actions=mode==="gestes";
        const cols=actions?["APPUI G","APPUI D","TIR","RECUL","RETRAIT","PRISE","INSERTION","REPRISE"]:["E","SE","S","SO","O","NO","N","NE"];
        const w=208,h=188,left=200,top=128;
        const board=document.querySelector("canvas");
        board.width=left+cols.length*w+24;board.height=top+roles.length*h+65;
        const g=board.getContext("2d");
        g.fillStyle="#091216";g.fillRect(0,0,board.width,board.height);
        g.fillStyle="#b6e4cc";g.font="bold 15px monospace";
        g.fillText("HADLEY    /    ESCOUADE    ·    1.43",24,34);
        g.fillStyle="#e4ede8";g.font="bold 30px sans-serif";
        g.fillText(actions?"Du pas de course au changement de chargeur":"Passage à la ceinture sous huit angles",24,76);
        g.textAlign="right";g.fillStyle="#90afab";g.font="16px monospace";
        g.fillText(actions?"01   /   02":"02   /   02",board.width-30,39);
        g.textAlign="center";g.font="bold 16px monospace";
        cols.forEach((name,i)=>{
          g.fillStyle=actions&&i>3?"#f7d39d":"#b6e4cc";
          g.fillText(name,left+(i+.5)*w,108);
        });
        g.textAlign="left";g.fillStyle="#b2c4c0";g.font="16px monospace";
        g.fillText(actions?"Tir réel en maintien de position. Les appuis sont rejoués séparément. Le changement de chargeur est un geste visuel.":
          "Même instant du geste pour les six rôles. La main droite quitte le puits du chargeur et rejoint la ceinture.",24,board.height-22);
        const cell=document.createElement("canvas");cell.width=cell.height=640;
        const ctx=cell.getContext("2d",{willReadFrequently:true});
        const snapshots=new Set(),shots={};
        let margin=320;
        function portrait(m,i){
          const id=m.role,j=roles.findIndex(r=>r.role===id),y=top+j*h;
          if(!i){
            g.textAlign="left";g.font="bold 23px sans-serif";g.fillStyle="#e3efe9";
            g.fillText(m.name,24,y+h/2-5);
            g.font="16px monospace";g.fillStyle=roleColours[id];g.fillText(roles[j].label,24,y+h/2+21);
          }
          const weapon=id==="marine"?"weapon_m41a":"weapon_pistol";
          const duration=Math.min(.91,m.cooldown-.16);
          const x=left+i*w;
          g.fillStyle="#16242a";g.fillRect(x+2,y+2,w-4,h-4);
          g.fillStyle="#304648";g.fillRect(x+2,y+h/2,w-4,1);g.fillRect(x+w/2,y+2,1,h-4);
          g.fillStyle=roleColours[id];g.fillRect(x+2,y+2,21,3);
          const heading=actions?0:i*Math.PI/4;
          const elapsed=actions?[1.5,1.5,0,.097,.12+duration*.21,.12+duration*.5,.12+duration*.81,.12+duration*.98][i]:.12+duration*.5;
          const time=m.shotAt+elapsed;
          Object.assign(m,{heading,aimX:m.x+Math.cos(heading)*5,aimY:m.y+Math.sin(heading)*5,
            moving:actions&&i<2,stride:i===0?0:20});
          const gun=id==="scout"&&elapsed>.35?"weapon_motion_tracker":weapon;
          const state={tick:Math.round(time*60),time,zone:m.zone};
          function frame(){
            ctx.reset();ctx.translate(320,320);ctx.scale(512/2.912,512/2.912);
            drawFieldMarine(ctx,m,state,art,gun,0,false);
            const pixels=ctx.getImageData(0,0,640,640).data;
            let opaque=0,hash=0;
            for(let k=3;k<pixels.length;k+=4)if(pixels[k]){
              const px=(k>>2)%640,py=Math.floor(k/2560);
              margin=Math.min(margin,px,py,639-px,639-py);
              opaque++;hash=Math.imul(hash^pixels[k-3]^pixels[k-2]<<8^pixels[k-1]<<16^k,16777619);
            }
            if(opaque<7000)throw Error(id+" couche vide");
            return hash;
          }
          const signature=frame();
          if(signature!==frame())throw Error(id+" mouvement pendant une pause");
          snapshots.add(signature);
          const size=238;
          g.drawImage(cell,x+(w-size)/2,y+(h-size)/2,size,size);
        }
        // Des personnages indépendants évitent de mélanger les pivots de
        // deux plans via le lissage par membre de l’animation en jeu.
        for(let i=0;i<8;i++){
          const s=beginWorld(hadley);
          for(let i=0;i<3;i++)interact(hadley,s);
          mobilize(hadley,s);commandSquad(hadley,s,"hold");
          s.enemies.push({kind:"warrior",hp:5000,zone:s.zone,x:s.player.x+5,y:s.player.y});
          const seen=new Set(),counts={};
          for(let frame=0;frame<500&&seen.size<6;frame++){
            s.tick++;s.time+=1/60;stepSquad(hadley,s,1/60);
            for(const m of s.squad.members)if(m.shotAt===s.time&&!seen.has(m.role)){
              counts[m.role]=(counts[m.role]??0)+1;
              if(crewReload(m,m.shotAt+.3)){
                seen.add(m.role);
                const saved={...m};portrait(m,i);Object.assign(m,saved);
                shots[m.role]=counts[m.role];
              }
            }
          }
        }
        return {mode,cols,shots,margin,unique:snapshots.size,png:board.toDataURL()};
      },mode);
      assert.equal(report.unique,48);
      assert.ok(report.margin>=8);
      assert.deepEqual(report.shots,{marine:6,medic:5,scout:5,engineer:5,synthetic:5,pilot:5});
      fs.writeFileSync(path.join(target,mode+".png"),Buffer.from(png.split(",")[1],"base64"));
      reports.push(report);
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"crew-motion.json"),JSON.stringify({browser:browser.version(),reports,errors},null,2)+"\n");
    console.log("OK",reports.map(r=>[r.mode,r.unique,r.margin]));
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
