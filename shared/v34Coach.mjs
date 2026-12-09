// Shared by the AI endpoint and self-contained prototype; no browser/API secrets.
export function validateCoachInput(raw, rules) {
  const fail = () => { throw new Error('invalid-v34-coach-context'); };
  if (!raw || raw.task !== 'v34Coach' || !Number.isInteger(raw.level) || raw.level < 0 || raw.level > 3) fail();
  const level = rules.LEVELS[raw.level];
  if (!Number.isInteger(raw.round) || raw.round < 1 || raw.round > level.rounds || !Number.isInteger(raw.company) || raw.company < 0 || raw.company >= level.shops) fail();
  if (!['explain', 'compare', 'recap'].includes(raw.step) || !Object.hasOwn(rules.MOODS, raw.mood)) fail();
  const expectedLength = { explain: 0, compare: 1, recap: 2 }[raw.step];
  if (!Array.isArray(raw.answers) || raw.answers.length !== expectedLength || raw.answers.some((a,i) => !(i ? ['different','same','unsure'] : ['news','market','unsure']).includes(a))) fail();
  if (raw.clue !== null && !['news','market','unsure'].includes(raw.clue)) fail();
  for (const key of ['before','after','changes','hold','pred']) if (!Array.isArray(raw[key]) || raw[key].length !== 4) fail();
  const story = level.story[raw.round - 1], event = rules.ROUNDS[story], mood = rules.MOODS[raw.mood];
  for (let i=0;i<4;i++) {
    if (![raw.before[i],raw.after[i]].every(v => Number.isInteger(v) && v >= 10 && v <= 1000000) || !Number.isInteger(raw.hold[i]) || raw.hold[i] < 0 || raw.hold[i] > 5 || ![0,1,2].includes(raw.pred[i])) fail();
    if (i >= level.shops) { if (raw.after[i] !== raw.before[i] || raw.hold[i] !== 0) fail(); continue; }
    const e = Math.round(rules.COMPANIES[i].beta*mood.m)+event.ev[i].eff;
    const surprise = raw.level===3 && rules.SURPRISES[story]?.shop===i ? rules.SURPRISES[story].eff : 0;
    const allowed = [-2,-1,0,1,2].map(noise => {
      let c=e+noise; if (Math.sign(c)!==Math.sign(e)||c===0)c=e||1;
      c+=surprise; if(!c&&surprise)c=surprise>0?1:-1;
      return c;
    });
    if (!allowed.includes(raw.changes[i]) || raw.after[i] !== Math.max(10,Math.round(raw.before[i]*(1+raw.changes[i]/100)))) fail();
  }
  let prior=null;
  if (raw.prior != null) {
    if (!Number.isInteger(raw.prior.round) || raw.prior.round<1 || raw.prior.round>=raw.round || !['news','market','unsure'].includes(raw.prior.clue)) fail();
    prior={round:raw.prior.round,clue:raw.prior.clue};
  }
  return { task:'v34Coach',level:raw.level,round:raw.round,company:raw.company,step:raw.step,mood:raw.mood,clue:raw.clue,answers:raw.answers.slice(),
    before:raw.before.slice(),after:raw.after.slice(),changes:raw.changes.slice(),hold:raw.hold.slice(),pred:raw.pred.slice(),prior };
}

export function coachFacts(input,rules) {
  const index=rules.LEVELS[input.level].story[input.round-1];
  const event=rules.ROUNDS[index], company=rules.COMPANIES[input.company];
  const surprise=input.level===3&&rules.SURPRISES[index]?.shop===input.company ? rules.SURPRISES[index] : null;
  return { company:company.name,shopNews:event.ev[input.company].t,explanation:event.ev[input.company].why,
    mood:rules.MOODS[input.mood].label,moodDescription:rules.MOODS[input.mood].desc,
    result:input.after[input.company]>input.before[input.company]?'rose':input.after[input.company]<input.before[input.company]?'fell':'was unchanged',
    held:input.hold[input.company]>0,
    clueBeforeResult:input.clue,selectedAnswers:input.answers,earlierExplicitClue:input.prior,
    companies:rules.COMPANIES.slice(0,rules.LEVELS[input.level].shops).map((c,i)=>({name:c.name,news:event.ev[i].t,result:input.after[i]>input.before[i]?'rose':input.after[i]<input.before[i]?'fell':'was unchanged'})),
    surprise:surprise?.t||null,surpriseExplanation:surprise?.why||null,
  };
}

export function preparedQuestion(input,rules) {
  const f=coachFacts(input,rules), first=input.answers[0], last=input.answers[1];
  if (input.step==='explain') return {message:`${f.company} ${f.result}. Look at its news and the town mood.`,question:'Which clue would you use to explain the change?',choices:[
    {id:'news',label:f.surprise||f.shopNews},{id:'market',label:`Town mood: ${f.mood}`},{id:'unsure',label:"I'm not sure yet"}]};
  const explanation=f.surpriseExplanation||f.explanation;
  if (input.step==='compare') return {message:first==='news'?`${explanation} The town mood can matter too.`:first==='market'?`The town mood affects spending. ${f.company} also has its own news.${f.surprise?` ${f.surprise}`:''}`:`Start with the shop news: ${explanation}`,
    question:'Must every shop change in the same way?',choices:[{id:'different',label:'Shops can react differently'},{id:'same',label:'All shops must move together'},{id:'unsure',label:"I'm not sure yet"}]};
  return {message:last==='different'?'Shops share a market, but their own news can affect them differently. Compare both clues next time.':last==='same'?'The market mood is shared, but each shop has its own news. Check another shop before assuming the changes match.':'You can leave the question open. Next time, compare the news for two shops and notice what differs.',question:'',choices:[]};
}

export function validCoachReply(reply,step) {
  if (!reply || typeof reply.message!=='string' || !reply.message.trim() || reply.message.length>280 || typeof reply.question!=='string' || reply.question.length>160) return false;
  if (step==='recap' ? reply.question!=='' : !reply.question.trim()) return false;
  // Keep numerical outcomes and state mutations in deterministic game code.
  return !/[0-9<>]/.test(reply.message+reply.question);
}
