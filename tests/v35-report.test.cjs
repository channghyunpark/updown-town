const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const rules=JSON.parse(readFileSync(new URL('../shared/v34-rules.json',`file://${__filename}`)));
const modulePromise=import('../shared/v35Report.mjs');
const company=(patch={})=>({id:0,floorsBefore:0,floorsAfter:1,action:'Bought 1 floor',priceBefore:100,priceAfter:108,prediction:'Up',predictionMatched:true,news:'New strawberry flavor is a hit',surprise:null,...patch});
const settled=(patch={})=>({round:1,settled:true,mood:'boom',cash:90,holdValue:11,wealth:101,clues:{0:'news'},plan:'Default plan should not count',planExplicit:false,companies:[company()],...patch});
const session=(patch={})=>({name:'River',level:0,start:100,startedAt:'2026-11-24T10:00:00.000Z',rounds:[settled()],learning:{rounds:{}},...patch});
const now='2026-11-24T10:30:00.000Z';

test('parent report excludes pending rounds, draft balances and implicit next-plan defaults',async()=>{
  const {buildParentReport}=await modulePromise;
  const report=buildParentReport(session({cash:9999,rounds:[settled(),settled({round:2,settled:false,wealth:9999})]}),rules,now);
  assert.equal(report.rounds.length,1);assert.equal(report.endingCoins,101);assert.equal(report.endingCash,90);
  assert.equal(report.rounds[0].plan,null);assert.equal(report.stats.answers,0);
  assert.ok(!JSON.stringify(report).includes('Default plan'));
});

test('completed rounds retain their own holdings, prices and clues after later trading',async()=>{
  const {buildParentReport}=await modulePromise;
  const report=buildParentReport(session({rounds:[settled(),settled({round:2,mood:'bust',cash:101,holdValue:0,wealth:101,clues:{},companies:[company({floorsBefore:1,floorsAfter:0,action:'Sold 1 floor',priceBefore:108,priceAfter:114,prediction:null,predictionMatched:null})],plan:'Read the worlds more carefully',planExplicit:true})]}),rules,now);
  assert.equal(report.rounds[0].companies[0].floorsAfter,1);assert.equal(report.rounds[0].companies[0].priceAfter,108);
  assert.equal(report.rounds[0].companies[0].clue,'Shop news');assert.equal(report.rounds[1].companies[0].clue,null);
  assert.equal(report.rounds[1].companies[0].action,'Sold 1 floor');assert.equal(report.rounds[1].plan,'Read the worlds more carefully');
  assert.equal(report.stats.predictions,1);assert.equal(report.stats.matched,1);assert.equal(report.endingHoldings,0);
});

test('transcript preserves actual question wording, submitted answers, provenance and missing feedback',async()=>{
  const {buildParentReport,renderParentReport}=await modulePromise;
  const learning={rounds:{1:{transcripts:{0:[{question:'Which clue could explain this?',answer:'unsure',label:"I'm not sure yet",source:'gemini',feedback:'Start with the news.',feedbackSource:'template'},{question:'Must shops move alike?',answer:'same',label:'All shops must move together',source:'template',feedback:null}]}}}};
  const report=buildParentReport(session({learning}),rules,now);
  assert.equal(report.stats.answers,2);assert.equal(report.stats.unsure,1);
  assert.equal(report.stats.aiQuestions,1);assert.equal(report.stats.preparedQuestions,1);
  const trace=report.rounds[0].companies[0].reflection;
  assert.equal(trace[0].question,'Which clue could explain this?');assert.equal(trace[0].feedbackSource,'Prepared feedback');
  assert.equal(trace[1].feedback,null);
  const html=renderParentReport(report);assert.match(html,/No follow-up explanation recorded/);assert.match(html,/not a measure of learning/);
});

test('no-answer, zero-holding and tied-company sessions do not invent preferences or abilities',async()=>{
  const {buildParentReport}=await modulePromise;
  const empty=buildParentReport(session({rounds:[]}),rules,now);
  assert.equal(empty.stats.predictions,0);assert.equal(empty.stats.clues,0);assert.equal(empty.endingCoins,100);
  assert.ok(!empty.observations.join(' ').includes('Most often held'));
  const tied=buildParentReport(session({rounds:[settled({companies:[company(),company({id:1})]})]}),rules,now);
  assert.match(tied.observations[0],/Ice Cream, Restaurant/);
});

test('exported report escapes child and AI text and omits device IDs and secrets',async()=>{
  const {buildParentReport,renderParentReport}=await modulePromise;
  const report=buildParentReport(session({name:'<script>alert("name")</script>',uids:['PRIVATE-CARD'],apiKey:'PRIVATE-KEY',learning:{rounds:{1:{transcripts:{0:[{question:'<img src=x onerror=alert(1)>',answer:'unsure',label:'<b>answer</b>',source:'template',feedback:'</p><script>bad()</script>',feedbackSource:'template'}]}}}}}),rules,now);
  const html=renderParentReport(report);
  assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));
  assert.match(html,/&lt;script&gt;/);assert.ok(!JSON.stringify(report).includes('PRIVATE-'));
  assert.equal(report.generatedAt,now);assert.match(html,/24 Nov 2026/);assert.match(html,/KST/);
});
