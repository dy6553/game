import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {createHarborScene} from '../src/scene.ts';
for(const map of ['snow','moon'] as const)test(`${map} low performance wins over retained high-quality preference`,()=>{
 const engine=new NullEngine(),world=createHarborScene(engine,{map,randomSpawns:false});
 try{
  world.setQuality(true);world.setPerformanceLow(true);
  assert.equal(world.mapArtState()?.quality,'low','low GPU mode must not retain high geometry');
  const low=world.mapArtState();world.setQuality(true);
  assert.deepEqual(world.mapArtState(),low,'reapplied high preference cannot bypass low performance');
  world.setPerformanceLow(false);
  assert.equal(world.mapArtState()?.quality,'high','clearing low restores explicit high preference');
 }finally{world.scene.dispose();engine.dispose();}
});
