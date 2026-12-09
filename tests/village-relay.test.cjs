const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {EventEmitter}=require('node:events');
const {io}=require('socket.io-client');
const relayModule=import('../server/village-relay.mjs');
const serialModule=import('../server/serial-signal.mjs');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check){for(let i=0;i<200;i++){if(check())return;await pause(10)}assert.fail('condition timed out')}

test('server adapter selects only one verified UNO and writes binary without client-selected paths',async()=>{
 const {createServerSerial}=await serialModule;let config;const packets=[];
 class Fake extends EventEmitter{
  static async list(){return [{path:'/dev/fake-uno',vendorId:'2341',productId:'0043'},{path:'/dev/unrelated',vendorId:'1234',productId:'5678'}]}
  constructor(options){super();config=options;this.isOpen=false}
  open(done){this.isOpen=true;done()}
  write(packet,done){packets.push([...packet]);done()}
  drain(done){done()}
  close(done){this.isOpen=false;this.emit('close');done()}
 }
 const api=createServerSerial({Serial:Fake}),port=await api.requestPort();await port.open({baudRate:115200});
 const writer=port.writable.getWriter();await writer.write(Uint8Array.from([255,254,30,...Array(32).fill(0)]));writer.releaseLock();await port.close();
 assert.equal(config.path,'/dev/fake-uno');assert.equal(config.autoOpen,false);assert.equal(config.baudRate,115200);assert.equal(packets[0].length,35);
 Fake.list=async()=>[];await assert.rejects(api.requestPort(),/찾지 못/);
 Fake.list=async()=>Array(2).fill({path:'x',vendorId:'2341',productId:'0043'});await assert.rejects(api.requestPort(),/여러 UNO/);
});

test('Socket.IO relays tablet events to server USB and broadcasts state without stale replay',async t=>{
 const {createVillageRelay}=await relayModule;const packets=[],statuses=[];let opened=0,closed=0;
 const fakePort={writable:new WritableStream({write(p){packets.push([...p])}}),async open(){opened++},async close(){closed++}};
 const server=createServer((req,res)=>{res.statusCode=404;res.end()});
 const relay=createVillageRelay(server,{serial:{requestPort:async()=>fakePort},deviceOptions:{bootDelay:0,frameDelay:0}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const url=`http://127.0.0.1:${server.address().port}`;
 const options={path:'/town-socket.io',transports:['websocket'],extraHeaders:{Origin:url},reconnection:false};
 const desktop=io(url,options),tablet=io(url,options);
 t.after(async()=>{desktop.disconnect();tablet.disconnect();await relay.dispose()});
 tablet.on('signal:status',s=>statuses.push(s));
 await Promise.all([new Promise(r=>desktop.once('connect',r)),new Promise(r=>tablet.once('connect',r))]);
 const call=(client,event,payload)=>client.timeout(4000).emitWithAck(event,payload);
 const pre=await call(tablet,'signal:event',{type:'village-alert',kind:'news',id:'before-connect'});assert.equal(pre.ok,false);
 assert.equal((await call(desktop,'signal:command',{command:'connect'})).ok,true);assert.equal(opened,1);assert.equal(packets.length,0);
 await until(()=>statuses.some(s=>s.phase==='connected'));
 const event={type:'village-alert',kind:'clue',id:'tablet-visit',answer:'not transmitted to others'};
 assert.equal((await call(tablet,'signal:event',event)).ok,true);await until(()=>packets.length===90);
 assert.equal(packets[0][2],110);assert.ok(packets.every(p=>p.length===35&&p.slice(3).every(n=>n<=6)));
 assert.equal((await call(desktop,'signal:event',event)).ok,false);assert.equal(packets.length,90);
 assert.ok(!JSON.stringify(statuses).includes('not transmitted to others'));
 assert.equal((await call(tablet,'signal:command',{command:'write',path:'/dev/arbitrary'})).ok,false);
 assert.equal((await call(tablet,'signal:command',{command:'off'})).ok,true);await until(()=>packets.length===125);
 tablet.disconnect();await pause(30);tablet.connect();await new Promise(r=>tablet.once('connect',r));await pause(30);assert.equal(packets.length,125);
 assert.equal((await call(desktop,'signal:command',{command:'disconnect'})).ok,true);assert.equal(closed,1);
 assert.ok(packets.slice(-35).every(p=>p.slice(3).every(n=>n===0)));
});

test('relay rejects foreign browser origins',async()=>{
 const {relayOriginAllowed}=await relayModule;
 assert.equal(relayOriginAllowed({headers:{origin:'http://192.168.1.2:5173',host:'192.168.1.2:5173'}}),true);
 assert.equal(relayOriginAllowed({headers:{origin:'https://elsewhere.test',host:'localhost:5173'}}),false);
 assert.equal(relayOriginAllowed({headers:{host:'localhost:5173'}}),false);
});
