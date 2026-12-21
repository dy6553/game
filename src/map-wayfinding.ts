import type {Scene} from '@babylonjs/core/scene.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js';
import '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js';
import {Texture} from '@babylonjs/core/Materials/Textures/texture.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';
import {Matrix,Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector.js';
import type {MapId} from './maps.ts';
import type {World} from './world.ts';
import {buildingLandmarks} from './wayfinding.ts';
import {snowEntryGalleries} from './igloo-layout.ts';
import {moonExteriorAirlocks} from './moon-layout.ts';

export type WayfindingQuality='low'|'medium'|'high';
export type MapEntry={id:string;code:string;label:string;color:string;x:number;z:number;front:number;width:number;height:number};
/** Entrance coordinates come from gameplay geometry, never an approximate building centre. */
export function mapWayfindingPlan(map:MapId,world:World):readonly MapEntry[]{
 const landmarks=buildingLandmarks(world);
 if(map==='snow')return snowEntryGalleries.flatMap(g=>[-1,1].map(front=>{
  const l=landmarks.find(l=>l.id===g.room)!;
  return {id:g.room+'-'+front,code:l.code,label:l.code+' IN',color:l.color,x:g.x,z:front*g.end,front,width:(g.radius-.5)*2,height:g.height};
 }));
 if(map==='moon')return moonExteriorAirlocks.map(d=>{
  const l=landmarks.find(l=>d.id.startsWith(l.id+' exterior hatch'))!;
  const b=world.BUILDINGS.find(b=>b.id===l.id)!;
  return {id:d.id,code:l.code,label:l.code+' O2',color:l.color,x:d.x,z:d.z,front:Math.sign(d.z-b.z),width:d.width,height:d.yMax!};
 });
 return landmarks.map(l=>{
  const b=world.BUILDINGS.find(b=>b.id===l.id)!,d=world.doorRect(b);
  return {id:l.id,code:l.code,label:l.code+' IN',color:l.color,x:d.x,z:d.z,front:b.z<0?1:-1,width:d.width,height:d.yMax!};
 });
}
// Small bitmap atlas: deterministic on mobile, no canvas/font/network dependency.
const GLYPHS:Record<string,string>={
 A:'01110100011000111111100011000110001',F:'11111100001000011110100001000010000',
 L:'10000100001000010000100001000011111',S:'01111100001000001110000010000111110',
 I:'11111001000010000100001000010011111',N:'10001110011010110011100011000110001',
 O:'01110100011000110001100011000101110',
 '0':'01110100011001110101110011000101110','1':'00100011000010000100001000010001110',
 '2':'01110100010000100010001000100011111','3':'11110000010000101110000010000111110',
 '4':'00010001100101010010111110001000010','5':'11111100001000011110000010000111110',
 '6':'01110100001000011110100011000101110','7':'11111000010001000100010000100001000',
 '8':'01110100011000101110100011000101110','9':'01110100011000101111000010000101110',
};
type Batch={positions:number[];normals:number[];indices:number[];colors:number[];uvs:number[]};
const batch=():Batch=>({positions:[],normals:[],indices:[],colors:[],uvs:[]});
function append(b:Batch,v:VertexData,hex:string){
 const offset=b.positions.length/3,c=Color3.FromHexString(hex);
 b.positions.push(...v.positions!);b.normals.push(...v.normals!);b.uvs.push(...v.uvs!);
 for(let i=0;i<v.positions!.length/3;i++)b.colors.push(c.r,c.g,c.b,1);
 for(const index of v.indices!)b.indices.push(index+offset);
}
function box(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,color:string,angle=0){
 const v=VertexData.CreateBox({width:w,height:h,depth:d});
 v.transform(Matrix.Compose(Vector3.One(),Quaternion.RotationAxis(Vector3.Up(),angle),new Vector3(x,y,z)));append(b,v,color);
}
export function createMapWayfinding(scene:Scene,map:MapId,world:World){
 const entries=mapWayfindingPlan(map,world),essentials=batch(),detail=batch(),fine=batch(),boards=batch();
 const atlasWidth=512,atlasHeight=64,tileWidth=64,tileHeight=32;
 if(entries.length>16)throw new Error('Map entrance atlas capacity exceeded');
 const pixels=new Uint8Array(atlasWidth*atlasHeight*3);
 // Atlas is opaque. It adds no alpha sorting, transparency overdraw or dynamic lights.
 for(let i=0;i<pixels.length;i+=3){pixels[i]=12;pixels[i+1]=28;pixels[i+2]=37;}
 entries.forEach((e,index)=>{
  const tx=index%8*tileWidth,ty=Math.floor(index/8)*tileHeight;
  for(let k=0;k<e.label.length;k++){
   const glyph=GLYPHS[e.label[k]!]??'0'.repeat(35);
   for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(glyph[y*5+x]==='1')for(let sy=0;sy<2;sy++){
    const px=tx+4+k*9+x,py=ty+8+y*2+sy,at=((atlasHeight-1-py)*atlasWidth+px)*3;
    pixels[at]=225;pixels[at+1]=242;pixels[at+2]=242;
   }
  }
  const z=e.z+e.front*.38,edge=e.width/2+.12;
  // Slim edges frame the actual opening without covering it or introducing cover.
  for(const side of [-1,1])box(essentials,e.x+side*edge,.72,z,.12,1.44,.055,e.color);
  box(essentials,e.x,.035,z,e.width,.025,.16,e.color);
  // A short pair of floor chevrons points INTO the entrance, not through other walls.
  for(const distance of [1.1,2])for(const side of [-1,1])
   box(essentials,e.x+side*.23,.045,z+e.front*distance,.1,.025,.65,e.color,side*e.front*Math.PI/4);
  box(essentials,e.x,e.height+.26,z,2.5,.62,.07,'#122a34');
  box(essentials,e.x-1.19,e.height+.26,z+e.front*.045,.08,.51,.03,e.color);
  const v=new VertexData(),left=e.x-1.1,right=e.x+1.1,lo=e.height+.04,hi=e.height+.48;
  // Swap X on north-facing plates to keep text readable from the outside.
  const a=e.front>0?right:left,b=e.front>0?left:right;
  v.positions=[a,lo,z+e.front*.045,b,lo,z+e.front*.045,b,hi,z+e.front*.045,a,hi,z+e.front*.045];
  v.normals=[0,0,e.front,0,0,e.front,0,0,e.front,0,0,e.front];v.indices=[0,1,2,0,2,3];
  const u=tx/atlasWidth,U=(tx+tileWidth)/atlasWidth,V=1-ty/atlasHeight,vv=1-(ty+tileHeight)/atlasHeight;
  v.uvs=[u,vv,U,vv,U,V,u,V];append(boards,v,'#ffffff');
  // Optional inlays sit on the opaque essential plate, never alongside an open doorway.
  for(const side of [-1,1]){
   box(detail,e.x+side*1.13,e.height+.26,z+e.front*.044,.035,.42,.012,'#93abb1');
   for(const offset of [-.13,0,.13])box(fine,e.x+side*1.2,e.height+.26+offset,z+e.front*.062,.055,.025,.012,'#d7e3df');
  }
  box(detail,e.x,e.height+.54,z+e.front*.042,2.32,.035,.012,map==='factory'?'#d5a75a':map==='harbor'?'#a39479':'#93abb1');
 });
 // Native city/factory facade cornices: change architecture rhythm without changing cover.
 if(map==='harbor'||map==='factory')for(const b of world.BUILDINGS){
  const front=b.z<0?1:-1,z=b.z+front*(b.depth/2+.035),tone=map==='factory'?'#a59673':'#a9b5b7';
  box(detail,b.x,b.height-.4,z,b.width,.15,.07,tone);
  for(const side of [-1,1])box(fine,b.x+side*(b.width/2-.3),b.height/2,z,.09,b.height-.8,.04,tone);
 }
 const surface=new StandardMaterial('map-wayfinding-surface',scene);
 surface.diffuseColor=Color3.White();surface.emissiveColor=new Color3(.32,.32,.32);surface.specularColor=Color3.Black();surface.maxSimultaneousLights=1;
 const signMaterial=new StandardMaterial('map-wayfinding-labels',scene);
 signMaterial.disableLighting=true;signMaterial.emissiveColor=Color3.White();signMaterial.backFaceCulling=false;
 const texture=RawTexture.CreateRGBTexture(pixels,atlasWidth,atlasHeight,scene,false,false,Texture.NEAREST_SAMPLINGMODE);
 texture.name='map-wayfinding-atlas';signMaterial.diffuseTexture=texture;signMaterial.emissiveTexture=texture;
 function mesh(name:string,b:Batch,material:StandardMaterial){
  const m=new Mesh(name,scene),data=new VertexData();Object.assign(data,b);data.applyToMesh(m);m.material=material;
  m.isPickable=false;m.checkCollisions=false;m.receiveShadows=false;m.applyFog=true;m.freezeWorldMatrix();
  m.metadata={mapWayfinding:true,essential:name.includes('essential')||name.includes('labels')};return m;
 }
 const meshes=[mesh('map-wayfinding-essential',essentials,surface),mesh('map-wayfinding-labels',boards,signMaterial),mesh('map-wayfinding-medium',detail,surface),mesh('map-wayfinding-high',fine,surface)];
 let quality:WayfindingQuality|undefined,disposed=false;
 function setQuality(value:WayfindingQuality){if(disposed||value===quality)return;quality=value;meshes[2]!.setEnabled(value!=='low');meshes[3]!.setEnabled(value==='high');}
 setQuality('medium');
 function dispose(){if(disposed)return;disposed=true;for(const m of meshes)m.dispose();surface.dispose();signMaterial.dispose();texture.dispose();}
 scene.onDisposeObservable.addOnce(dispose);
 return {setQuality,dispose,stats(){const enabled=meshes.filter(m=>m.isEnabled());return {map,quality,entries:entries.length,meshes:enabled.length,triangles:enabled.reduce((s,m)=>s+m.getTotalIndices()/3,0),textureBytes:pixels.byteLength,essentialTriangles:(essentials.indices.length+boards.indices.length)/3};}};
}
