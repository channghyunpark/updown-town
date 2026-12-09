const test = require('node:test');
const assert = require('node:assert/strict');
const memory = import('../shared/storyMemory.mjs');
const ai = import('../server/ai.mjs');
const first = { chapter:0, companyId:'icecream', noticed:'햇볕 아래에서도 아이스크림이 녹지 않았다.', thought:'빛이 다른 곳으로 옮겨 갔을 것 같다.', wonder:'어디에 모여 있을까?' };

test('saved thoughts survive roundtrip; revisiting never rewrites the first thought', async()=>{
 const {upsertNote,addRevisit,decodeAlbum,ALBUM_VERSION}=await memory;
 const notes=upsertNote([],first,100);
 assert.equal(notes.length,1);
 assert.equal(upsertNote(notes,{...first,thought:'AI가 새로 추측한 생각'},101),notes);
 const revisited=addRevisit(notes,notes[0].id,{chapter:2,stance:'same',thought:'아직도 빛이 이동했다고 생각한다.',reason:'빵과 아이스크림에 같은 빛의 길이 보였다.',wonder:''},200);
 assert.equal(revisited[0].thought,first.thought);
 assert.equal(revisited[0].revisits[0].stance,'same');
 assert.deepEqual(decodeAlbum(JSON.stringify({version:ALBUM_VERSION,notes:revisited})),revisited);
 const revised=addRevisit(revisited,notes[0].id,{chapter:2,stance:'unsure',thought:'아직은 모르겠다.',reason:'빛이 처음에 왜 모였는지는 알 수 없다.',wonder:'누가 옮겼을까?'},300);
 assert.equal(revised[0].revisits.length,1);
 assert.equal(revised[0].revisits[0].stance,'unsure');
 assert.equal(revised[0].thought,first.thought);
});

test('corrupt, future, oversized and incompatible album records are discarded',async()=>{
 const {decodeAlbum,upsertNote,ALBUM_VERSION}=await memory;
 for(const raw of [null,'broken','{}','{"version":99,"notes":[]}']) assert.deepEqual(decodeAlbum(raw),[]);
 const valid=upsertNote([],first,100)[0];
 for(const patch of [{chapter:99},{companyId:'__proto__'},{noticed:''},{thought:'x'.repeat(301)},{id:'wrong'},{createdAt:'yesterday'}]) assert.deepEqual(decodeAlbum(JSON.stringify({version:ALBUM_VERSION,notes:[{...valid,...patch}]})),[]);
 const decoded=decodeAlbum(JSON.stringify({version:ALBUM_VERSION,notes:[{...valid,revisits:[{chapter:-1},null],secret:'do not retain'}]}));
 assert.deepEqual(decoded[0].revisits,[]);
 assert.equal(decoded[0].secret,undefined);
});

test('AI memory context excludes timestamps, later reflections and unrelated notes',async()=>{
 const {toMemory}=await memory;
 assert.deepEqual(toMemory({...first,createdAt:100,revisits:[{chapter:2,thought:'future'}],secret:'private'}),first);
});

test('reflection validates memory and rejects future or missing memories before contacting provider',async()=>{
 const {assist,InputError}=await ai;
 const input={task:'storyReflect',level:'beginner',chapter:1,companyId:'icecream',answer:'빛 구슬을 보고 생각이 이어졌어.',history:[],reflection:'short',memory:first};
 for(const patch of [{memory:null},{memory:{...first,chapter:2}},{memory:{...first,thought:''}},{memory:{...first,thought:'x'.repeat(301)}},{reflection:'grade'}]) await assert.rejects(assist({...input,...patch},{apiKey:'test',fetchImpl:()=>assert.fail('must not call provider')}),InputError);
 const local=await assist(input);
 assert.equal(local.source,'template');assert.match(local.message,/흔적|생각/);
});

test('reflection supplies actual old and new scenes; provider cannot overwrite child memory',async()=>{
 const {assist}=await ai;let sent;
 const reply=await assist({task:'storyReflect',level:'beginner',chapter:2,companyId:'icecream',answer:'빛이 돌아온 게 모두에게 좋은 일인지는 모르겠어.',history:[],reflection:'long',memory:{...first,secret:'strip-me',revisits:[{thought:'not part of context'}]}},{apiKey:'test',fetchImpl:async(_,options)=>{sent=JSON.parse(options.body);return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({message:'빵 곁에는 온기가 돌아왔고 아이스크림에는 물방울이 생겼네. 어떤 차이가 눈에 들어왔어?',thought:'I will rewrite memory',cash:999})}]}}]})}}});
 const input=JSON.parse(sent.contents[0].parts[0].text);
 assert.equal(input.memory.thought,first.thought);
 assert.equal(input.memory.secret,undefined);assert.equal(input.memory.revisits,undefined);
 assert.equal(input.facts.earlierScene.title,'녹지 않는 오후');
 assert.equal(input.facts.scene.title,'처음 떨어진 한 방울');
 assert.match(sent.systemInstruction.parts[0].text,/유지하거나 아직 모르겠다는 답도 존중/);
 assert.equal(reply.source,'gemini');assert.equal(reply.thought,undefined);assert.equal(reply.cash,undefined);
});
