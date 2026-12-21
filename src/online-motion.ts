import {harborWorld,createWorld} from './world.ts';
import {normalizeMap} from './maps.ts';
import type {DashState} from './dash.ts';
import type {JumpState} from './jump.ts';
import { advancePlayerMotion,onlinePlaying,type Command,type MatchState,type Player } from './network-game.ts';
type Move=Omit<Command,'seq'>;
type Point={x:number;z:number;y?:number;fallSpeed?:number};
// Only presentation is predicted. Health, ammo, hits, kills and the canonical position remain server owned.
export function createOnlineMotion(onCorrection:(meters:number)=>void=()=>{}){
 let doors:MatchState['doors'],world=harborWorld,map='harbor';
 let me:Player|null=null,position:Point={x:0,z:0},offset:Point={x:0,z:0},active=false,age=0;
 let predictedDash:DashState|undefined,predictedJump:JumpState|undefined;
 let pending:{seq:number;command:Move;elapsed:number}[]=[];
 function snap(p:Player){position={x:p.x,z:p.z,y:p.y,fallSpeed:p.fallSpeed};offset={x:0,z:0};pending=[];predictedDash=p.dash?{...p.dash}:undefined;predictedJump={...p.jump};}
 return {
  get jump(){return active?predictedJump:undefined;},
  reset(){me=null;active=false;pending=[];offset={x:0,z:0};age=0;predictedDash=undefined;predictedJump=undefined;},
  receive(state:MatchState,id:string){
   const nextMap=normalizeMap(state.map);if(nextMap!==map){map=nextMap;world=nextMap==='harbor'?harborWorld:createWorld(nextMap);me=null;}
   doors=state.doors;const next=state.players.find(p=>p.id===id);if(!next)return;
   const playing=onlinePlaying(state,id)&&next.health>0;
   const discontinuity=!me||me.id!==id||!active||!playing||(me.health===0)!==(next.health===0)||age>.5;
   pending=pending.filter(p=>p.seq>next.seq);
   if(discontinuity){snap(next);}else{
    let replay={...next,dash:next.dash?{...next.dash}:undefined,jump:{...next.jump}};
    for(const p of pending)if(p.elapsed>0)replay={...replay,...advancePlayerMotion(replay,p.command,p.elapsed,doors,world)};
    const target:Point={x:replay.x,z:replay.z,y:replay.y,fallSpeed:replay.fallSpeed};predictedDash=replay.dash;predictedJump=replay.jump;
    const distance=Math.hypot(target.x-position.x,target.z-position.z);onCorrection(distance);
    if(distance>3){snap(next);}else{
     offset.x+=position.x-target.x;offset.z+=position.z-target.z;position=target;
    }
   }
   me=next;active=playing;age=0;
  },
  sent(seq:number,command:Move){if(active){pending.push({seq,command:{...command},elapsed:0});if(pending.length>40)pending.shift();}},
  advance(dt:number,command:Move,connected=true):Point{
   // Snapshot freshness follows real time, even when simulation catch-up is capped.
   const frameElapsed=Math.max(0,Number.isFinite(dt)?dt:0);age+=frameElapsed;
   const elapsed=Math.min(frameElapsed,.1);
   if(me){
    if(!connected||age>.5){snap(me);active=false;}
    else if(active){
     const latest=pending.at(-1);if(latest)latest.elapsed+=elapsed;
     let remaining=elapsed,stepCommand=command;
     while(remaining>1e-8){
      const step=Math.min(remaining,.025);
      const moved=advancePlayerMotion({...me,...position,dash:predictedDash,jump:predictedJump},stepCommand,step,doors,world);
      position={x:moved.x,z:moved.z,y:moved.y,fallSpeed:moved.fallSpeed};
      predictedDash=moved.dash;predictedJump=moved.jump;remaining-=step;
      if(stepCommand.jump||stepCommand.dash)stepCommand={...stepCommand,jump:false,dash:false};
     }
    }
   }
   const decay=Math.exp(-elapsed*18);offset.x*=decay;offset.z*=decay;
   return {x:position.x+offset.x,z:position.z+offset.z,...(position.y?{y:position.y}:{})};
  },
 };
}
