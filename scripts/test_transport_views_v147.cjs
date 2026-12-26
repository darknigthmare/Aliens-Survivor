// node scripts/test_transport_views_v147.cjs <output> [base-commit]
// Paired native and inspection plates. Source photos never enter these renders.
const {chromium}=require("playwright");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2],base=process.argv[3];
assert.ok(target);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(target,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
 const errors=[],reports=[];
 try{
  const page=await browser.newPage();page.on("pageerror",e=>errors.push(String(e)));
  await page.route("**/*",r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!=="http://localhost:8176")return r.abort();
   if(!file)return r.fulfill({contentType:"text/html",body:'<!doctype html><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d-]+\.mjs|assets\/[a-z\d_\/-]+\.(png|webp))$/i.test(file))return r.abort();
   const contentType=file.endsWith(".mjs")?"text/javascript":file.endsWith(".png")?"image/png":"image/webp";
   if(base&&file.startsWith("prototype/"))return r.fulfill({contentType,body:execFileSync("git",["show",base+":"+file])});
   return r.fulfill({contentType,path:file});
  });
  await page.goto("http://localhost:8176/");
  for(const detail of [false,true]){
   const {png,...report}=await page.evaluate(async detail=>{
    const {drawVehicle,loadVehicleArt,makeVehicle}=await import('/prototype/world-vehicles.mjs');
    const art=loadVehicleArt();await Promise.all([art.apc,art.dropship].map(im=>im.decode()));
    const views=Object.values(art.transportViews??{}).flatMap(bank=>Object.values(bank));
    for(const im of views)im.src=im.dataset.poseSrc;await Promise.all(views.map(im=>im.decode()));
    if(!art.dropshipShadow)throw Error("Source shadow not decoded");
    const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    const cols=['E','SE','S','SO','O','NO','N','NE'],left=190,top=110,cw=detail?330:220,ch=detail?330:210;
    canvas.width=left+cols.length*cw+20;canvas.height=top+4*ch+36;
    g.fillStyle='#0b1518';g.fillRect(0,0,canvas.width,canvas.height);
    g.fillStyle='#c0e0cb';g.font='600 13px monospace';g.fillText('HADLEY / TRANSPORTS · V1.47',24,28);
    g.fillStyle='#e3ece6';g.font='bold 27px system-ui';g.fillText(detail?'Coques, arrimages et réacteurs':'APC et Cheyenne aux échelles du jeu',24,65);
    g.font='13px monospace';g.textAlign='center';cols.forEach((v,i)=>g.fillText(v,left+(i+.5)*cw,94));
    const rows=[['APC','apc',false,false],['APC · tir','apc',false,true],['Cheyenne · posé','dropship',false,false],['Cheyenne · vol','dropship',true,false]],snapshots=[];
    for(const [j,[label,kind,airborne,fire]] of rows.entries())for(let i=0;i<8;i++){
     const x=left+i*cw,y=top+j*ch,cx=x+cw/2,cy=y+ch/2;
     g.fillStyle='#253438';g.fillRect(x+1,y+1,cw-2,ch-2);
     if(i===0){g.textAlign='left';g.fillStyle='#e6ece5';g.font='bold 16px system-ui';g.fillText(label,24,cy-5);g.font='12px monospace';g.fillStyle='#a4c6b8';g.fillText(detail?'Zoom de contrôle':airborne?'2,7 px/m':'7 px/m',24,cy+18)}
     const scale=detail?(kind==='apc'?26:9.4):(airborne?2.7:7);
     const v=makeVehicle({kind,x:0,y:0,zone:'lv426',heading:i*Math.PI/4});v.airborne=airborne;v.flash=fire?.095:0;
     const saved=JSON.stringify(v);
     g.save();g.beginPath();g.rect(x+2,y+2,cw-4,ch-4);g.clip();g.translate(cx,cy);g.scale(scale,scale);
     drawVehicle(g,v,art,{time:37,reduced:true});g.restore();
     if(saved!==JSON.stringify(v))throw Error('Mutated vehicle state');
     const a=g.getImageData(x+2,y+2,cw-4,ch-4).data;let hash=0;
     for(let p=0;p<a.length;p++)hash=Math.imul(hash^a[p],16777619);
     snapshots.push({kind,airborne,fire,heading:i,scale,hash,unchanged:true});
    }
    g.textAlign='left';g.font='12px monospace';g.fillStyle='#a5c1b6';g.fillText('16 vues indépendantes de volumes 3D · pivot de sol commun · cadrage identique avant/après',24,canvas.height-12);
    return {snapshots,decodedObliqueViews:views.length,png:canvas.toDataURL()};
   },detail);
   if(!base)assert.equal(report.decodedObliqueViews,16);assert.equal(report.snapshots.length,32);assert.ok(report.snapshots.every(r=>r.unchanged));
   const filename=detail?'transports-detail.png':'transports-native.png';
   fs.writeFileSync(path.join(target,filename),Buffer.from(png.split(',')[1],'base64'));reports.push({file:filename,...report});
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(target,'transports.json'),JSON.stringify({browser:browser.version(),base:base||null,reports,errors},null,2));
  console.log('PASS',reports.reduce((n,r)=>n+r.snapshots.length,0),'views, unchanged state');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
