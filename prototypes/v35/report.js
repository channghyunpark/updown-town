// Keep the parent report local and separate from the coach API.
(() => {
  const base={start:startGame,moves:startMoves,finish:finishMoves,render,go,next:onNext,joy:onJoy,advance:V34.advance};
  const fresh=()=>({startedAt:new Date().toISOString(),rounds:[],pending:null,learning:{rounds:{}},returnTo:'review',planChoice:null});
  const state=()=>S.v35||(S.v35=fresh());
  const learningDay=()=>state().learning.rounds[S.round]||(state().learning.rounds[S.round]={transcripts:{}});
  function syncFeedback(){
    for(const [round,day] of Object.entries(S.v34?.rounds||{}))for(const [company,record] of Object.entries(day.coaches||{})){
      const log=state().learning.rounds[round]?.transcripts?.[company];
      if(log?.length===record.answers.length&&log.length&&!record.busy&&record.reply){
        const last=log.at(-1);last.feedback=record.reply.message;last.feedbackSource=record.reply.source;
      }
    }
  }
  function data(){syncFeedback();return V35Report.buildParentReport({name:S.name,level:S.level,start:S.start,...state()},V34_DATA);}
  const style=()=>`<style>${V35_REPORT_CSS}</style>`;
  function documentHTML(report){
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UpDownTown_Parent_Report_${new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(report.generatedAt))}</title>${style()}</head><body class="p35-export-page"><nav class="p35-export-tools"><span>Up-Down Town · Parent report</span><button onclick="window.print()">Save PDF / Print</button></nav>${V35Report.renderParentReport(report)}</body></html>`;
  }
  window.ParentReport={
    open(){go('parent');},
    back(){go(state().returnTo);},
    data,
    document(){return documentHTML(data());},
    print(){
      const report=data();
      if(!report.stats.rounds){toast('Finish a round to create a report.');return;}
      const target=window.open('','_blank');
      if(!target){toast('Allow the report window, or download the HTML report.');return;}
      target.document.open();target.document.write(documentHTML(report));target.document.close();
      target.document.fonts.ready.then(()=>setTimeout(()=>{if(!target.closed){target.focus();target.print();}},150));
    },
    download(){
      const report=data();if(!report.stats.rounds){toast('Finish a round to create a report.');return;}
      const blob=new Blob([documentHTML(report)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=`UpDownTown_Parent_Report_${new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(report.generatedAt))}.html`;
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    },
  };
  startGame=function(){S.v35=fresh();base.start();};
  startMoves=function(){
    state().pending={round:S.round,holdBefore:S.hold.slice(),clues:{...(S.v34?.rounds?.[S.round]?.clues||{})}};
    base.moves();
  };
  finishMoves=function(){
    const count=S.hist.length;base.finish();
    if(S.hist.length===count)return;
    const pending=state().pending;if(!pending||pending.round!==S.round)return;
    const snapshot={round:S.round,settled:true,mood:moodKey(),cash:S.cash,holdValue:holdValue(),wealth:wealth(),clues:pending.clues,plan:null,planExplicit:false,
      companies:openIds().map(i=>{
        const before=pending.holdBefore[i],after=S.hold[i],delta=after-before;
        return {id:i,floorsBefore:before,floorsAfter:after,action:delta>0?`Bought ${delta} floor${delta===1?'':'s'}`:delta<0?`Sold ${-delta} floor${delta===-1?'':'s'}`:after?'Kept floors':'Observed',
          priceBefore:S.before[i],priceAfter:S.price[i],prediction:after?(S.pred[i]===1?'Up':S.pred[i]===2?'Down':null):null,
          predictionMatched:after&&S.res?.[i]?S.res[i].ok:null,news:RD().ev[i].t,surprise:S.surprise?.shop===i?S.surprise.t:null};
      })};
    state().rounds=state().rounds.filter(r=>r.round!==snapshot.round).concat(snapshot);state().pending=null;
  };
  V34.advance=function(){
    if(S.screen==='coach'){
      syncFeedback();const i=S.v34.company,record=S.v34.rounds[S.round]?.coaches?.[i];
      const choice=record?.reply?.choices.find(c=>c.id===record.selected);
      if(record&&!record.busy&&record.answers.length<2&&choice){
        const logs=learningDay().transcripts[i]||(learningDay().transcripts[i]=[]);
        logs.push({question:record.reply.question,answer:choice.id,label:choice.label,source:record.reply.source,feedback:null,feedbackSource:null});
      }
    }
    return base.advance();
  };
  function notePlan(){state().planChoice={round:S.round,index:S.reflect};}
  document.addEventListener('click',event=>{
    if(S.screen!=='plan')return;const card=event.target.closest('.pl-card');
    if(card){const index=Array.from(document.querySelectorAll('.pl-card')).indexOf(card);if(index>=0)state().planChoice={round:S.round,index};}
  },true);
  onJoy=function(direction){base.joy(direction);if(S.screen==='plan'&&['L','R'].includes(direction))notePlan();};
  onNext=function(){
    if(S.screen==='parent')return;
    const round=S.round,commit=S.screen==='plan',choice=state().planChoice;
    base.next();
    if(commit&&S.screen!=='plan'){
      const settled=state().rounds.find(r=>r.round===round);
      if(settled&&choice?.round===round){settled.plan=REFLECT[choice.index];settled.planExplicit=true;}
    }
  };
  go=function(screen){if(screen==='parent'&&S.screen!=='parent')state().returnTo=S.screen;base.go(screen);};
  const mine=SCREENS.mine;
  SCREENS.mine=()=>mine().replace('<div class="hint">','<div class="hint"><button class="btn ghost p35-open" data-parent-report="open" onclick="ParentReport.open()">Parent report</button>');
  SCREENS.parent=()=>{
    const report=data(),disabled=report.stats.rounds?'':'disabled';
    return `<div class="hd p35-app-heading"><div class="pill title"><span class="ic">📄</span>Parent report</div><div class="sp"></div><span>Based on recorded choices</span></div>
      <div class="p35-viewport" tabindex="0" aria-label="Parent report preview">${V35Report.renderParentReport(report)}</div>
      <div class="hint p35-actions"><button class="btn ghost" onclick="ParentReport.back()">Back</button><div class="sp"></div><button class="btn ghost" data-report="html" onclick="ParentReport.download()" ${disabled}>Download HTML</button><button class="btn" data-report="pdf" onclick="ParentReport.print()" ${disabled}>Save PDF / Print</button></div>`;
  };
  render=function(){syncFeedback();base.render();document.body.classList.toggle('v35-parent',S.screen==='parent');};
  addEventListener('keydown',event=>{
    if(S.screen==='parent'&&(event.key==='Enter'||event.key===' ')){
      const button=event.target.closest('button');if(button){event.preventDefault();event.stopImmediatePropagation();button.click();}
    }
    if(S.screen==='parent'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(event.key))event.stopImmediatePropagation();
  },true);
  render();
})();
