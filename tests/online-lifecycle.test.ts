import test from 'node:test';
import assert from 'node:assert/strict';
import {createOnlineClient} from '../src/online.ts';

function fixture(t){
 const originalFetch=globalThis.fetch,OriginalSocket=globalThis.WebSocket;
 const sockets=[],statuses=[],sessions=[];
 class Socket{
  static OPEN=1;readyState=0;bufferedAmount=0;onerror=null;onopen=null;onmessage=null;onclose=null;
  constructor(){sockets.push(this);}
  send(){} close(){this.readyState=3;this.onclose?.();}
 }
 globalThis.WebSocket=Socket;
 t.after(()=>{globalThis.fetch=originalFetch;globalThis.WebSocket=OriginalSocket;});
 return {sockets,statuses,sessions,client:(token=async()=>null)=>createOnlineClient('https://game',()=>{},value=>statuses.push(value),value=>sessions.push(value),token)};
}
const room=(id='p')=>Response.json({code:'1234ABCD',id,token:'room-session'});
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('leaving cancels pending reservation without publishing a stale error or room',async t=>{
 const f=fixture(t);let signal;
 globalThis.fetch=(_url,options)=>new Promise((_resolve,reject)=>{signal=options.signal;signal.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true});});
 const client=f.client(),pending=client.enter('create','','pistol','robot');await flush();
 client.leave();await pending;
 assert.equal(signal.aborted,true);assert.equal(f.sessions.length,0);assert.equal(f.sockets.length,0);assert.equal(client.connected,false);
});
test('superseded authentication failure cannot interfere with a new reservation',async t=>{
 const f=fixture(t);let rejectOld,calls=0;
 globalThis.fetch=async()=>room('new');
 const client=f.client(()=>++calls===1?new Promise((_r,reject)=>{rejectOld=reject;}):Promise.resolve(null));
 const first=client.enter('create','','pistol','robot');await client.enter('quick','','pistol','robot');
 rejectOld(new Error('stale auth failure'));await first;
 assert.deepEqual(f.sessions.map(x=>x.id),['new']);assert.equal(f.sockets.length,1);client.leave();
});
test('old socket callbacks cannot change a later session or disconnected status',async t=>{
 const f=fixture(t);globalThis.fetch=async()=>room();
 const client=f.client();await client.enter('create','','pistol','robot');const old=f.sockets[0];
 old.readyState=1;assert.equal(client.connected,true);
 await client.enter('quick','','pistol','robot');const count=f.statuses.length;
 old.onerror?.();old.onclose?.();assert.equal(f.statuses.length,count);
 client.leave();f.sockets[1].onerror?.();assert.equal(client.connected,false);assert.equal(f.statuses.length,count);
});
test('incomplete successful response is rejected without emitting a session',async t=>{
 const f=fixture(t);globalThis.fetch=async()=>Response.json({code:'1234ABCD'});
 const client=f.client();await assert.rejects(client.enter('create','','pistol','robot'),/방 연결 정보를/);
 assert.equal(f.sessions.length,0);assert.equal(f.sockets.length,0);client.leave();
});
