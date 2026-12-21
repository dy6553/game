import test from 'node:test';
import assert from 'node:assert/strict';
import {createNetworkGame,type Command} from '../src/network-game.ts';
import {createOnlineMotion} from '../src/online-motion.ts';
const command:Command={seq:0,x:0,y:1,yaw:0,pitch:0,fire:false,shot:false,reload:false,jump:false,sprint:false,scope:false};
function setup(){const game=createNetworkGame();game.join('a');game.join('b');const motion=createOnlineMotion();motion.receive(structuredClone(game.state),'a');return {game,motion};}
test('a single long render stall expires prediction using actual snapshot age',()=>{
 const {game,motion}=setup(),a=game.state.players[0]!;
 assert.ok(motion.advance(.016,command).z>a.z);
 assert.deepEqual(motion.advance(.6,command),{x:a.x,z:a.z});
 assert.equal(motion.jump,undefined,'stale presentation must not retain active jump prediction');
 assert.deepEqual(motion.advance(.016,command),{x:a.x,z:a.z});
 motion.receive(structuredClone(game.state),'a');
 assert.ok(motion.advance(.016,command).z>a.z,'a fresh snapshot resumes prediction');
});
test('slow frames accumulate their actual age while movement remains capped',()=>{
 const {game,motion}=setup(),a=game.state.players[0]!;
 const capped=motion.advance(.3,command);
 const reference=setup().motion.advance(.1,command);
 assert.deepEqual(capped,reference,'simulation movement is still limited to 100ms per frame');
 assert.deepEqual(motion.advance(.3,command),{x:a.x,z:a.z});
});
