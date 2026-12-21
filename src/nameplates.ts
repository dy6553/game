export type Nameplate={id:string;name:string;x:number;y:number;health:number;ally:boolean};
export function createNameplates(){
 const root=document.createElement('div');root.id='online-nameplates';root.setAttribute('aria-hidden','true');document.querySelector('#app')!.append(root);
 const pool=Array.from({length:19},()=>{
  const node=document.createElement('div'),label=document.createElement('span'),health=document.createElement('progress');
  node.className='online-nameplate';health.max=100;node.append(label,health);root.append(node);node.hidden=true;
  return {node,label,health,x:NaN,y:NaN};
 });
 // Read DOM values without layout queries. Clearing hidden labels stays cheap even
 // when the render callback runs behind a menu; names are still erased on removal.
 function hide(p:typeof pool[number]){
  if(!p.node.hidden)p.node.hidden=true;
  if(p.label.textContent!=='')p.label.textContent='';
 }
 return {
  clear(){for(const p of pool)hide(p);},
  update(items:Nameplate[]){pool.forEach((p,i)=>{
   const v=items[i];if(!v){hide(p);return;}
   if(p.node.hidden)p.node.hidden=false;
   // Keep primitive coordinates: CSSOM may round long percentages when read back.
   if(p.x!==v.x){p.node.style.left=v.x*100+'%';p.x=v.x;}
   if(p.y!==v.y){p.node.style.top=v.y*100+'%';p.y=v.y;}
   if(p.node.classList.contains('ally')!==v.ally)p.node.classList.toggle('ally',v.ally);
   if(p.label.textContent!==v.name)p.label.textContent=v.name;
   if(p.health.value!==v.health)p.health.value=v.health;
  });},
 };
}
