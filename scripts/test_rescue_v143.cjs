// node scripts/test_rescue_v143.cjs <sortie> depuis la racine du dépôt.
// Gros plans à échelles variables. Le moteur fournit les poses. Le décor,
// les ennemis et l’interface de jeu sont masqués pour lire les articulations.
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
      const {beginWorld,stepWorld,boardOrLeave,interact,encodeWorld,getZone}=await import("/prototype/world-engine.mjs");
      const {hadley:w}=await import("/prototype/world-hadley.mjs");
      const {drawStretcher,carePose}=await import("/prototype/world-stretcher-art.mjs");
      const {AID_POST,SACHA,stretcherAction}=await import("/prototype/world-stretcher.mjs");
      const {drawSquad}=await import("/prototype/world-team-art.mjs");
      const {drawMedevac}=await import("/prototype/world-medevac-art.mjs");
      const {boardingFrame,litterOnRamp,drawBoarding}=await import("/prototype/world-boarding-art.mjs");
      const {drawVehicle,loadVehicleArt}=await import("/prototype/world-vehicles.mjs");
      const {loadMarineSprites}=await import("/prototype/marine.mjs");
      const art=loadVehicleArt(),marine=loadMarineSprites();
      await Promise.all([art.apc,art.dropship,...Object.values(marine.legs),...Object.values(marine.torso)].map(im=>im.decode()));
      const board=document.querySelector("canvas");
      const cols=4,cw=398,ch=274,h=213,pad=24,top=97;
      board.width=cw*cols+pad*2;board.height=ch*4+top+pad;
      const g=board.getContext("2d",{willReadFrequently:true});
      g.fillStyle="#091216";g.fillRect(0,0,board.width,board.height);
      g.fillStyle="#a5dcbc";g.font="bold 14px monospace";
      g.fillText("HADLEY    /    GROUPE DE SECOURS    ·    1.43",pad+4,30);
      g.fillStyle="#f1f0df";g.font="bold 32px sans-serif";
      g.fillText("De la stabilisation à la remise au poste de soins",pad+4,69);
      g.textAlign="right";g.fillStyle="#abc1bd";g.font="16px monospace";
      g.fillText("VUES DE CONTRÔLE     /     ÉCHELLES VARIABLES",board.width-30,65);
      const frames=[],hashes=new Set();
      function tick(s,n,input={}){for(let i=0;i<n;i++)stepWorld(w,s,input,1/60);}
      function reach(s,phase){
        for(let i=0;i<400&&s.stretcher.phase!==phase;i++)tick(s,1);
        if(s.stretcher.phase!==phase)throw Error(phase);
      }
      function nearSacha(team=false){
        const s=beginWorld(w);
        if(team)for(let i=0;i<2;i++)interact(w,s);
        const {x,y}=SACHA;
        Object.assign(s.player,{x,y});
        s.squad.members.filter(m=>m.recruited).forEach((m,k)=>Object.assign(m,{x:x-2,y:y-1+k}));
        return s;
      }
      function shot(title,s,scale,focus=s.stretcher,tr=null){
        const before=encodeWorld(s),b=s.stretcher,p=carePose(s);
        const i=frames.length,x=pad+cw*(i%cols)+4,y=top+ch*Math.floor(i/cols),width=cw-8;
        const c={scale,w:width/scale,h:h/scale,x:focus.x-width/scale/2,y:focus.y-h/scale/2};
        g.save();g.translate(x,y);
        g.fillStyle="#142327";g.fillRect(0,0,width,ch-9);
        g.textAlign="left";g.font="bold 16px monospace";g.fillStyle="#e8bd7d";
        g.fillText((i+1).toString().padStart(2,"0"),14,h+32);
        g.font="bold 19px sans-serif";g.fillStyle="#e4ede8";g.fillText(title,52,h+33);
        g.beginPath();g.rect(0,0,width,h);g.clip();
        g.fillStyle="#223338";g.fillRect(0,0,width,h);
        g.fillStyle="#334348";
        for(let j=0;j<width;j+=24)for(let k=0;k<h;k+=24)g.fillRect(j+2,k+2,1.5,1.5);
        g.scale(scale,scale);g.translate(-c.x,-c.y);
        const v=tr?.v??s.vehicles[s.seat];
        if(v)drawVehicle(g,v,art,{time:s.time});
        if(tr)drawBoarding(g,tr,marine);
        if(!tr)drawMedevac(g,s,c);
        drawStretcher(g,s,c,false,tr);
        if(b.carriers.length)drawSquad(g,s,getZone(w,s.zone),c,marine,false,null,null);
        g.restore();
        if(before!==encodeWorld(s))throw Error("Mutation du jeu");
        const pixels=new Uint32Array(g.getImageData(x,y,width,h).data.buffer);
        let hash=0;for(const value of pixels)hash=Math.imul(hash^value,16777619);
        hashes.add(hash);
        frames.push({title,phase:b.phase,scale,progress:p.progress,locks:[p.firstBelt,p.secondBelt],
          handoff:p.handoff,carrier:s.medevac.carrier,transition:tr?.t??null});
      }
      const s=nearSacha();
      shot("Sacha au sol",s,77,{x:SACHA.x,y:SACHA.y-.56});
      stretcherAction(w,s,"start");
      shot("Appuis et poignées",s,78);
      tick(s,64);shot("Couverture thermique",s,78);
      tick(s,58);shot("Sangle de bassin",s,78);
      tick(s,61);shot("Sangle thoracique",s,78);
      tick(s,27);shot("Masque",s,78);
      const team=nearSacha(true);
      stretcherAction(w,team,"start");reach(team,"carry");
      tick(team,48,{x:-1});shot("Deux porteurs",team,49);
      Object.assign(team.player,{x:team.stretcher.x,y:team.stretcher.y});
      stretcherAction(w,team,"manual");tick(team,97);
      shot("Relais manuel",team,78);
      const transport=nearSacha(),v=transport.vehicles.find(a=>a.kind==="apc");
      Object.assign(v,{x:SACHA.x+6.2,y:SACHA.y,heading:Math.PI});
      stretcherAction(w,transport,"start");reach(transport,"carry");
      const ramp=()=>boardingFrame(transport,{x:1000,y:430,w:75,h:60,scale:14});
      ramp();boardOrLeave(w,transport);ramp();tick(transport,16);
      const inbound=ramp(),gate=litterOnRamp(inbound);
      shot("Accès à l’APC",transport,55,{x:gate.x-1.42,y:gate.y},inbound);
      tick(transport,21);
      shot("Franchissement du seuil",transport,63,gate,ramp());
      tick(transport,25);ramp();
      shot("Caisson de bord",transport,77,{x:v.x-2.55,y:v.y});
      boardOrLeave(w,transport);ramp();tick(transport,35);
      const outbound=ramp();
      const drop=litterOnRamp(outbound);
      shot("Débarquement d’urgence",transport,36,{x:drop.x,y:drop.y-1.82},outbound);
      reach(s,"carry");
      for(let i=0;i<540;i++){
        const dx=AID_POST.x-s.player.x,dy=AID_POST.y-s.player.y,d=Math.hypot(dx,dy);
        if(d<.1)break;
        tick(s,1,{x:dx/d,y:dy/d});
      }
      reach(s,"handoff");
      tick(s,74);shot("Arrivée au poste",s,26,{x:AID_POST.x,y:AID_POST.y+.25});
      tick(s,62);shot("Libération du thorax",s,92);
      tick(s,35);shot("Desserrage final",s,92);
      tick(s,1,{x:1});shot("Dépose interrompue",s,92);
      if(s.stretcher.done||s.stretcher.phase!=="carry")throw Error("Interruption ignorée");
      return {png:board.toDataURL(),frames,unique:hashes.size};
    });
    assert.deepEqual(errors,[]);assert.equal(report.unique,16);
    fs.writeFileSync(path.join(target,"secours.png"),Buffer.from(png.split(",")[1],"base64"));
    fs.writeFileSync(path.join(target,"rescue-art.json"),JSON.stringify({browser:browser.version(),...report,errors},null,2));
    console.log("OK",report.unique);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
