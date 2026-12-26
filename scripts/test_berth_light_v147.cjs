// node scripts/test_berth_light_v147.cjs <output> [baseline-commit]
// The same fittings at eight headings, standard and reduced detail.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=u.pathname.slice(1);
  if(u.origin!=='http://localhost:8176')return r.abort();
  if(!file)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
  if(!/^prototype\/[a-z\d-]+\.mjs$/i.test(file))return r.abort();
  return base?r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show',base+':'+file])}):r.fulfill({path:file,contentType:'text/javascript'});
 });
 await page.goto('http://localhost:8176/');
 const {png,...data}=await page.evaluate(async()=>{
  const {drawHabitatFitting}=await import('/prototype/world-nostromo-art.mjs');
  const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=1660;canvas.height=600;
  g.fillStyle='#0c191c';g.fillRect(0,0,1660,600);
  g.fillStyle='#bfdecb';g.font='600 14px monospace';g.fillText('NOSTROMO  /  LUMIÈRE ET ACRYLIQUE  /  V1.47',24,28);
  g.fillStyle='#e7ede5';g.font='600 28px system-ui';g.fillText('Couvercles relevés · huit directions',24,66);
  const names=['E','SE','S','SO','O','NO','N','NE'],records=[];
  g.textAlign='center';g.font='14px monospace';g.fillStyle='#bfd9c9';
  names.forEach((s,i)=>g.fillText(s,220+(i+.5)*178,103));
  for(let row=0;row<2;row++){
   const top=117+row*218;g.textAlign='left';g.font='600 17px system-ui';g.fillStyle='#e3ece1';
   g.fillText(row?'Effets réduits':'Standard',24,top+95);g.font='13px monospace';g.fillText('45 px / m',24,top+117);
   for(let i=0;i<8;i++){
    const left=220+i*178;g.fillStyle='#88978a';g.fillRect(left+1,top+1,176,216);
    g.save();g.beginPath();g.rect(left+1,top+1,176,216);g.clip();
    g.translate(left+89,top+116);g.scale(45,45);
    const p={x:0,y:0,heading:i*Math.PI/4,model:'nostromo-berth'},before=JSON.stringify(p);
    drawHabitatFitting(g,p,!!row);g.restore();const assertUnchanged=before===JSON.stringify(p);
    const pixels=g.getImageData(left+1,top+1,176,216).data;let hash=0;
    for(const v of pixels)hash=Math.imul(hash^v,16777619);
    records.push({heading:i,reduced:!!row,hash,unchanged:assertUnchanged});
   }
  }
  g.textAlign='left';g.font='13px monospace';g.fillStyle='#b8cdbf';
  g.fillText('Reflets, charnières et ombres en projection. Condensation retirée en mode réduit. Adaptation de rendu.',24,583);
  return{records,png:canvas.toDataURL()};
 });
 assert.equal(data.records.length,16);assert.ok(data.records.every(x=>x.unchanged));
 assert.equal(new Set(data.records.filter(x=>!x.reduced).map(x=>x.hash)).size,8);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(out,'berth-light.png'),Buffer.from(png.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'berth-light.json'),JSON.stringify({browser:browser.version(),base:base||null,...data,errors},null,2));
 console.log('PASS 16 fittings',out);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;})
