// node scripts/test_civilian_materials_v151.cjs [capture-folder] [baseline-commit]
// Paired native/zoom captures through drawMarine. Requests stay inside this
// checkout or the selected Git baseline; no player profile or server is used.
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const target=path.resolve(process.argv[2]||path.join(__dirname,"../../scratch/civilian-materials151"));
const base=process.argv[3]||"ef8a237";
assert.match(base,/^[a-f0-9]{7,40}$/);
process.chdir(path.resolve(__dirname,".."));

function unchangedLegSources(){
  const tree=execFileSync("git",["ls-tree","-r",base,"--",
    "assets/characters/nostromo_civilians/v148/legs","assets/characters/nostromo_civilians/v149/legs"],{encoding:"utf8"});
  const entries=tree.trim().split("\n").map(line=>{
    const [meta,file]=line.split("\t");return {path:file,gitBlob:meta.split(" ")[2]};
  });
  assert.equal(entries.length,256,"Expected all eight frames and eight caps of four leg cycles");
  const current=execFileSync("git",["hash-object","--stdin-paths"],{
    input:entries.map(e=>e.path).join("\n")+"\n",encoding:"utf8",
  }).trim().split("\n");
  entries.forEach((entry,i)=>assert.equal(current[i],entry.gitBlob,"Historical leg changed: "+entry.path));
  return entries;
}

(async()=>{
  fs.mkdirSync(target,{recursive:true});
  const legSources=unchangedLegSources(),reports=[],errors=[];
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  try{
    for(const phase of ["before","after"]){
      const folder=path.join(target,phase);fs.mkdirSync(folder,{recursive:true});
      const context=await browser.newContext({deviceScaleFactor:1}),page=await context.newPage(),sources=new Map();
      page.on("pageerror",error=>errors.push({phase,error:String(error)}));
      await page.addInitScript(()=>{
        window.imageQueue=[];
        window.Image=class extends window.Image{constructor(...args){super(...args);window.imageQueue.push(this)}};
      });
      await page.route("**/*",async route=>{
        const url=new URL(route.request().url()),file=url.pathname.slice(1);
        if(url.origin!=="http://localhost:8176")return route.abort();
        if(!file)return route.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><canvas></canvas>'});
        if(!/^(prototype\/[a-z\d_.\/-]+\.mjs|assets\/[a-z\d_.\/-]+\.(png|webp))$/i.test(file)){
          errors.push({phase,error:"Unexpected request: "+file});return route.abort();
        }
        try{
          if(!sources.has(file))sources.set(file,phase==="before"?execFileSync("git",["show",base+":"+file]):fs.readFileSync(file));
          return route.fulfill({contentType:file.endsWith(".mjs")?"text/javascript":file.endsWith(".webp")?"image/webp":"image/png",body:sources.get(file)});
        }catch(error){errors.push({phase,error:String(error)});return route.abort()}
      });
      await page.goto("http://localhost:8176/");
      const result=await page.evaluate(async phase=>{
        const {drawMarine,loadMarineSprites,marineLayers}=await import("/prototype/marine.mjs");
        const views=await import("/prototype/civilian-views.mjs"),art=await import("/prototype/civilian-interactions.mjs");
        const cues=await import("/prototype/civilian-actions.mjs");
        const sprites=loadMarineSprites();
        await Promise.all(window.imageQueue.splice(0).filter(im=>im.getAttribute("src")).map(im=>im.decode()));
        const costumes=["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"];
        const labels=["Dallas","Brett","Parker","Lambert"],caps=["E","SE","S","SO","O","NO","N","NE"];
        const actions=["door","pickup","protect"],times=[0,5,11,18,26,34,41];
        const board=document.querySelector("canvas"),g=board.getContext("2d");
        const native=document.createElement("canvas"),zoom=document.createElement("canvas"),cell=document.createElement("canvas");
        native.width=native.height=72;zoom.width=zoom.height=192;cell.width=196;cell.height=268;
        const ng=native.getContext("2d",{willReadFrequently:true}),zg=zoom.getContext("2d",{willReadFrequently:true}),cg=cell.getContext("2d");
        const warm=document.createElement("canvas").getContext("2d"),rows=[],legRows=[],pause=[],plates={};
        let peakViewBytes=0,peakViewImages=0,peakTints=0,peakInteractionBytes=0,peakInteractionImages=0;
        function requireCheck(condition,message){if(!condition)throw Error(message)}
        function hash(data){let value=2166136261;for(const byte of data)value=Math.imul(value^byte,16777619);return value>>>0}
        function make(costume,cap,kind,age=0){
          const heading=cap*Math.PI/4;
          const run={tick:10,state:"run",crewId:"marine",costumeId:costume,
            weaponId:costume==="nostromo_brett"?"weapon_cattle_prod":"weapon_nostromo_incinerator",enemies:[],
            p:{x:0,y:0,r:11,marineStride:0,marineHeading:heading,marineTravelHeading:heading,
              marineLastStep:-1,marineLastShot:-1,cooldown:0,reload:0,invuln:0}};
          if(kind)requireCheck(cues.recordCivilianInteraction(run,kind,{x:Math.cos(heading)*20,y:Math.sin(heading)*20}),"Missing interaction cue");
          run.tick+=age;return run;
        }
        function bounds(){
          const v=views.civilianViewMetrics(),a=art.civilianInteractionMetrics();
          requireCheck(v.retainedImages<=v.imageLimit&&v.tintSurfaces<=v.tintLimit&&v.retainedDecodedBytesEstimate<=18350080,"Civilian view cache exceeded its bounds");
          requireCheck(a.images<=a.imageLimit&&a.estimatedPixelBytes<=a.byteLimit,"Civilian interaction cache exceeded its bounds");
          peakViewBytes=Math.max(peakViewBytes,v.retainedDecodedBytesEstimate);peakViewImages=Math.max(peakViewImages,v.retainedImages);peakTints=Math.max(peakTints,v.tintSurfaces);
          peakInteractionBytes=Math.max(peakInteractionBytes,a.estimatedPixelBytes);peakInteractionImages=Math.max(peakInteractionImages,a.images);
        }
        async function decoded(run){
          const before=JSON.stringify(run);
          for(let round=0;round<4;round++){
            drawMarine(warm,run,sprites);
            const batch=window.imageQueue.splice(0).filter(im=>im.getAttribute("src"));
            if(!batch.length)break;await Promise.all(batch.map(im=>im.decode()));
          }
          const action=cues.civilianAction(run);
          if(action){
            const loaded=art.warmCivilianInteraction(run.costumeId,action.kind,action.heading);
            requireCheck(loaded?.image.complete&&loaded.image.naturalWidth,"Missing decoded interaction atlas");
          }else{
            const layers=marineLayers(run);
            requireCheck(views.civilianFrame("torso",layers.torso,run.costumeId,layers.torsoAngle),"Missing decoded torso");
            requireCheck(views.civilianFrame("legs",layers.legs,run.costumeId,layers.legAngle),"Missing decoded legs");
          }
          requireCheck(before===JSON.stringify(run),"Warming renderer mutated simulation");bounds();
        }
        function paint(run,reduced=false,paintActor=(ctx)=>drawMarine(ctx,run,sprites,reduced)){
          const before=JSON.stringify(run),action=JSON.stringify(cues.civilianAction(run));
          const render=(ctx,canvas,scale)=>{
            ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#213437";ctx.fillRect(0,0,canvas.width,canvas.height);
            ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(scale,scale);paintActor(ctx);ctx.restore();
            return hash(ctx.getImageData(0,0,canvas.width,canvas.height).data);
          };
          const nativeHash=render(ng,native,1),zoomHash=render(zg,zoom,3);
          requireCheck(before===JSON.stringify(run)&&action===JSON.stringify(cues.civilianAction(run)),"Renderer mutated simulation or cosmetic cue");
          cg.fillStyle="#213437";cg.fillRect(0,0,cell.width,cell.height);cg.drawImage(zoom,2,0);cg.drawImage(native,62,194);
          return {nativeHash,zoomHash};
        }
        function header(title,count){
          board.width=1744;board.height=112+count*270;g.fillStyle="#0a171a";g.fillRect(0,0,board.width,board.height);
          g.textAlign="left";g.fillStyle="#b9e3ce";g.font="600 14px monospace";g.fillText("SURVIE / MATIÈRES CIVILES / V1.51 / "+phase,24,28);
          g.fillStyle="#e3ece7";g.font="600 25px system-ui";g.fillText(title,24,64);
          g.font="13px monospace";g.textAlign="center";caps.forEach((name,i)=>g.fillText(name,160+i*198+98,96));
        }
        function label(text,row){
          g.textAlign="left";g.fillStyle="#d8e6de";g.font="600 16px system-ui";g.fillText(text,18,190+row*270);
          g.font="12px monospace";g.fillText("×3 / natif",18,212+row*270);
        }
        header("Quatre tenues · huit vues · buste et arme séparés",4);
        for(let costumeIndex=0;costumeIndex<4;costumeIndex++){
          label(labels[costumeIndex],costumeIndex);
          for(let cap=0;cap<8;cap++){
            const run=make(costumes[costumeIndex],cap);await decoded(run);
            const pixels=paint(run);g.drawImage(cell,160+cap*198,112+costumeIndex*270);
            run.paused=true;requireCheck(JSON.stringify(paint(run))===JSON.stringify(paint(run)),"Paused torso drifted");
            pause.push({costume:run.costumeId,cap,kind:"torso"});rows.push({kind:"torso",costume:run.costumeId,cap,...pixels});
          }
        }
        plates.torsos=board.toDataURL();
        for(let costumeIndex=0;costumeIndex<4;costumeIndex++)for(const kind of actions){
          header(labels[costumeIndex]+" · "+({door:"Commande portative ORI",pickup:"Cartouche ORI",protect:"Protection de la tête"})[kind],7);
          for(let frame=0;frame<7;frame++){
            label("Geste "+(frame+1)+" / 7",frame);
            for(let cap=0;cap<8;cap++){
              const run=make(costumes[costumeIndex],cap,kind,times[frame]);await decoded(run);
              requireCheck(cues.civilianAction(run)?.frame===frame,"Incorrect interaction stage");
              const pixels=paint(run);g.drawImage(cell,160+cap*198,112+frame*270);
              if(frame===3){
                run.paused=true;requireCheck(JSON.stringify(paint(run))===JSON.stringify(pixels),"Paused interaction drifted");
                requireCheck(JSON.stringify(paint(run,true))===JSON.stringify(pixels),"Reduced effects changed the fixed middle stage");
                pause.push({costume:run.costumeId,cap,kind});
              }
              rows.push({kind,costume:run.costumeId,cap,frame,...pixels});
            }
          }
          plates[costumes[costumeIndex]+"-"+kind]=board.toDataURL();
        }
        // The leg geometry and its tint path must render exactly as the baseline.
        const uniform={cloth:"#bbc0ac",trousers:"#7b8276"};
        for(const motion of ["walk","strafe_left","strafe_right","backward"])for(let frame=0;frame<8;frame++)for(let cap=0;cap<8;cap++){
          const pose=motion+"_"+frame,run=make(costumes[0],cap);
          const draw=ctx=>requireCheck(views.drawCivilianPart(ctx,cap*Math.PI/4,56,0,"legs",pose,costumes[0],uniform,()=>{throw Error("Leg drew a weapon")}),"Missing leg artwork");
          for(let round=0;round<4;round++){
            views.civilianFrame("legs",pose,costumes[0],cap*Math.PI/4);
            const batch=window.imageQueue.splice(0).filter(im=>im.getAttribute("src"));
            if(!batch.length)break;await Promise.all(batch.map(im=>im.decode()));
          }
          legRows.push({pose,cap,...paint(run,false,draw)});bounds();
        }
        const metrics={views:views.civilianViewMetrics(),interactions:art.civilianInteractionMetrics(),
          peaks:{viewBytes:peakViewBytes,viewImages:peakViewImages,tintSurfaces:peakTints,interactionBytes:peakInteractionBytes,interactionImages:peakInteractionImages}};
        requireCheck(peakViewImages===metrics.views.imageLimit&&peakTints===metrics.views.tintLimit&&peakInteractionImages===metrics.interactions.imageLimit,"Matrix did not exercise cache eviction");
        views.clearCivilianViews();art.clearCivilianInteractions();
        requireCheck(views.civilianViewMetrics().retainedDecodedBytesEstimate===0&&art.civilianInteractionMetrics().estimatedPixelBytes===0,"Caches did not clear");
        return {plates,rows,legRows,pause,metrics};
      },phase);
      assert.equal(result.rows.filter(row=>row.kind==="torso").length,32);
      assert.equal(result.rows.filter(row=>row.kind!=="torso").length,672);
      assert.equal(result.legRows.length,256);assert.equal(result.pause.length,128);
      for(const [name,png] of Object.entries(result.plates))fs.writeFileSync(path.join(folder,name+".png"),Buffer.from(png.split(",")[1],"base64"));
      const {plates,...report}=result;reports.push({phase,...report});await context.close();
    }
    const differences={};
    for(const [kind,select] of [["torsos",row=>row.kind==="torso"],["interactions",row=>row.kind!=="torso"]]){
      const before=reports[0].rows.filter(select),after=reports[1].rows.filter(select);
      const identity=({nativeHash,zoomHash,...id})=>id;
      for(let i=0;i<before.length;i++)assert.deepEqual(identity(after[i]),identity(before[i]));
      const nativeChanged=after.filter((row,i)=>row.nativeHash!==before[i].nativeHash).length;
      const zoomChanged=after.filter((row,i)=>row.zoomHash!==before[i].zoomHash).length;
      assert.ok(zoomChanged>0,"No visible material change in zoomed "+kind);
      differences[kind]={pairs:after.length,nativeChanged,zoomChanged,allCellsMustDiffer:false};
    }
    assert.deepEqual(reports[1].legRows,reports[0].legRows,"Leg rendering changed");
    assert.deepEqual(reports[1].pause,reports[0].pause);assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(target,"civilian-materials.json"),JSON.stringify({browser:browser.version(),base,
      scope:"Actual drawMarine renders at native size and ×3: 32 torso views and 672 interaction stages, deterministic pause, unchanged simulation and leg sources/renders, bounded retained caches. Soft material changes may round away in individual native cells. No physical-device performance, browser/GPU memory or artistic 1:1 approval claim.",
      differences,legSources,reports,errors},null,2)+"\n");
    console.log("PASS 32 torso pairs, 672 interaction pairs, 256 unchanged leg pairs, 128 pause cases per phase, bounded caches",JSON.stringify(differences));
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
