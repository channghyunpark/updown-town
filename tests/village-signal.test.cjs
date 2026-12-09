const test=require('node:test');
const assert=require('node:assert/strict');
const modulePromise=import('../shared/villageSignal.mjs');
function device({fail=false,cancel=false}={}){
 const packets=[];let closed=0,options;
 const port={writable:new WritableStream({write(packet){if(fail)throw Error('USB unplugged');packets.push([...packet])}}),async open(value){options=value},async close(){closed++}};
 const serial={async requestPort(){if(cancel)throw new DOMException('cancel','NotFoundError');return port}};
 return {serial,packets,port,closed:()=>closed,options:()=>options};
}
test('legacy color-aware frames match 32x16 firmware and fade out without sentinel heights',async()=>{
 const {signalFrame,SIGNAL_PROFILES}=await modulePromise;
 for(const kind of Object.keys(SIGNAL_PROFILES))for(let frame=0;frame<90;frame++){
  const packet=signalFrame(kind,frame);
  assert.equal(packet.length,35);assert.equal(packet[0],255);assert.equal(packet[1],254);assert.equal(packet[2],SIGNAL_PROFILES[kind].hue);
  assert.ok([...packet.slice(3)].every(height=>height>=0&&height<=6));
  if(frame>=60||kind==='off')assert.ok([...packet.slice(3)].every(height=>height===0));
 }
 assert.throws(()=>signalFrame('__proto__',1));
});
test('only explicit village events drive lights, never account or AI payloads',async()=>{
 const {signalForEvent}=await modulePromise;
 for(const value of [null,{type:'state',stage:'news'},{type:'speak',text:'flash'}, {type:'village-alert',kind:'test',id:'x'}, {type:'village-alert',kind:'news',id:''}])assert.equal(signalForEvent(value),null);
 assert.deepEqual(signalForEvent({type:'village-alert',kind:'news',id:'chapter-2',cash:999}),{kind:'news',id:'chapter-2'});
});
test('connection uses 115200, does not replay old events, deduplicates and clears before close',async()=>{
 const {VillageSignalConnection}=await modulePromise;
 const fake=device(),states=[];const connection=new VillageSignalConnection(fake.serial,s=>states.push(s),{bootDelay:0,frameDelay:0});
 const event={type:'village-alert',kind:'news',id:'new-chapter'};
 assert.equal(connection.handleEvent(event),false);
 await connection.connect();assert.deepEqual(fake.options(),{baudRate:115200});assert.equal(fake.packets.length,0);
 assert.equal(connection.handleEvent(event),true);await connection.task;
 assert.equal(connection.handleEvent(event),false);assert.equal(fake.packets.length,90);
 await connection.disconnect();assert.equal(fake.packets.length,125);assert.equal(fake.closed(),1);assert.equal(connection.state.phase,'disconnected');
 assert.ok(fake.packets.slice(-35).every(p=>p.slice(3).every(n=>n===0)));
});
test('USB write failure and cancelled chooser do not report hardware acknowledgement',async()=>{
 const {VillageSignalConnection}=await modulePromise;
 const fake=device({fail:true});const c=new VillageSignalConnection(fake.serial,()=>{},{bootDelay:0,frameDelay:0});await c.connect();await c.play('test');assert.equal(c.state.phase,'error');assert.equal(fake.closed(),1);
 const cancel=device({cancel:true});const d=new VillageSignalConnection(cancel.serial,()=>{},{bootDelay:0,frameDelay:0});await d.connect();assert.equal(d.state.phase,'disconnected');assert.equal(cancel.packets.length,0);
});
test('unmount during asynchronous open closes the late port and sends no frames',async()=>{
 const {VillageSignalConnection}=await modulePromise;const fake=device();let resolveOpen;
 fake.port.open=()=>new Promise(resolve=>{resolveOpen=resolve});
 const c=new VillageSignalConnection(fake.serial,()=>{},{bootDelay:0,frameDelay:0});const connecting=c.connect();await new Promise(resolve=>setImmediate(resolve));await c.dispose();resolveOpen();await connecting;
 assert.equal(fake.closed(),1);assert.equal(fake.packets.length,0);assert.equal(c.writer,null);
});
