import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {createHarborScene} from '../src/scene.ts';

for(const map of ['harbor','factory','snow','moon'] as const)test(`${map} scene wires static map finish into all three settings without gameplay changes`,()=>{
 const engine=new NullEngine(),world=createHarborScene(engine,{map,randomSpawns:false});
 try{
  assert.equal(typeof world.mapWayfindingState,'function','scene must expose the installed visual finish');
  const solids=structuredClone(world.geometry.worldSolids(world.doorState()));
  const lights=world.scene.lights.length,textures=world.scene.textures.length;
  const snapshots=[];
  for(const quality of ['low','medium','high','low'] as const){
   world.setPerformanceLow(quality==='low');world.setQuality(quality==='high');
   const state=world.mapWayfindingState();
   assert.equal(state.quality,quality);
   assert.ok(state.triangles>0,'upgraded map decoration must be present');
   assert.deepEqual(world.geometry.worldSolids(world.doorState()),solids,'physical layout is unchanged');
   assert.equal(world.scene.lights.length,lights,'no dynamic lighting cost is added');
   snapshots.push(state);
  }
  assert.deepEqual(snapshots[0],snapshots[3],'quality switching must return to identical decoration budget');
  // Repeated settings application should neither rebuild geometry nor add resources.
  const meshes=world.scene.meshes.length,materials=world.scene.materials.length;
  for(let i=0;i<10;i++){world.setPerformanceLow(true);world.setQuality(false);}
  assert.equal(world.scene.meshes.length,meshes);assert.equal(world.scene.materials.length,materials);
  assert.equal(world.scene.textures.length,textures);
 }finally{world.scene.dispose();engine.dispose();}
});
