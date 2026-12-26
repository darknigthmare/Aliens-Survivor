import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FILM_SECTORS} from "./film-sectors.mjs";
import {FILM_LAYOUTS} from "./film-layouts.mjs";
import {filmSectorArt,filmSectorDef,drawFilmTile,drawFilmProp,drawFilmSector} from "./film-sector-art.mjs";
import {drawFloorZones} from "./outpost-fixtures.mjs";
import {drawRails} from "./outpost-structure.mjs";
import {drawM577Layers} from "./m577-viewer.mjs";
import {drawConvoyApc,drawCommonCrate,drawAlertGrille,drawTracer,drawHostileShot} from "./survival-art.mjs";

function record(draw) {
  const calls=[];
  let depth=0;
  const ctx=new Proxy({},{
    get(target,key){
      return (...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0,"unbalanced restore");
        for(const v of args)if(typeof v==="number")assert.ok(Number.isFinite(v),key);
        calls.push([key,...args]);
      };
    },
    set(target,key,value){calls.push([key,value]);return true}
  });
  draw(ctx);
  assert.equal(depth,0,"balanced canvas state");
  return calls;
}
const only=(calls,method)=>calls.filter(([name])=>name===method).map(([, ...args])=>args);
const sheet={complete:true,naturalWidth:512,naturalHeight:512};

test("six film loads use real PNG exports, reuse shared sheets and distinguish the two tanks",()=>{
  const previous=globalThis.Image;
  const loads=[];
  try {
    globalThis.Image=class{
      set src(url){
        const png=readFileSync(url);
        assert.equal(png.toString("ascii",1,4),"PNG");
        this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);
        this.complete=true;this.path=url.pathname;
        loads.push(this);
      }
    };
    const hangar={modular:{deck_plate:{...sheet},deck_grate:{...sheet}}};
    const art={};
    for(const [id,def] of Object.entries(FILM_SECTORS)){
      const a=art[def.film]=filmSectorArt(def,hangar);
      if(def.film==="F79")assert.equal(loads.length,3,"only the three Nostromo props on first visit");
      assert.equal(filmSectorArt(filmSectorDef(id,{revision:3}),hangar),a);
      assert.deepEqual(a.terrain,[...new Set([a.floor,a.strip,a.wall])]);
      for(const [name,img] of Object.entries(a.props)){
        const calls=record(c=>drawFilmProp(c,name,3,7,def.palette,8,a.props));
        const [blit]=only(calls,"drawImage");
        assert.equal(blit[0],img,name);
        assert.deepEqual(only(calls,"translate")[0],[112,240]);
        if(name==="pod"){
          assert.ok(blit[4]<=img.naturalHeight);
          assert.equal(blit[3]/blit[4],blit[7]/blit[8]);
        }else assert.ok(Math.abs(blit[3]/blit[4]-img.naturalWidth/img.naturalHeight)<1e-8,name);
      }
    }
    assert.equal(loads.length,new Set(loads.map(i=>i.path)).size);
    assert.equal(art.F79.props.console,art.F24.props.console);
    assert.match(art.F97.props.tank.path,/auriga_vat\.png$/);
    assert.match(art.F24.props.tank.path,/expedition\/props\/tank\.png$/);
    assert.equal(art.C17.props.urn,undefined);
    assert.ok(art.P12.props.urn);
  }finally{
    if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;
  }
});

test("19 prop families remain visible during load and reduced effects freeze each revision",()=>{
  const kinds=new Set();
  for(const [id,film] of Object.entries(FILM_SECTORS)){
    for(const revision of [1,2,3]){
      const sector={revision,modules:Object.keys(film.modules)};
      const def=filmSectorDef(id,sector);
      sector.modules=Object.keys(def.modules);
      const placements=[...def.props,...Object.values(def.modules).flatMap(m=>m.props??[])];
      for(const [kind,x,y] of placements){
        kinds.add(kind);
        const calls=record(c=>drawFilmProp(c,kind,x,y,def.palette,4));
        assert.ok(calls.some(([m])=>["fillRect","stroke","fill"].includes(m)),id+" "+kind);
      }
      const render=(tick,reduced)=>record(c=>drawFilmSector(c,def,sector,tick,false,reduced));
      const stable=render(1,true);
      assert.deepEqual(only(stable,"translate"),placements.map(([,x,y])=>[(x+.5)*32,(y+.5)*32]));
      assert.deepEqual(stable,render(45,true));
    }
  }
  assert.equal(kinds.size,19);
  const plume=tick=>record(c=>drawFilmProp(c,"steam",0,0,FILM_SECTORS.mission_survival_f79.palette,tick));
  assert.notDeepEqual(plume(1),plume(45));
});

test("film terrain is anchored to world UVs and rims never wrap between rows",()=>{
  const grid=new Uint8Array(24).fill(1),def=FILM_SECTORS.mission_survival_f79;
  const art={floor:{...sheet},strip:{...sheet},wall:{...sheet}};
  const tile=(x,y)=>record(c=>drawFilmTile(c,grid,6,x,y,def,art));
  assert.deepEqual(only(tile(3,2),"drawImage"),[[art.strip,384,256,128,128,96,64,32,32]]);
  assert.deepEqual(only(tile(4,2),"drawImage"),[[art.floor,0,256,128,128,128,64,32,32]]);
  grid.fill(0);grid[5]=1;
  assert.deepEqual(only(tile(0,1),"fillRect"),[[0,32,32,32]]);
  grid[7]=1;
  assert.deepEqual(only(tile(0,1),"fillRect"),[[0,32,32,32],[30,32,2,32]]);
});

test("wet, hot and cooled materials and rail segments follow the current film layout",()=>{
  for(const site of [...Object.values(FILM_LAYOUTS),{}]){
    const zones=[...site.flood??[],...site.coolant??[],...site.heat??[]];
    const floors=record(c=>drawFloorZones(c,{},site));
    assert.deepEqual(only(floors,"fillRect"),zones.map(z=>[z.x*32,z.y*32,z.w*32,z.h*32]));
    for(const {from,to} of site.rails??[]){
      const rails=record(c=>drawRails(c,[{from,to}],sheet));
      const dx=to.x-from.x,dy=to.y-from.y;
      assert.deepEqual(only(rails,"translate"),[[from.x,from.y]]);
      assert.deepEqual(only(rails,"rotate"),[[Math.atan2(dy,dx)]]);
      assert.equal(only(rails,"drawImage").length,Math.ceil(Math.hypot(dx,dy)/54));
    }
  }
});

test("convoy and inspector share the same east hull, turret pivot and boarding cue",()=>{
  const art={hull:{...sheet,naturalHeight:256},turret:{...sheet,naturalWidth:256,naturalHeight:256}};
  const hull=record(c=>drawM577Layers(c,art,"hull"));
  const turret=record(c=>drawM577Layers(c,art,"turret",.4));
  assert.deepEqual(only(hull,"drawImage"),[[art.hull,0,0]]);
  assert.deepEqual(only(turret,"drawImage"),[[art.turret,-128,-128]]);
  assert.deepEqual(only(turret,"translate"),[[112,128]]);
  assert.deepEqual(only(turret,"rotate"),[[.4]]);
  const convoy=record(c=>drawConvoyApc(c,{x:93,y:46},true,art));
  assert.deepEqual(only(convoy,"translate"),[[93,46],[0,-25],[112,128]]);
  assert.deepEqual(only(convoy,"drawImage"),[[art.hull,0,0],[art.turret,-128,-128]]);
  assert.equal(only(convoy,"fillText")[0][0],"EMBARQUEZ");
  const fallback=record(c=>drawConvoyApc(c,{x:0,y:0},false,{hull:art.hull}));
  assert.equal(only(fallback,"drawImage").length,0);
  assert.equal(only(fallback,"fillText")[0][0],"APC");
});

test("grille and crates stay fixed with reduced effects and retain distinct signals",()=>{
  const crate=(kind,tick,reduced=true)=>record(c=>drawCommonCrate(c,Object.freeze({kind,x:10,y:15}),tick,reduced));
  const alert=(tick,reduced=true,progress=.5)=>record(c=>drawAlertGrille(c,sheet,50,45,progress,tick,reduced));
  assert.deepEqual(crate("heal",0),crate("heal",8));
  assert.notDeepEqual(crate("heal",8),crate("magnet",8));
  assert.notDeepEqual(crate("magnet",0,false),crate("magnet",8,false));
  assert.deepEqual(alert(0),alert(20));
  assert.notDeepEqual(alert(0),alert(0,true,.9));
  assert.notDeepEqual(alert(0,false),alert(20,false));
});

test("friendly tracers and four hostile projectiles rotate around their actual shot position",()=>{
  const outputs=new Set();
  for(const kind of [undefined,"kinetic","spore","scrap","gland_acid"]){
    const shot=Object.freeze({kind,x:31,y:9,vx:0,vy:-40});
    const render=reduced=>record(c=>(kind?drawHostileShot:drawTracer)(c,shot,reduced));
    const calls=render(false);
    assert.deepEqual(only(calls,"translate"),[[31,9]]);
    assert.equal(only(calls,"rotate")[0][0],-Math.PI/2);
    if(!kind||kind==="kinetic"||kind==="gland_acid")assert.notDeepEqual(calls,render(true));
    outputs.add(JSON.stringify(calls));
  }
  assert.equal(outputs.size,5);
});
