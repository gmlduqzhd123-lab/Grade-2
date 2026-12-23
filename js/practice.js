/* 학생 기기: 혼자 복습하기. 기록은 이 기기의 브라우저에만 저장돼요.
   run.kind : 'today'(오늘의 5문제나 10문제, 마치면 도장) · 'free'(그 밖의 문제) · 'class'(배움 지도에서 다 함께, 기록하지 않아요) */
"use strict";
(()=>{
  const $=G2.$,esc=G2.esc;
  /* 저장된 기록이나 불러온 파일에서 모양이 맞는 것만 골라요 */
  const count=n=>Number.isInteger(n)&&n>=0&&n<1e6?n:0;
  const cleanRec=o=>Object.fromEntries(Object.entries(G2.isObj(o)?o:{}).filter(([id,r])=>/^[0-9a-z]{1,8}$/.test(id)&&G2.isObj(r)&&(r.last===0||r.last===1)).map(([id,r])=>[id,{ok:count(r.ok),no:count(r.no),last:r.last}]));
  const cleanDays=a=>[...new Set((Array.isArray(a)?a:[]).filter(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)))].sort();
  const loadRec=()=>cleanRec(G2.load('me',{}));
  let rec=loadRec(); // {문제 번호:{last:1 맞음 / 0 틀림, ok:맞은 횟수, no:틀린 횟수}}
  let sem='1',subj='kor',run=null;
  const wrongList=()=>G2.myQuestions().filter(q=>rec[q.id]&&rec[q.id].last===0);
  /* 풀던 문제: i는 다음에 풀 순서예요. 창을 닫아도 이어서 풀 수 있어요 */
  const keep=i=>{if(run.kind!=='class')G2.save('run',{title:run.title,kind:run.kind,i,ids:run.qs.map(q=>q.id),missed:run.missed.map(q=>q.id)})};
  const saved=()=>{
    const s=G2.load('run',null,s=>G2.isObj(s)&&typeof s.title==='string'&&Array.isArray(s.ids)&&Array.isArray(s.missed)&&Number.isInteger(s.i)&&s.i>=0&&s.i<=s.ids.length);if(!s)return null;
    const qs=s.ids.map(G2.question);if(!qs.length||qs.includes(undefined)){G2.drop('run');return null}
    return {title:s.title,kind:s.kind==='today'?'today':'free',i:s.i,qs,missed:s.missed.map(G2.question).filter(Boolean)};
  };
  const ready=(title,qs,kind='free',topic='')=>{run={title,qs,kind,topic,i:0,missed:[]};keep(0)};
  const start=(...a)=>{ready(...a);if(G2.current===G2.screens.quiz)G2.route();else G2.go('quiz')};
  const topicSet=id=>[G2.topic(id).name,G2.shuffle(G2.questions.filter(q=>q.topic===id))];
  G2.solveTopic=id=>start(...topicSet(id),'class',id);

  /* 날짜 도장: 오늘의 문제를 마친 날 */
  const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const days=()=>cleanDays(G2.load('days',[]));
  const week=()=>{
    const got=days(),t=new Date(),today=day(t);
    return `<section class="stamps"><h2>이번 주 도장</h2><ol>${['월','화','수','목','금','토','일'].map((n,i)=>{
      const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()-(t.getDay()+6)%7+i),on=got.includes(day(d));
      return `<li class="${day(d)===today?'today':''}" aria-label="${n}요일 ${on?'도장 있음':'도장 없음'}"><span>${n}</span><i>${on?`<em>${G2.pic.owl}</em>`:d.getDate()}</i></li>`}).join('')}</ol><p>모은 도장 <b>${got.length}개</b></p></section>`;
  };

  function today(){
    const n=G2.daily(),wrong=G2.shuffle(wrongList()).slice(0,Math.ceil(n*.3)),fresh=G2.spread(G2.myQuestions().filter(q=>!rec[q.id]),n-wrong.length);
    const rest=G2.spread(G2.myQuestions().filter(q=>rec[q.id]&&!wrong.includes(q)),n-wrong.length-fresh.length);
    return G2.shuffle([...wrong,...fresh,...rest]);
  }
  function drawTopics(){
    $('#me-topics').innerHTML=G2.topics.filter(t=>t.grade===G2.viewGrade()&&t.sem===sem&&t.subj===subj).map(t=>{
      const qs=G2.questions.filter(q=>q.topic===t.id),done=qs.filter(q=>rec[q.id]&&rec[q.id].last===1).length;
      return `<button class="unit ${t.subj} ${done===qs.length?'done':''}" data-topic="${t.id}"><span class="e" aria-hidden="true">${t.icon}</span><b>${t.name}</b><span class="meter" aria-hidden="true"><i style="width:${done/qs.length*100}%"></i></span><span class="n">${done===qs.length?'다 맞혔어요!':`${qs.length}문제 중 ${done}개 맞힘`}</span></button>`;
    }).join('');
    G2.pressed('#me-filter',{sem,subj,view:G2.viewGrade()});
  }

  /* 기록 지우기와 옮기기 */
  const wipe=()=>{rec={};run=null;sem='1';subj='kor';['me','run','days'].forEach(G2.drop);G2.save('wiped',Date.now());G2.route()};
  /* 다른 창에서 기록을 지우면 이 창에 남은 앞 친구 기록도 지워요 */
  addEventListener('storage',e=>{
    if(e.key!=='g2_wiped')return;
    rec={};sem='1';subj='kor';if(run&&run.kind==='class')return;
    run=null;if([G2.screens.me,G2.screens.quiz].includes(G2.current))G2.go('me');
  });
  function saveFile(){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'grade2-review',v:1,me:rec,days:days()})],{type:'application/json'}));
    a.download=`1-2학년복습-기록-${day(new Date())}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  /* 같은 문제는 더 많이 푼 기록을 남겨서, 같은 파일을 두 번 불러와도 늘어나지 않아요 */
  async function loadFile(file){
    let d=null;try{if(file.size<1e6)d=JSON.parse(await file.text())}catch(e){}
    if(!G2.isObj(d)||d.app!=='grade2-review'||!G2.isObj(d.me)||!Array.isArray(d.days)){G2.toast(G2.NAME+' 기록 파일이 아니에요. 지금 기록은 그대로예요');return}
    if(d.v!==1){G2.toast('더 새로운 앱에서 만든 파일이에요. 앱을 새로고침한 뒤 다시 해 주세요');return}
    const got=cleanRec(d.me),stamps=cleanDays(d.days),n=r=>r.ok+r.no,now=loadRec();
    if(!(await G2.ask(`푼 문제 ${Object.keys(got).length}개와 도장 ${stamps.length}개를 지금 기록에 더할까요?`,'불러오기','그만두기')))return;
    for(const id in got)if(!now[id]||n(got[id])>n(now[id]))now[id]=got[id];
    rec=now;G2.save('me',rec);G2.save('days',cleanDays([...days(),...stamps]));G2.route();G2.toast('기록을 불러왔어요');
  }
  function manage(){
    const any=Object.keys(rec).length||days().length;
    const box=G2.openModal(`<h2>기록 관리</h2><p>기록은 이 기기의 이 브라우저에만 있어요. 기기를 바꿀 때는 파일로 옮겨요.</p>
      <div class="stack"><button class="btn" id="f-save" ${any?'':'disabled'}>파일로 저장하기</button><button class="btn" id="f-load">파일에서 불러오기</button><input type="file" id="f-pick" accept=".json,application/json" aria-label="기록 파일" hidden><button class="btn" id="me-reset" ${any||saved()?'':'disabled'}>내 기록 지우기</button></div>
      <div class="row"><button class="btn mark" id="m-close">닫기</button></div>`,'narrow');
    $('#m-close',box).onclick=G2.closeModal;$('#f-save',box).onclick=saveFile;$('#f-load',box).onclick=()=>$('#f-pick',box).click();
    $('#f-pick',box).onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadFile(f)};
    $('#me-reset',box).onclick=async()=>{if(await G2.ask('이 기기에 저장된 기록과 도장을 모두 지울까요? 지운 기록은 되돌릴 수 없어요.','지우기','그대로 두기'))wipe()};
  }
  G2.screens.me={
    cls:'me',graded:true,
    render(el){
      /* 학생 접속 QR(#/me/1)로 오면 그 학년으로 */
      if(G2.canGrade(G2.arg)){G2.setGrade(G2.arg);location.replace('#/me');return}
      rec=loadRec();const left=saved(),any=Object.keys(rec).length||left||days().length,stamped=days().includes(day(new Date()));
      const wrong=wrongList().length,mine=G2.myQuestions(),done=mine.filter(q=>rec[q.id]&&rec[q.id].last===1).length;
      el.innerHTML=G2.bar(G2.withGrade('혼자 복습하기'),'',any?'<button class="btn small" id="me-next">다음 친구에게</button>':'')+`${any?'':'<ol class="first"><li>노란 단추를 눌러요</li><li>알맞은 답을 골라요</li><li>다 풀면 도장을 받아요</li></ol>'}${left?`
        <div class="resume"><span>풀던 문제가 있어요. <b>${esc(left.title)}</b> ${left.i<left.qs.length?`${left.qs.length}문제 중 ${left.i+1}번째`:'다 풀었어요'}</span><button class="btn mark" id="me-go">${left.i<left.qs.length?'이어서 풀기':'결과 보기'}</button></div>`:''}
        <div class="me-top">
          <button class="big-act go" id="me-today"><span class="act-pic">✏️</span><span><b>오늘의 ${G2.daily()}문제</b><small>${stamped?'오늘 도장을 받았어요. 또 풀어도 돼요':'다 풀면 오늘 도장을 받아요'}</small></span></button>
          <button class="big-act" id="me-wrong" ${wrong?'':'disabled'}><span class="act-pic">🔁</span><span><b>틀린 문제 다시 풀기</b><small>${wrong?`${wrong}문제가 기다려요`:'지금은 틀린 문제가 없어요'}</small></span></button>
        </div>
        ${week()}
        ${G2.canPlay()?`<div class="plays">${G2.playBtns()}</div>`:''}
        <div class="me-head"><h2>주제 골라 풀기</h2><div class="filter" id="me-filter">${G2.viewSeg()}${G2.semSeg}${G2.subjSeg()}</div></div>
        <div class="units" id="me-topics"></div>
        <footer class="me-foot"><span>${G2.gradeName()||'전체'} ${mine.length}문제 중 <b>${done}문제</b>를 맞혔어요</span><button class="btn small" id="me-manage">기록 관리</button></footer>`;
      $('#me-today').onclick=()=>start(`오늘의 ${G2.daily()}문제`,today(),'today');
      if(left)$('#me-go').onclick=()=>{run=left;G2.go('quiz')};
      $('#me-wrong').onclick=()=>start('틀린 문제 다시 풀기',G2.shuffle(wrongList()).slice(0,G2.daily()));
      $('#me-filter').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const {k,v}=b.dataset;if(k==='view')G2.setView(v);else if(k==='sem')sem=v;else subj=v;drawTopics()};
      $('#me-topics').onclick=e=>{const b=e.target.closest('[data-topic]');if(b)start(...topicSet(b.dataset.topic))};
      $('#me-manage').onclick=manage;
      if(any)$('#me-next').onclick=async()=>{if(await G2.ask('다음 친구에게 넘길까요? 내가 푼 기록과 도장은 모두 지워져요.','지우고 넘기기','그대로 두기')){wipe();G2.toast('새 친구가 시작할 수 있어요')}};
      drawTopics();
    }
  };

  function question(){
    const q=run.qs[run.i],t=G2.topic(q.topic),opts=G2.shuffle([...q.opts]),since=Date.now();
    /* 1학년이 혼자 풀 때는 크게 보여 주고, 문제와 보기를 하나씩 들을 수 있어요 */
    const easy=q.grade==='1'&&run.kind!=='class',ears=G2.canSay(),each=easy&&ears&&G2.canSayOpts(q);
    $('#quiz').classList.toggle('easy',easy);
    $('#quiz').innerHTML=`
      <div class="steps" role="img" aria-label="${run.qs.length}문제 중 ${run.i+1}번째">${run.qs.map((x,i)=>`<i class="${i<run.i?(run.missed.includes(x)?'no':'ok'):i===run.i?'now':''}"></i>`).join('')}</div>
      <div class="q-top"><div class="q-tag">${G2.topicTag(t)} <span>${t.name}</span></div><div class="q-help">${opts.length>2?'<button class="btn small" id="q-hint">💡 힌트</button>':''}${ears&&!easy?'<button class="btn small" id="q-say">🔊 읽어 주기</button>':''}</div></div>
      ${G2.askHtml(q,ears&&easy?'<button class="ear" id="q-say">🔊<b>듣기</b></button>':'')}
      <div class="${G2.optsClass(q)}">${opts.map((o,k)=>{const b=`<button class="q-opt" data-k="${k}"><i>${k+1}</i>${G2.optHtml(q,o)}</button>`;return each?`<div class="q-cell">${b}<button class="ear" data-ear="${k}" aria-label="${k+1}번 보기 듣기">🔊</button></div>`:b}).join('')}</div>
      <div id="q-after" aria-live="polite"></div>`;
    G2.focus($('.q-text'));
    /* 힌트: 누를 때마다 틀린 보기를 하나씩 지우고, 두 개는 남겨요 */
    const hint=$('#q-hint'),open=()=>G2.$$('#quiz .q-opt:not(:disabled)');
    if(hint)hint.onclick=()=>{
      const x=G2.pick(open().filter(b=>opts[+b.dataset.k]!==q.a));x.disabled=true;x.classList.add('out');G2.sfx('flip');
      if(open().length<3){hint.disabled=true;G2.focus($('.q-text'))}
    };
    /* 읽어 주기. 읽는 동안 그 단추는 멈춤 단추가 되고, 읽고 있는 글에 표시가 돼요 */
    const label=[easy?'🔊<b>듣기</b>':'🔊 읽어 주기',easy?'■<b>그만</b>':'■ 그만 읽기'];let by=null;
    const mark=el=>{G2.$$('#quiz .saying').forEach(x=>x.classList.remove('saying'));if(el)el.classList.add('saying')};
    const listen=(btn,parts,spots,face=['🔊','■'])=>{
      if(by===btn){G2.hush();return}
      if(!G2.canSay()){G2.toast('이 기기에는 한국어 목소리가 없어요');G2.$$('#quiz .ear,#q-say').forEach(x=>x.remove());return}
      const at=parts.map((t,i)=>[t,spots[i]]).filter(x=>x[0]);
      G2.say(at.map(x=>x[0]),()=>{by=null;btn.innerHTML=face[0];mark()},{rate:easy?.8:.9,on:i=>mark(at[i][1])});by=btn;btn.innerHTML=face[1];
    };
    const say=$('#q-say');
    if(say)say.onclick=()=>listen(say,G2.speakable(q,opts,G2.$$('#quiz .q-opt.out').map(b=>+b.dataset.k)),[$('#quiz .q-text'),...G2.$$('#quiz .q-opt')],label);
    $('#quiz .q-opts').onclick=e=>{
      const ear=e.target.closest('[data-ear]');if(ear){listen(ear,[G2.sayOpt(opts[+ear.dataset.ear])],[ear.previousElementSibling]);return}
      const b=e.target.closest('.q-opt');if(!b||b.disabled||G2.tooSoon(e,since))return;
      G2.hush();if(hint)hint.disabled=true;const ok=opts[+b.dataset.k]===q.a;
      if(run.kind!=='class'){rec=loadRec();const r=rec[q.id]||(rec[q.id]={ok:0,no:0});r.last=ok?1:0;r[ok?'ok':'no']++;G2.save('me',rec)}
      if(!ok)run.missed.push(q);
      keep(run.i+1);
      G2.sfx(ok?'correct':'wrong');
      G2.$$('#quiz .q-opt').forEach(x=>{x.disabled=true;if(opts[+x.dataset.k]===q.a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});
      const last=run.i===run.qs.length-1;
      $('#q-after').innerHTML=`<div class="note ${ok?'ok':'no'}">${easy&&ears?'<button class="ear" id="q-why" aria-label="풀이 듣기">🔊</button>':''}<p><b>${ok?'정답이에요!':q.only?`정답은 ${opts.indexOf(q.a)+1}번이에요`:G2.text(`정답은 ‘${q.a}’`)}</b>${G2.text(q.note)}</p><button class="btn mark" id="q-next">${last?'결과 보기':'다음 문제 ▶'}</button></div>`;
      const next=$('#q-next'),why=$('#q-why');G2.focus(next);
      if(why)why.onclick=()=>listen(why,[G2.sayOpt(q.note)],[$('#q-after .note p')]);
      next.onclick=()=>{next.onclick=null;G2.hush();run.i++;last?result():question();window.scrollTo(0,0)};
      $('#q-after').scrollIntoView({block:'nearest',behavior:'smooth'});
    };
  }
  function result(){
    const n=run.qs.length,ok=n-run.missed.length,missed=run.missed,group=run.kind==='class',stamp=run.kind==='today';
    run.done=true;if(!group)G2.drop('run');
    if(stamp){const got=days(),t=day(new Date());if(!got.includes(t))G2.save('days',[...got,t])}
    $('#quiz').innerHTML=`
      <div class="result"><div class="owl">${G2.pic.owl}</div><h2>${n}문제 중 <em>${ok}문제</em>를 맞혔어요!</h2>
      <p>${missed.length?'틀린 문제는 다시 보면 더 오래 기억해요.':'모두 맞혔어요. 정말 멋져요!'}</p>
      <div class="row">${missed.length?'<button class="btn mark" id="r-wrong">틀린 문제 다시 풀기</button>':''}<button class="btn" data-go="${group?'map':'me'}">${group?'배움 지도로':'다른 문제 고르기'}</button></div></div>${stamp?`<div class="got"><h2>오늘 도장을 받았어요!</h2>${week()}</div>`:''}
      ${missed.length?`<ul class="missed">${missed.map(q=>`<li><span>${G2.text(q.q)}</span><b>${G2.answerPic(q)}${G2.text(q.a)}</b><small>${G2.text(q.note)}</small></li>`).join('')}</ul>`:''}`;
    if(missed.length)$('#r-wrong').onclick=()=>start('틀린 문제 다시 풀기',G2.shuffle([...missed]),group?'class':'free');
    G2.focus($('.result h2'));
    if(!missed.length){G2.confetti();G2.sfx('fanfare')}
  }
  G2.screens.quiz={
    cls:'me quiz-screen',
    render(el){
      if(!run||run.done)run=saved();
      if(!run){location.replace('#/me');return}
      const group=run.kind==='class';el.classList.toggle('together',group); // 전자칠판에서는 빙고 문제 창처럼 크게
      el.innerHTML=G2.bar(esc(run.title),group?'map':'me',group?`${run.topic?'<button class="btn small" id="q-send">태블릿으로 보내기</button>':''}${G2.fullBtn()}`:'')+`<div id="quiz" class="${group?'quiz':''}"></div>`;
      if(group&&run.topic)$('#q-send').onclick=()=>G2.sendTopic(run.topic);
      run.i<run.qs.length?question():result();
    },
    leave(){G2.hush()}
  };
  /* QR로 온 문제. 풀던 문제가 있으면 어느 것을 풀지 먼저 물어봐요 */
  const lost=msg=>{G2.toast(msg);location.replace('#/me')};
  async function fromQr(title,qs){
    if(!G2.grade)G2.setGrade(qs.every(q=>q.grade===qs[0].grade)?qs[0].grade:'all');
    const left=saved(),here=G2.current;$('#app').innerHTML=G2.bar(esc(title),'me');
    if(left&&left.i>0&&left.i<left.qs.length){
      const fresh=await G2.ask(`풀던 ‘${left.title}’ 문제가 있어요. 새 문제를 풀까요?`,'새 문제 풀기','풀던 문제 풀기');
      if(G2.current!==here)return;
      if(!fresh){run=left;location.replace('#/quiz');return}
    }
    ready(title,qs);location.replace('#/quiz');
  }
  /* 주제 QR을 찍으면 오는 곳: #/topic/주제번호 */
  G2.screens.topic={
    render(){
      const t=G2.topic(G2.arg);
      return t?fromQr(...topicSet(t.id)):lost('주제를 찾지 못했어요. 여기서 골라 풀어요');
    }
  };
  /* 빙고 결과의 QR을 찍으면 오는 곳: #/again/문제번호들 */
  G2.screens.again={
    render(){
      const qs=G2.fromCodes(G2.arg);
      return qs.length?fromQr('빙고에서 틀린 문제',qs):lost('문제를 찾지 못했어요. 여기서 골라 풀어요');
    }
  };
})();
