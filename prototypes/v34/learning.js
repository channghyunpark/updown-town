// v34: optional clue selection, AI text questions, tap-only answers.
(() => {
  let controller, generation=0;
  const originalNext=onNext, originalFinish=finishInvest, originalStart=startGame,
    originalGo=go, originalRender=render, originalLed=ledState, originalFit=fit, originalMood=setMood;
  const labels={news:"The shop's news",market:'The town mood',unsure:"I'm not sure yet"};
  const state=()=>S.v34||(S.v34={rounds:{},company:0,noticeFrom:'invest'});
  const day=()=>state().rounds[S.round]||(state().rounds[S.round]={clues:{},coaches:{}});
  function prior(i) {
    return Object.entries(state().rounds).filter(([r,d])=>Number(r)<S.round&&d.clues[i]!=null)
      .sort((a,b)=>Number(b[0])-Number(a[0])).map(([r,d])=>({round:Number(r),clue:d.clues[i]}))[0]||null;
  }
  function cancel() {
    ++generation; controller?.abort(); controller=null;
    if(S.v34)for(const d of Object.values(S.v34.rounds))for(const r of Object.values(d.coaches))r.busy=false;
  }
  function record() {
    return day().coaches[state().company]||(day().coaches[state().company]={answers:[],reply:null,selected:null,busy:false});
  }
  const stepFor=r=>r.answers.length===0?'explain':r.answers.length===1?'compare':'recap';
  function requestContext() {
    const i=state().company,r=record();
    return {task:'v34Coach',level:S.level,round:S.round,company:i,step:stepFor(r),mood:moodKey(),
      clue:day().clues[i]??null,answers:r.answers.slice(),before:S.before.slice(),after:S.price.slice(),
      changes:S.chg.slice(),hold:S.hold.slice(),pred:S.pred.slice(),prior:prior(i)};
  }
  function refresh(){render();}
  function tabs(ids,mode) {
    return `<nav class="v34-tabs" aria-label="Company">${ids.map(i=>`<button class="${state().company===i?'selected':''}" aria-pressed="${state().company===i}" onclick="V34.company(${i},'${mode}')">${shopIcon(i,36)}<span>${esc(COMPANIES[i].name)}</span></button>`).join('')}</nav>`;
  }
  function previous(i) {
    const p=prior(i);
    return p?`<div class="v34-memory"><b>Earlier clue choice</b><span>Round ${p.round}: ${esc(labels[p.clue])}. Compare it with today's news.</span></div>`:'';
  }
  const foot=(buttons,hint='Optional · You can continue without an answer.')=>`<div class="hint v34-footer"><span>${hint}</span><div class="sp"></div>${buttons}</div>`;
  SCREENS.notice=()=>{
    const i=state().company,owned=openIds().filter(j=>S.tgt[j]>0),c=COMPANIES[i],clue=day().clues[i]??null;
    return `${header('Before the market moves','🔎')}${tabs(owned.length?owned:openIds(),'notice')}
      <div class="v34-layout v34-notice"><aside class="card v34-facts">${shopIcon(i,110)}<h2>${esc(c.name)}</h2><div class="v34-count">${S.tgt[i]} floor${S.tgt[i]===1?'':'s'} selected</div><p>Today's shop news</p><strong>${esc(RD().ev[i].t)}</strong><p>Town mood</p><strong>${esc(MOOD().label)}</strong>${previous(i)}</aside>
      <section class="card v34-question"><div class="v34-eyebrow">YOUR CLUE · OPTIONAL</div><h1>Which clue helped you choose?</h1><p>Select the clue you used. You can also leave this unanswered.</p><div class="v34-choices">${[['news',RD().ev[i].t],['market',`Town mood: ${MOOD().label}`],['unsure',labels.unsure]].map(([id,label])=>`<button data-clue="${id}" aria-pressed="${clue===id}" class="${clue===id?'selected':''}" onclick="V34.clue('${id}')"><span>${id==='news'?'📰':id==='market'?MOOD().icon:'?'}</span>${esc(label)}</button>`).join('')}</div></section></div>
      ${foot(`<button class="btn ghost" onclick="V34.backNotice()">Back</button><button class="btn" data-v34="confirm" onclick="V34.confirm()">See results →</button>`)}`;
  };
  SCREENS.coach=()=>{
    const i=state().company,r=record(),input=requestContext(),fallback=V34Rules.preparedQuestion(input,V34_DATA),reply=r.reply||fallback,done=r.answers.length===2;
    const source=r.busy?'Preparing question…':reply.source==='gemini'?'AI question':'Prepared question';
    const heading=header('Reflect with Momo','💭').replace(moodPill(),`<div class="pill sm mood m-${moodKey()}">${MOOD().icon} ${esc(MOOD().label)}</div>`);
    return `${heading}${tabs(openIds(),'coach')}
      <div class="v34-layout"><aside class="card v34-facts">${shopIcon(i,96)}<h2>${esc(COMPANIES[i].name)}</h2><div class="v34-price ${cls(S.chg[i])}">${S.before[i]} → ${S.price[i]} <small>company price</small></div><div class="v34-count">${S.hold[i]} floor${S.hold[i]===1?'':'s'} held</div><p>Shop news</p><strong>${esc(RD().ev[i].t)}</strong>${S.surprise?.shop===i?`<p>Evening update</p><strong>${esc(S.surprise.t)}</strong>`:''}<p>Your clue before the result</p><strong>${day().clues[i]==null?'No clue recorded':esc(labels[day().clues[i]])}</strong>${previous(i)}</aside>
      <section class="card v34-question" aria-busy="${r.busy}"><div class="v34-coach-title">${momo(64)}<div><b>Momo Coach</b><span data-v34="source">${source}</span></div><small>${done?'Summary':`Question ${r.answers.length+1} of 2`}</small></div>
      <div class="v34-message" aria-live="polite">${esc(reply.message)}</div>${done?'':`<h1>${esc(reply.question)}</h1><div class="v34-choices">${reply.choices.map(choice=>`<button ${r.busy?'disabled':''} data-answer="${choice.id}" aria-pressed="${r.selected===choice.id}" class="${r.selected===choice.id?'selected':''}" onclick="V34.answer('${choice.id}')">${esc(choice.label)}</button>`).join('')}</div>`}
      ${r.reply?.source==='template'?`<p class="v34-source-note">${location.protocol==='file:'?'Open the server version for AI. Prepared questions are available here.':'AI is unavailable for this turn. This is a prepared question.'}</p>`:''}
      </section></div>${foot(`<button class="btn ghost" onclick="V34.skip()">${done?'Continue':'Skip reflection'}</button>${done?'':`<button class="btn" data-v34="next" ${r.busy||r.selected==null?'disabled':''} onclick="V34.advance()">${r.busy?'Thinking…':'Continue →'}</button>`}`,done?'Reflection saved for this round.':'Choose one answer, or skip this reflection.')}`;
  };
  async function ask() {
    cancel();const token=++generation,input=requestContext(),r=record();
    r.busy=true;r.selected=null;refresh();
    const fallback=()=>({...V34Rules.preparedQuestion(input,V34_DATA),source:'template'});
    let reply;
    if(location.protocol==='file:')reply=fallback();
    else {
      controller=new AbortController();const current=controller;
      const timeout=setTimeout(()=>current.abort(),21000);
      try {
        const response=await fetch('/api/ai/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:current.signal});
        if(!response.ok)throw new Error('request');
        const result=await response.json(),expected=fallback();
        if(!['gemini','template'].includes(result.source)||!V34Rules.validCoachReply(result,input.step)||JSON.stringify(result.choices)!==JSON.stringify(expected.choices))throw new Error('invalid');
        reply=result;
      }catch{reply=fallback();}finally{clearTimeout(timeout);}
    }
    if(token!==generation||S.screen!=='coach'||state().company!==input.company)return;
    r.reply=reply;r.busy=false;refresh();
  }
  window.V34={
    company(i,mode){
      if(!openIds().includes(i))return;cancel();state().company=i;refresh();
      if(mode==='coach'&&!record().reply)void ask();
    },
    clue(id){if(['news','market','unsure'].includes(id)){day().clues[state().company]=id;refresh();}},
    answer(id){const r=record();if(r.busy||!r.reply?.choices.some(c=>c.id===id))return;r.selected=id;refresh();},
    advance(){const r=record();if(r.busy)return;if(r.answers.length===2){go('plan');return;}if(r.selected==null){toast('Choose an answer or skip.');return;}r.answers.push(r.selected);r.reply=null;r.selected=null;void ask();},
    confirm(){originalFinish();},
    backNotice(){go(state().noticeFrom);},
    skip(){go('plan');},
    openCoach(){
      state().company=heldIds()[0]??openIds()[0];go('coach');if(!record().reply)void ask();
    },
    snapshot(){return JSON.parse(JSON.stringify(state()));},
  };
  finishInvest=function(){
    const owned=openIds().filter(i=>S.tgt[i]>0);
    if(!owned.length&&!S.hold.some(f=>f>0)||owned.some(i=>!S.pred[i])){originalFinish();return;}
    state().noticeFrom=S.screen;state().company=owned[0]??openIds()[0];go('notice');
  };
  onNext=function(){
    if(S.screen==='mine'&&!S.levelUp){V34.openCoach();return;}
    if(S.screen==='notice'){V34.confirm();return;}
    if(S.screen==='coach'){V34.advance();return;}
    originalNext();
  };
  startGame=function(){cancel();S.v34={rounds:{},company:0,noticeFrom:'invest'};originalStart();};
  go=function(screen){if(screen!==S.screen)cancel();originalGo(screen);};
  setMood=function(key){if(S.screen==='coach'){S.moodMenu=false;toast('Change the market in the morning');refresh();return;}originalMood(key);};
  const originalMine=SCREENS.mine;
  SCREENS.mine=()=>originalMine().replace(/Plan next (round|time) →/g,'Reflect with Momo →');
  ledState=function(){
    if(S.screen==='notice')return COMPANIES.map((_,i)=>({f:S.tgt[i],p:S.pred[i],a:state().company===i?1:0}));
    if(S.screen==='coach')return COMPANIES.map((_,i)=>S.res?.[i]?{r:true,f:S.res[i].floors,m:S.res[i].chg>=0?1:-1,ok:S.res[i].ok?1:0}:{f:S.hold[i],p:0,a:0});
    return originalLed();
  };
  render=function(){originalRender();document.body.classList.toggle('v34-active',['notice','coach'].includes(S.screen));};
  // Use layout-viewport dimensions to avoid mobile fixed-stage sizing feedback.
  fit=function(){
    const width=document.documentElement.clientWidth,height=document.documentElement.clientHeight;
    const k=Math.min(width/1056,height/696),stage=document.getElementById('stage');
    stage.style.left='50%';stage.style.transform=`translate(-50%,-50%) scale(${k})`;vpClamp();
  };
  removeEventListener('resize',originalFit);addEventListener('resize',fit);
  addEventListener('keydown',e=>{
    if(!['notice','coach'].includes(S.screen))return;
    if((e.key==='Enter'||e.key===' ')&&e.target.closest('button')){e.preventDefault();e.stopImmediatePropagation();e.target.closest('button').click();}
  },true);
  fit();render();
})();
