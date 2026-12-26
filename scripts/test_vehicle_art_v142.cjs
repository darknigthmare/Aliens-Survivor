// node scripts/test_vehicle_art_v142.cjs <sortie> depuis la racine du dépôt.
// Planche technique des engins. Chaque ligne a sa propre échelle de contrôle.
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
    const {png,...report}=await page.evaluate(async()=>{
      const {loadVehicleArt,drawVehicle,makeVehicle}=await import("/prototype/world-vehicles.mjs");
      const {drawMedevac}=await import("/prototype/world-medevac-art.mjs");
      const {drawConvoyRoute}=await import("/prototype/world-convoy-art.mjs");
      const {drawWorks}=await import("/prototype/world-works-art.mjs");
      const art=loadVehicleArt(),pilot=new Image();
      pilot.src="/assets/characters/colonial_marine_original/aliens_1986/layers/torso/unarmed.png";
      await Promise.all([art.apc,art.dropship,pilot].map(im=>im.decode()));
      if(!art.dropshipShadow)throw Error("Ombre absente");
      const rows=[
        ["APC","M577","apc",56],["Cheyenne","En vol","dropship",16],
        ["Power Loader","Pilote à bord","loader",190],["Escorte","Quatre rotors","tender",51],
        ["Évacuation","APC médical","apc",56],["Déblaiement","Décombres","loader",126],
        ["Ventilation","Générateur","loader",126],["Renfort","Étai","loader",126]
      ];
      const cols=["E","SE","S","SO","O","NO","N","NE"];
      const w=168,h=166,left=190,top=112,board=document.querySelector("canvas");
      board.width=left+cols.length*w+20;board.height=top+rows.length*h+25;
      const g=board.getContext("2d");
      g.fillStyle="#091216";g.fillRect(0,0,board.width,board.height);
      g.fillStyle="#b6e4cc";g.font="bold 14px monospace";
      g.fillText("HADLEY    /    ATELIER DE TERRAIN    •    1.42",24,28);
      g.fillStyle="#e4ede8";g.font="bold 27px sans-serif";
      g.fillText("Transports, manutention et secours",24,62);
      g.textAlign="center";g.font="bold 15px monospace";g.fillStyle="#b6e4cc";
      cols.forEach((name,i)=>g.fillText(name,left+(i+.5)*w,94));
      const cell=document.createElement("canvas");cell.width=cell.height=640;
      const ctx=cell.getContext("2d",{willReadFrequently:true}),snapshots=new Set(),reports=[];
      for(const [j,[title,detail,kind,scale]] of rows.entries()){
        const y=top+j*h;
        g.textAlign="left";g.font="bold 21px sans-serif";g.fillStyle="#e3efe9";
        g.fillText(title,24,y+h/2-3);g.font="15px monospace";g.fillStyle="#dbbf87";
        g.fillText(detail,24,y+h/2+20);
        let margin=320,minPainted=640*640;
        for(let i=0;i<8;i++){
          const x=left+i*w,heading=i*Math.PI/4;
          g.fillStyle="#263339";g.fillRect(x+1,y+1,w-2,h-2);
          const s={time:37,zone:"lv426",seat:0,vehicles:[]};
          const c={x:1000-320/scale,y:451-320/scale,w:640/scale,h:640/scale,scale};
          ctx.reset();ctx.translate(320,320);ctx.scale(scale,scale);ctx.translate(-1000,-451);
          if(kind==="tender"){
            s.convoy={points:[],escort:{x:1000,y:451,heading,state:"close"}};
            drawConvoyRoute(ctx,s,c);
          }else{
            const v=makeVehicle({x:1000,y:451,zone:s.zone,heading,kind});
            v.airborne=kind==="dropship";s.vehicles.push(v);
            // Centrer les charges entre le contrepoids et les pinces ouvertes.
            if(j>=5)ctx.translate(-.55*Math.cos(heading),-.55*Math.sin(heading));
            drawVehicle(ctx,v,art,{occupied:true,pilot,time:s.time,clamp:j>=5});
            if(j===4){
              s.medevac={carrier:kind,elapsed:0};s.stretcher={stability:100-13*i};
              drawMedevac(ctx,s,c);
            }
            if(j>=5){
              s.works={phase:"carry",method:"loader",index:j-5};
              drawWorks(ctx,s,c);
            }
          }
          const pixels=ctx.getImageData(0,0,640,640).data;
          let painted=0,hash=0;
          for(let k=3;k<pixels.length;k+=4)if(pixels[k]){
            const px=(k>>2)%640,py=Math.floor(k/2560);
            margin=Math.min(margin,px,py,639-px,639-py);
            painted++;hash=Math.imul(hash^pixels[k-3]^pixels[k-2]<<8^pixels[k-1]<<16^k,16777619);
          }
          minPainted=Math.min(minPainted,painted);snapshots.add(hash);
          g.drawImage(cell,x+w/2-82,y+h/2-82,164,164);
        }
        reports.push({title,kind,scale,margin,minPainted});
      }
      g.font="13px monospace";g.fillStyle="#b6e4cc";
      g.fillText("Échelle propre à chaque ligne. Les couleurs de la jauge de soins suivent la stabilité du patient.",24,board.height-8);
      return {cols,reports,unique:snapshots.size,png:board.toDataURL()};
    });
    for(const row of report.reports){
      assert.ok(row.margin>=8,row.title+" coupé");
      assert.ok(row.minPainted>=10000,row.title+" incomplet");
    }
    assert.equal(report.unique,64);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"vehicles.png"),Buffer.from(png.split(",")[1],"base64"));
    fs.writeFileSync(path.join(target,"vehicle-art.json"),JSON.stringify({browser:browser.version(),...report,errors},null,2)+"\n");
    console.log("OK",report.unique,report.reports.map(r=>[r.title,r.margin]));
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1);});
