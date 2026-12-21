import test from 'node:test';
import assert from 'node:assert/strict';
import {createNameplates,type Nameplate} from '../src/nameplates.ts';

function fixture(t:any){
 let writes=0;
 class Node {
  children:Node[]=[];className='';max=0;
  private hiddenValue=false;private textValue='';private healthValue=0;
  get hidden(){return this.hiddenValue;} set hidden(value:boolean){writes++;this.hiddenValue=value;}
  get textContent(){return this.textValue;} set textContent(value:string){writes++;this.textValue=value;}
  get value(){return this.healthValue;} set value(value:number){writes++;this.healthValue=value;}
  style=new Proxy({left:'',top:''},{set(target,key,value){writes++;const normalized=typeof value==='string'&&value.endsWith('%')?Number(parseFloat(value).toFixed(6))+'%':value;Reflect.set(target,key,normalized);return true;}});
  classes=new Set<string>();
  classList={contains:(key:string)=>this.classes.has(key),toggle:(key:string,on:boolean)=>{writes++;if(on)this.classes.add(key);else this.classes.delete(key);}};
  append(...nodes:Node[]){this.children.push(...nodes);}setAttribute(){}
 }
 const root=new Node(),old=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{value:{createElement:()=>new Node(),querySelector:()=>root},configurable:true});
 t.after(()=>old?Object.defineProperty(globalThis,'document',old):Reflect.deleteProperty(globalThis,'document'));
 const plates=createNameplates();
 return {plates,nodes:root.children[0]!.children,reset(){writes=0;},get writes(){return writes;}};
}
const item:Nameplate={id:'a',name:'대원',x:.5,y:.4,health:100,ally:false};

test('unchanged online nameplates do not rewrite DOM while movement and health still update',t=>{
 const f=fixture(t);f.plates.update([item]);f.reset();
 for(let i=0;i<100;i++)f.plates.update([{...item}]);
 assert.equal(f.writes,0,'identical samples should cause no style, text, visibility or health assignments');
 f.plates.update([{...item,x:.6,health:40,ally:true,name:'아군'}]);
 assert.equal(f.nodes[0]!.style.left,'60%');assert.equal(f.nodes[0]!.children[0]!.textContent,'아군');
 assert.equal(f.nodes[0]!.children[1]!.value,40);assert.equal(f.nodes[0]!.classes.has('ally'),true);
 assert.equal(f.writes,4,'only changed fields should be assigned');
});
test('inactive repeated clear is idle and removing a participant clears their name',t=>{
 const f=fixture(t);f.plates.update([item]);f.plates.clear();f.reset();
 for(let i=0;i<600;i++)f.plates.clear();
 assert.equal(f.writes,0);assert.equal(f.nodes[0]!.hidden,true);assert.equal(f.nodes[0]!.children[0]!.textContent,'');
 f.plates.update([{...item,name:'새 대원'}]);assert.equal(f.nodes[0]!.hidden,false);assert.equal(f.nodes[0]!.children[0]!.textContent,'새 대원');
 f.plates.update([]);assert.equal(f.nodes[0]!.hidden,true);assert.equal(f.nodes[0]!.children[0]!.textContent,'');
});
test('all nineteen slots update and reordered players never retain old labels',t=>{
 const f=fixture(t),items=Array.from({length:19},(_,i)=>({...item,id:String(i),name:'대원 '+i,health:i+50}));
 f.plates.update(items);assert.equal(f.nodes.length,19);assert.ok(f.nodes.every(n=>!n.hidden));
 f.plates.update([...items].reverse());assert.equal(f.nodes[0]!.children[0]!.textContent,'대원 18');
 assert.equal(f.nodes[18]!.children[1]!.value,50);f.plates.clear();assert.ok(f.nodes.every(n=>n.hidden&&n.children[0]!.textContent===''));
});

test('unchanged fractional coordinates are not rewritten after CSS percentage normalization',t=>{
 const f=fixture(t),fractional={...item,x:1/3,y:1/7};f.plates.update([fractional]);f.reset();
 for(let i=0;i<100;i++)f.plates.update([{...fractional}]);
 assert.equal(f.writes,0);assert.equal(f.nodes[0]!.style.left,'33.333333%');
});
