const escapeReport=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clueNames={news:'Shop news',market:'Town mood',unsure:"I'm not sure yet"};
const answerNames={...clueNames,different:'Shops can react differently',same:'All shops must move together'};

export function buildParentReport(session,rules,generatedAt=new Date().toISOString()) {
  const rounds=(session.rounds||[]).filter(r=>r.settled).sort((a,b)=>a.round-b.round).map(r=>{
    const learning=session.learning?.rounds?.[r.round]||{};
    const companies=r.companies.map(c=>{
      const logs=learning.transcripts?.[c.id]||[];
      return {...c,name:rules.COMPANIES[c.id].name,clue:clueNames[r.clues?.[c.id]]||null,
        reflection:logs.map(a=>({question:a.question||null,answer:a.label||answerNames[a.answer]||null,answerId:a.answer,
          source:a.source==='gemini'?'AI question':a.source==='template'?'Prepared question':'Source not recorded',feedback:a.feedback||null,
          feedbackSource:a.feedbackSource==='gemini'?'AI feedback':a.feedbackSource==='template'?'Prepared feedback':'Source not recorded'}))};
    });
    return {...r,mood:rules.MOODS[r.mood]?.label||'Not recorded',companies,plan:r.planExplicit?r.plan:null};
  });
  const choices=rounds.flatMap(r=>r.companies),answers=choices.flatMap(c=>c.reflection);
  const held=choices.filter(c=>c.floorsAfter>0),clues=choices.filter(c=>c.clue);
  const clueCounts=Object.fromEntries(Object.values(clueNames).map(label=>[label,clues.filter(c=>c.clue===label).length]));
  const picked=rules.COMPANIES.map((c,i)=>({name:c.name,count:held.filter(h=>h.id===i).length})).filter(c=>c.count);
  const most=picked.length?picked.filter(c=>c.count===Math.max(...picked.map(p=>p.count))):[];
  const observations=[];
  if(held.length)observations.push(`Floors were held in ${picked.length} different ${picked.length===1?'company':'companies'} during this session. Most often held: ${most.map(c=>c.name).join(', ')} (${most[0].count} of ${rounds.length} rounds${most.length>1?' each':''}).`);
  else observations.push('No settled holdings have been recorded.');
  if(clues.length)observations.push(`Before the result, the recorded clues were shop news (${clueCounts['Shop news']}), town mood (${clueCounts['Town mood']}) and unsure (${clueCounts["I'm not sure yet"]}).`);
  else observations.push('No clue choices were recorded before the results.');
  const compare=answers.filter(a=>['same','different'].includes(a.answerId));
  if(compare.length)observations.push(`On whether shops must move alike: “Shops can react differently” (${compare.filter(a=>a.answerId==='different').length}); “All shops must move together” (${compare.filter(a=>a.answerId==='same').length}).`);
  else observations.push('No definite answer about whether shops move alike was recorded.');
  const unsure=answers.filter(a=>a.answerId==='unsure').length;
  const conversations=unsure?['Which part felt uncertain? What would help you decide?']:['Which piece of news helped explain a shop’s change?'];
  conversations.push('Could the same town mood affect two shops differently? What might explain the difference?');
  const lastPlan=rounds.filter(r=>r.plan).at(-1);
  conversations.push(lastPlan?`You chose “${lastPlan.plan}”. What would that look like next time?`:'If you played again, what would you look at before choosing a shop?');
  const latest=rounds.at(-1);
  return {version:1,name:String(session.name||'Player'),level:rules.LEVELS[session.level]?.name||'Not recorded',generatedAt,
    startedAt:session.startedAt||null,rounds,startingCoins:session.start,endingCoins:latest?.wealth??session.start,
    endingCash:latest?.cash??session.start,endingHoldings:latest?.holdValue??0,
    stats:{rounds:rounds.length,clues:clues.length,answers:answers.length,unsure,matched:held.filter(c=>c.predictionMatched===true).length,
      predictions:held.filter(c=>c.prediction==='Up'||c.prediction==='Down').length,aiQuestions:answers.filter(a=>a.source==='AI question').length,
      preparedQuestions:answers.filter(a=>a.source==='Prepared question').length},observations,conversations};
}

export function renderParentReport(report) {
  const e=escapeReport,number=n=>Number.isFinite(n)?String(n):'—',signed=n=>`${n>0?'+':''}${number(n)}`;
  const date=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'}).format(new Date(report.generatedAt));
  const change=report.endingCoins-report.startingCoins;
  const badge=source=>`<span class="p35-badge">${e(source)}</span>`;
  return `<article class="p35-report"><section class="p35-overview">
    <div class="p35-brand"><span>Up</span><span>Down</span> Town <small>FOR PARENTS &amp; CARERS</small></div>
    <div class="p35-title"><div><h1>Learning report</h1><p>${e(report.name)} · ${e(report.level)} session</p></div><div class="p35-date">${e(date)} KST<br>${report.stats.rounds} settled ${report.stats.rounds===1?'round':'rounds'}</div></div>
    <div class="p35-stats">${[['Town value',`${number(report.startingCoins)} → ${number(report.endingCoins)}`],['Clues selected',report.stats.clues],['Answers submitted',report.stats.answers],['Unsure answers',report.stats.unsure]].map(([label,value])=>`<div><span>${e(label)}</span><strong>${e(value)}</strong></div>`).join('')}</div>
    <p class="p35-finance">Simulated coins · Cash ${number(report.endingCash)} + floors at the last result ${number(report.endingHoldings)} = town value ${number(report.endingCoins)} (${signed(change)} from the start).</p>
    ${!report.stats.rounds?'<div class="p35-empty">No completed results yet. Finish a round to create a report from actual choices.</div>':''}
    <div class="p35-summary-grid"><section class="p35-card"><h2>Recorded choices</h2><ul>${report.observations.map(t=>`<li>${e(t)}</li>`).join('')}</ul></section>
    <section class="p35-card p35-talk"><h2>Talk about it together</h2><ol>${report.conversations.map(t=>`<li>${e(t)}</li>`).join('')}</ol></section></div>
    <div class="p35-note">This report describes one play session. Price changes and prediction matches are game outcomes, not a measure of learning or a judgment about the child. Blank answers remain unrecorded.</div>
    ${report.rounds.length?`<h2 class="p35-section-title">Session at a glance</h2><table><thead><tr><th>Round</th><th>Town mood</th><th>Town value</th><th>Plan explicitly chosen</th></tr></thead><tbody>${report.rounds.map(r=>`<tr><td>${r.round}</td><td>${e(r.mood)}</td><td>${number(r.wealth)} coins</td><td>${e(r.plan||'Not recorded')}</td></tr>`).join('')}</tbody></table>`:''}
    <p class="p35-provenance">${report.stats.matched} of ${report.stats.predictions} predictions matched the game result. Submitted answers: ${report.stats.aiQuestions} to AI questions; ${report.stats.preparedQuestions} to prepared questions. The summary above is calculated from the recorded session.</p>
    </section>
    ${report.rounds.map(r=>`<section class="p35-round"><div class="p35-round-heading"><div><span class="p35-eyebrow">ROUND ${r.round}</span><h2>${e(r.mood)}</h2></div><p>Cash ${number(r.cash)} + floors ${number(r.holdValue)}<br><b>Town value ${number(r.wealth)} coins</b></p></div>
      <table><thead><tr><th>Company</th><th>Floors<br>before → after</th><th>Action</th><th>Prediction</th><th>Company price<br>before → after</th></tr></thead><tbody>${r.companies.filter(c=>c.floorsBefore||c.floorsAfter).map(c=>`<tr><td><b>${e(c.name)}</b></td><td>${c.floorsBefore} → ${c.floorsAfter}</td><td>${e(c.action)}</td><td>${e(c.prediction||'Not recorded')}${c.predictionMatched==null?'':`<small>${c.predictionMatched?'Matched result':'Did not match result'}</small>`}</td><td class="${c.priceAfter>c.priceBefore?'p35-up':c.priceAfter<c.priceBefore?'p35-down':''}">${number(c.priceBefore)} → ${number(c.priceAfter)}</td></tr>`).join('')||'<tr><td colspan="5">No floors held or traded in this round.</td></tr>'}</tbody></table>
      ${r.companies.filter(c=>c.floorsAfter||c.clue||c.reflection.length).map(c=>`<section class="p35-company"><div class="p35-company-title"><h3>${e(c.name)}</h3><span>${c.floorsAfter?'Held after trading':'Observed without holding floors'}</span></div><p><b>Shop news:</b> ${e(c.news)}</p>${c.surprise?`<p><b>Evening update:</b> ${e(c.surprise)}</p>`:''}<p><b>Clue selected before the result:</b> ${e(c.clue||'Not recorded')}</p>
        ${c.reflection.length?c.reflection.map((a,i)=>`<div class="p35-answer"><div>${badge(a.source)}<b>Question ${i+1}</b></div><p>${e(a.question||'Question text not recorded')}</p><p class="p35-child-answer"><span>CHILD’S ANSWER</span>${e(a.answer||'Not recorded')}</p>${a.feedback?`<p class="p35-feedback">${badge(a.feedbackSource)} ${e(a.feedback)}</p>`:'<p class="p35-unrecorded">No follow-up explanation recorded.</p>'}</div>`).join(''):'<p class="p35-unrecorded">No reflection answer submitted for this company.</p>'}</section>`).join('')}
      <div class="p35-plan"><b>Next plan:</b> ${e(r.plan||'No explicit choice recorded')}</div>
    </section>`).join('')}
    <footer class="p35-document-footer">Up-Down Town · Recorded choices and results · Generated on this device</footer></article>`;
}
