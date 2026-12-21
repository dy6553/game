import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {createWorld} from '../src/world.ts';
import {createMapWayfinding,mapWayfindingPlan} from '../src/map-wayfinding.ts';
import {snowEntryGalleries} from '../src/igloo-layout.ts';
import {moonExteriorAirlocks} from '../src/moon-layout.ts';

for(const map of ['harbor','factory','snow','moon'] as const)test(`${map}: decorative wayfinding uses bounded static batches and preserves essential cues across profiles`,()=>{
 const engine=new NullEngine(),scene=new Scene(engine),world=createWorld(map),before=structuredClone(world.worldSolids());
 const plan=mapWayfindingPlan(map,world),art=createMapWayfinding(scene,map,world);
 try{
  assert.equal(plan.length,{harbor:6,factory:4,snow:6,moon:8}[map]);
  assert.ok(plan.length<=16);assert.equal(new Set(plan.map(p=>p.id)).size,plan.length);
  assert.ok(plan.every(p=>[-1,1].includes(p.front)&&p.width>=2.8&&Number.isFinite(p.height)));
  const essentials=scene.meshes.filter(m=>m.metadata?.essential),positions=essentials.map(m=>[...m.getVerticesData('position')!]);
  const stats=[];
  for(const quality of ['low','medium','high','low'] as const){
   art.setQuality(quality);stats.push(art.stats());
   assert.ok(essentials.every(m=>m.isEnabled()));
   assert.deepEqual(essentials.map(m=>[...m.getVerticesData('position')!]),positions);
   assert.equal(scene.meshes.length,4);assert.equal(scene.materials.length,2);assert.equal(scene.textures.length,1);
   assert.ok(scene.meshes.every(m=>!m.isPickable&&!m.checkCollisions&&m.applyFog&&!m.receiveShadows&&m.isWorldMatrixFrozen));
   assert.equal(scene.lights.length,0);assert.deepEqual(world.worldSolids(),before);
  }
  assert.equal(stats[0]!.meshes,2);assert.equal(stats[1]!.meshes,3);assert.equal(stats[2]!.meshes,4);
  assert.ok(stats[0]!.triangles<stats[1]!.triangles&&stats[1]!.triangles<stats[2]!.triangles);
  assert.ok(stats[2]!.triangles<=2500);assert.equal(stats[0]!.textureBytes,98304);assert.deepEqual(stats[0],stats[3]);
  const labels=scene.getMeshByName('map-wayfinding-labels')!,xyz=labels.getVerticesData('position')!,uv=labels.getVerticesData('uv')!;
  for(let i=0;i<plan.length;i++){
   const e=plan[i]!;
   assert.equal(Math.sign(xyz[i*12+3]!-xyz[i*12]!),-e.front,'outside-facing text uses consistent left-to-right orientation');
   assert.ok(uv[i*8]!<uv[i*8+2]!);
   assert.ok(Math.abs(xyz[i*12+2]!-e.z)<.5);
  }
  if(map==='snow')for(const e of plan)assert.ok(snowEntryGalleries.some(g=>g.x===e.x&&g.end===Math.abs(e.z)));
  if(map==='moon')for(const e of plan)assert.ok(moonExteriorAirlocks.some(d=>d.id===e.id&&d.x===e.x&&d.z===e.z));
  console.log(map,stats.slice(0,3));
  art.dispose();art.dispose();assert.equal(scene.meshes.length,0);assert.equal(scene.materials.length,0);assert.equal(scene.textures.length,0);
 }finally{scene.dispose();engine.dispose();}
});
