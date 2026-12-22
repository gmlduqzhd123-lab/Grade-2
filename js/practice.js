/* 학생 기기: 혼자 복습하기. 기록은 이 기기의 브라우저에만 저장돼요.
   run.kind : 'today'(오늘의 10문제, 마치면 도장) · 'free'(그 밖의 문제) · 'class'(배움 지도에서 다 함께, 기록하지 않아요) */
"use strict";
(()=>{
  const $=G2.$,esc=G2.esc;
  let rec=G2.load('me',{}); // {문제 번호:{last:1 맞음 / 0 틀림, ok:맞은 횟수, no:틀린 횟수}}
  let sem='1',subj='kor',run=null;
  const wrongList=()=>G2.questions.filter(q=>rec[q.id]&&rec[q.id].last===0);
  /* 풀던 문제: i는 다음에 풀 순서예요. 창을 닫아도 이어서 풀 수 있어요 */
  const keep=i=>{if(run.kind!=='class')G2.save('run',{title:run.title,kind:run.kind,i,ids:run.qs.map(q=>q.id),missed:run.missed.map(q=>q.id)})};
  const saved=()=>{
    const s=G2.load('run',null);if(!s)return null;
    const qs=s.ids.map(G2.question);if(!qs.length||qs.includes(undefined)){G2.drop('run');return null}
    return {title:s.title,kind:s.kind,i:s.i,qs,missed:s.missed.map(G2.question)};
  };
  const ready=(title,qs,kind='free')=>{run={title,qs,kind,i:0,missed:[]};keep(0)};
  const start=(...a)=>{ready(...a);if(G2.current===G2.screens.quiz)G2.route();else G2.go('quiz')};
  G2.solveTopic=id=>start(G2.topic(id).name,G2.shuffle(G2.questions.filter(q=>q.topic===id)),'class');

  /* 날짜 도장: 오늘의 10문제를 마친 날 */
  const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const days=()=>G2.load('days',[]);
  const week=()=>{
    const got=days(),t=new Date(),today=day(t);
    return `<section class="stamps"><h2>이번 주 도장</h2><ol>${['월','화','수','목','금','토','일'].map((n,i)=>{
      const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()-(t.getDay()+6)%7+i),on=got.includes(day(d));
      return `<li class="${day(d)===today?'today':''}" aria-label="${n}요일 ${on?'도장 있음':'도장 없음'}"><span>${n}</span><i>${on?`<em>${G2.pic.owl}</em>`:d.getDate()}</i></li>`}).join('')}</ol><p>모은 도장 <b>${got.length}개</b></p></section>`;
  };

  function today(){
    const wrong=G2.shuffle(wrongList()).slice(0,3),fresh=G2.spread(G2.questions.filter(q=>!rec[q.id]),10-wrong.length);
    const rest=G2.spread(G2.questions.filter(q=>rec[q.id]&&!wrong.includes(q)),10-wrong.length-fresh.length);
    return G2.shuffle([...wrong,...fresh,...rest]);
  }
  function drawTopics(){
    $('#me-topics').innerHTML=G2.topics.filter(t=>t.sem===sem&&t.subj===subj).map(t=>{
      const qs=G2.questions.filter(q=>q.topic===t.id),done=qs.filter(q=>rec[q.id]&&rec[q.id].last===1).length;
      return `<button class="unit ${t.subj} ${done===qs.length?'done':''}" data-topic="${t.id}"><span class="e" aria-hidden="true">${t.icon}</span><b>${t.name}</b><span class="meter" aria-hidden="true"><i style="width:${done/qs.length*100}%"></i></span><span class="n">${done===qs.length?'다 맞혔어요!':`${qs.length}문제 중 ${done}개 맞힘`}</span></button>`;
    }).join('');
    G2.$$('#me-filter [data-k]').forEach(b=>{const on=({sem,subj})[b.dataset.k]===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  }
  G2.screens.me={
    cls:'me',
    render(el){
      rec=G2.load('me',{});const left=saved(),stamped=days().includes(day(new Date()));
      const wrong=wrongList().length,done=G2.questions.filter(q=>rec[q.id]&&rec[q.id].last===1).length;
      el.innerHTML=G2.bar('혼자 복습하기')+`${left?`
        <div class="resume"><span>풀던 문제가 있어요. <b>${esc(left.title)}</b> ${left.i<left.qs.length?`${left.qs.length}문제 중 ${left.i+1}번째`:'다 풀었어요'}</span><button class="btn mark" id="me-go">${left.i<left.qs.length?'이어서 풀기':'결과 보기'}</button></div>`:''}
        <div class="me-top">
          <button class="big-act go" id="me-today"><span class="act-pic">✏️</span><span><b>오늘의 10문제</b><small>${stamped?'오늘 도장을 받았어요. 또 풀어도 돼요':'다 풀면 오늘 도장을 받아요'}</small></span></button>
          <button class="big-act" id="me-wrong" ${wrong?'':'disabled'}><span class="act-pic">🔁</span><span><b>틀린 문제 다시 풀기</b><small>${wrong?`${wrong}문제가 기다려요`:'지금은 틀린 문제가 없어요'}</small></span></button>
        </div>
        ${week()}
        <div class="me-head"><h2>주제 골라 풀기</h2><div class="filter" id="me-filter">
          <div class="seg"><button data-k="sem" data-v="1">1학기</button><button data-k="sem" data-v="2">2학기</button></div>
          <div class="seg subj"><button data-k="subj" data-v="kor">국어</button><button data-k="subj" data-v="math">수학</button><button data-k="subj" data-v="int">통합</button></div></div></div>
        <div class="units" id="me-topics"></div>
        <footer class="me-foot"><span>전체 ${G2.questions.length}문제 중 <b>${done}문제</b>를 맞혔어요</span><button class="btn small" id="me-reset" ${Object.keys(rec).length||left||days().length?'':'disabled'}>내 기록 지우기</button></footer>`;
      $('#me-today').onclick=()=>start('오늘의 10문제',today(),'today');
      if(left)$('#me-go').onclick=()=>{run=left;G2.go('quiz')};
      $('#me-wrong').onclick=()=>start('틀린 문제 다시 풀기',G2.shuffle(wrongList()).slice(0,10));
      $('#me-filter').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.k==='sem')sem=b.dataset.v;else subj=b.dataset.v;drawTopics()};
      $('#me-topics').onclick=e=>{const b=e.target.closest('[data-topic]');if(b)start(G2.topic(b.dataset.topic).name,G2.shuffle(G2.questions.filter(q=>q.topic===b.dataset.topic)))};
      $('#me-reset').onclick=async()=>{if(await G2.ask('이 기기에 저장된 기록과 도장을 모두 지울까요? 지운 기록은 되돌릴 수 없어요.','지우기','그대로 두기')){rec={};run=null;['me','run','days'].forEach(G2.drop);G2.route()}};
      drawTopics();
    }
  };

  function question(){
    const q=run.qs[run.i],t=G2.topic(q.topic),opts=G2.shuffle([...q.opts]);
    $('#quiz').innerHTML=`
      <div class="steps" role="img" aria-label="${run.qs.length}문제 중 ${run.i+1}번째">${run.qs.map((x,i)=>`<i class="${i<run.i?(run.missed.includes(x)?'no':'ok'):i===run.i?'now':''}"></i>`).join('')}</div>
      <div class="q-top"><div class="q-tag">${G2.topicTag(t)} <span>${t.name}</span></div>${G2.canSay()?'<button class="btn small" id="q-say">🔊 읽어 주기</button>':''}</div>
      <h2 class="q-text">${esc(q.q)}</h2>
      <div class="q-opts">${opts.map((o,k)=>`<button class="q-opt" data-k="${k}"><i>${k+1}</i><span>${esc(o)}</span></button>`).join('')}</div>
      <div id="q-after" aria-live="polite"></div>`;
    const say=$('#q-say');let saying=false;
    if(say)say.onclick=()=>{
      if(saying){G2.hush();return}
      if(!G2.canSay()){G2.toast('이 기기에는 한국어 목소리가 없어요');say.remove();return}
      G2.say(G2.speakable(q,opts),()=>{saying=false;say.textContent='🔊 읽어 주기'});saying=true;say.textContent='■ 그만 읽기';
    };
    $('#quiz .q-opts').onclick=e=>{
      const b=e.target.closest('.q-opt');if(!b||b.disabled)return;
      G2.hush();const ok=opts[+b.dataset.k]===q.a;
      if(run.kind!=='class'){rec=G2.load('me',{});const r=rec[q.id]||(rec[q.id]={ok:0,no:0});r.last=ok?1:0;r[ok?'ok':'no']++;G2.save('me',rec)}
      if(!ok)run.missed.push(q);
      keep(run.i+1);
      G2.sfx(ok?'correct':'wrong');
      G2.$$('#quiz .q-opt').forEach(x=>{x.disabled=true;if(opts[+x.dataset.k]===q.a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});
      const last=run.i===run.qs.length-1;
      $('#q-after').innerHTML=`<div class="note ${ok?'ok':'no'}"><p><b>${ok?'정답이에요!':`정답은 ‘${esc(q.a)}’`}</b>${esc(q.note)}</p><button class="btn mark" id="q-next">${last?'결과 보기':'다음 문제 ▶'}</button></div>`;
      $('#q-next').onclick=()=>{G2.hush();run.i++;last?result():question();window.scrollTo(0,0)};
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
      ${missed.length?`<ul class="missed">${missed.map(q=>`<li><span>${esc(q.q)}</span><b>${esc(q.a)}</b><small>${esc(q.note)}</small></li>`).join('')}</ul>`:''}`;
    if(missed.length)$('#r-wrong').onclick=()=>start('틀린 문제 다시 풀기',G2.shuffle([...missed]),group?'class':'free');
    else{G2.confetti();G2.sfx('fanfare')}
  }
  G2.screens.quiz={
    cls:'me quiz-screen',
    render(el){
      if(!run||run.done)run=saved();
      if(!run){location.replace('#/me');return}
      const group=run.kind==='class';el.classList.toggle('together',group); // 전자칠판에서는 빙고 문제 창처럼 크게
      el.innerHTML=G2.bar(esc(run.title),group?'map':'me',group?G2.fullBtn():'')+`<div id="quiz" class="${group?'quiz':''}"></div>`;
      run.i<run.qs.length?question():result();
    },
    leave(){G2.hush()}
  };
  /* 빙고 결과의 QR을 찍으면 오는 곳: #/again/문제번호들 */
  G2.screens.again={
    render(){
      const qs=G2.fromCodes(G2.arg);
      if(qs.length)ready('빙고에서 틀린 문제',qs);else G2.toast('문제를 찾지 못했어요. 여기서 골라 풀어요');
      location.replace(qs.length?'#/quiz':'#/me');
    }
  };
})();
