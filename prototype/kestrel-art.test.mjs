import assert from "node:assert/strict";
import test from "node:test";
import {existsSync,readFileSync} from "node:fs";
import {addEnemy,center,create} from "./core.mjs";
import {kestrelFrame,loadKestrelRole} from "./kestrel-art.mjs";

const registry=JSON.parse(readFileSync(new URL("../data/kestrel-sprite-production-v89.json",import.meta.url)));
test("les vingt fiches KESTREL possèdent leurs propres états et vues chargeables",()=>{
  const previous=globalThis.Image;
  globalThis.Image=class {set src(url){assert.ok(existsSync(url),url.href);this.url=url;}};
  try {
    const paths=new Set();
    for (const {gameEntityId} of registry.targetRoles) {
      const bank=loadKestrelRole(gameEntityId);
      assert.equal(Object.keys(bank).length,6);
      assert.equal(bank,loadKestrelRole(gameEntityId));
      for(const facing of ["east","north_east","south_east"]) {
        for(const pose of ["locomotion","attack_telegraph"]) {
          const pathname=bank[facing+"_"+pose].url.pathname;
          assert.ok(pathname.endsWith("/"+gameEntityId+"/"+facing+"/"+pose+"/body_000.png"));
          paths.add(pathname);
        }
      }
    }
    assert.equal(paths.size,120);
  } finally {
    if(previous===undefined) delete globalThis.Image;
    else globalThis.Image=previous;
  }
});

test("l'orientation suit le déplacement et une charge conserve son cap annoncé",()=>{
  const run=create(),pos=center(9,21),enemy=addEnemy(run,"ori_pressure_hunter",pos.x,pos.y);
  const snapshot={...enemy};
  assert.equal(kestrelFrame(enemy,run).flip,true);
  assert.deepEqual(enemy,snapshot);
  enemy.x+=3;enemy.y-=3;
  assert.equal(kestrelFrame(enemy,run).facing,"north_east");
  enemy.chargeWindup=22;enemy.chargeAngle=3*Math.PI/4;
  const tell=kestrelFrame(enemy,run);
  assert.equal(tell.facing,"south_east");assert.equal(tell.flip,true);
  assert.equal(tell.pose,"attack_telegraph");assert.equal(tell.lift,0);
  enemy.chargeWindup=0;enemy.chargeTicks=5;run.p.x=enemy.x+150;
  assert.deepEqual(kestrelFrame(enemy,run),tell);
});
