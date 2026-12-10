import test from "node:test";
import assert from "node:assert/strict";
import {newChestRewards,validChestRewards,completeBuildRewards,chestChoicePage} from "./chest-choice.mjs";
test("full-build rewards always include a useful score option after the bounded damage bonus",()=>{
  const rewards=newChestRewards();assert.ok(validChestRewards(rewards));
  assert.deepEqual(completeBuildRewards(rewards,true),["reward:heal","reward:credits","reward:damage"]);
  assert.deepEqual(completeBuildRewards(rewards,false),["reward:heal","reward:score","reward:damage"]);
  rewards.damage=10;assert.deepEqual(completeBuildRewards(rewards,false),["reward:heal","reward:score","reward:ammo"]);
  rewards.damage=11;assert.equal(validChestRewards(rewards),false);
});
test("two pages expose all six possible weapon evolutions without rerolling",()=>{
  const ids=["a","b","c","d","e","f"];
  assert.deepEqual([...chestChoicePage(ids,0),...chestChoicePage(ids,1)],ids.map(id=>"evolve:"+id));
});
