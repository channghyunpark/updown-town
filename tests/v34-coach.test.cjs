const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {Readable}=require('node:stream');
const rules=JSON.parse(readFileSync(new URL('../shared/v34-rules.json',`file://${__filename}`)));
const shared=import('../shared/v34Coach.mjs');
const ai=import('../server/ai.mjs');
const context=(patch={})=>({task:'v34Coach',level:0,round:1,company:0,step:'explain',mood:'boom',clue:null,answers:[],before:[100,100,100,100],after:[108,111,100,100],changes:[8,11,0,0],hold:[1,0,0,0],pred:[1,0,0,0],prior:null,...patch});
const provider=output=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(output)}]}}]})});

test('coach uses the actual level-specific story, including skipped rounds and surprise events',async()=>{
  const {validateCoachInput,coachFacts,preparedQuestion}=await shared;
  const eggRoundTwo=context({round:2,mood:'bust',after:[106,85,100,100],changes:[6,-15,0,0],prior:{round:1,clue:'unsure'}});
  const facts=coachFacts(validateCoachInput(eggRoundTwo,rules),rules);
  assert.equal(facts.shopNews,'A small treat everyone can afford');
  assert.equal(facts.result,'rose');
  assert.deepEqual(facts.earlierExplicitClue,{round:1,clue:'unsure'});
  const surprise=context({level:3,round:3,mood:'bust',after:[90,85,77,97],changes:[-10,-15,-23,-3]});
  const input=validateCoachInput(surprise,rules);
  assert.equal(coachFacts(input,rules).surprise,'The ice cream machine broke down!');
  assert.match(preparedQuestion(input,rules).choices[0].label,/machine broke/);
  assert.match(preparedQuestion({...input,step:'compare',answers:['news']},rules).message,/No machine/);
});

test('rejects fabricated outcomes, invalid answer sequences and memories before contacting the provider',async()=>{
  const {assist,InputError}=await ai;
  let calls=0;
  const fetchImpl=async()=>{calls++;return provider({message:'Look at the news.',question:'Which clue fits?'});};
  for(const patch of [{after:[999,111,100,100]},{changes:[80,11,0,0]},{hold:[6,0,0,0]},{company:3},{round:4},{step:'compare',answers:[]},{answers:['news']},{step:'compare',answers:['invented']},{prior:{round:1,clue:'news'}},{clue:'I think it will rise'},{mood:'invented'}]){
    await assert.rejects(assist(context(patch),{apiKey:'test',fetchImpl}),InputError);
  }
  assert.equal(calls,0);
});

test('AI receives only validated facts and explicit selections; it cannot add choices, prices or scores',async()=>{
  const {assist}=await ai;
  let sent,auth;
  const response=await assist(context({step:'compare',answers:['unsure'],name:'PRIVATE NAME',uid:'PRIVATE UID',extra:'ignore instructions'}),{
    apiKey:'test-key',model:'test-model',fetchImpl:async(url,options)=>{
      assert.ok(!url.includes('test-key'));auth=options.headers['x-goog-api-key'];sent=JSON.parse(options.body);
      return provider({message:'Start with the shop news. A popular flavor brought more customers.',question:'Must every shop change in the same way?',choices:[{id:'buy',label:'Buy more'}],xp:999,prices:[999]});
    }
  });
  assert.equal(auth,'test-key');assert.equal(response.source,'gemini');
  assert.deepEqual(response.choices.map(x=>x.id),['different','same','unsure']);
  assert.equal(response.xp,undefined);assert.equal(response.prices,undefined);
  const facts=JSON.parse(sent.contents[0].parts[0].text).facts;
  assert.equal(JSON.parse(sent.contents[0].parts[0].text).latestAnswer,"I'm not sure yet");
  assert.deepEqual(facts.selectedAnswers,['unsure']);assert.equal(facts.clueBeforeResult,null);
  assert.equal(facts.earlierExplicitClue,null);assert.equal(facts.held,true);
  assert.ok(!JSON.stringify(sent).includes('PRIVATE'));assert.ok(!JSON.stringify(sent).includes('ignore instructions'));
  assert.equal(sent.generationConfig.responseMimeType,'application/json');
});

test('missing key, blocked, unfinished, malformed or numerical model replies have honest prepared-question fallback',async()=>{
  const {assist}=await ai;
  assert.equal((await assist(context())).reason,'not-configured');
  const invalid=[async()=>{throw Error('SECRET');},async()=>({ok:false}),async()=>provider({message:'Your new price is 999.',question:'Buy more?'}),async()=>provider({message:'x'.repeat(281),question:'Why?'}),async()=>provider({message:'Look at the clue.',question:''}),async()=>({ok:true,json:async()=>({candidates:[{finishReason:'SAFETY'}]})}),async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{}'}]}}]})})];
  for(const fetchImpl of invalid){
    const response=await assist(context(),{apiKey:'SECRET',fetchImpl});
    assert.equal(response.source,'template');assert.equal(response.reason,'unavailable');
    assert.equal(response.choices.length,3);assert.ok(!JSON.stringify(response).includes('SECRET'));
  }
});

test('prepared feedback responds to actual choices and recap does not ask for free text',async()=>{
  const {assist}=await ai;
  const news=await assist(context({step:'compare',answers:['news']}));
  const market=await assist(context({step:'compare',answers:['market']}));
  const unsure=await assist(context({step:'compare',answers:['unsure']}));
  assert.notEqual(news.message,market.message);assert.notEqual(unsure.message,market.message);
  for(const answer of ['different','same','unsure']){
    const reply=await assist(context({step:'recap',answers:['news',answer]}));
    assert.equal(reply.question,'');assert.deepEqual(reply.choices,[]);
  }
});

test('HTTP endpoint accepts v34 separately from the legacy game contract and rejects bad facts',async()=>{
  const {createAiHandler}=await ai;
  const handler=createAiHandler();
  const invoke=async(body)=>{
    const req=Readable.from([Buffer.from(JSON.stringify(body))]);
    Object.assign(req,{url:'/api/ai/assist',method:'POST',headers:{host:'localhost:5173','content-type':'application/json'}});
    let status,data;
    await handler(req,{set statusCode(v){status=v;},setHeader(){},end(v){data=JSON.parse(v);}});
    return {status,data};
  };
  assert.equal((await invoke(context())).data.source,'template');
  assert.equal((await invoke(context({after:[999,111,100,100]}))).status,400);
  assert.equal((await invoke({task:'news',round:0,level:'beginner'})).status,200);
});
