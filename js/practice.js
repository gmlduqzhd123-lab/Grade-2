/* 학생 기기: 혼자 복습하기. 기록은 이 기기의 브라우저에만 저장돼요. */
"use strict";
(()=>{
  const $=G2.$,esc=G2.esc;
  let rec=G2.load('me',{}); // {문제 번호:{last:1 맞음 / 0 틀림, ok:맞은 횟수, no:틀린 횟수}}
  let sem='1',subj='kor',run=null;
  const wrongList=()=>G2.questions.filter(q=>rec[q.id]&&rec[q.id].last===0);
  const start=(title,qs)=>{run={title,qs,i:0,missed:[]};G2.go('quiz')};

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
      const wrong=wrongList().length,done=G2.questions.filter(q=>rec[q.id]&&rec[q.id].last===1).length;
      el.innerHTML=G2.bar('혼자 복습하기')+`
        <div class="me-top">
          <button class="big-act go" id="me-today"><span class="act-pic">✏️</span><span><b>오늘의 10문제</b><small>여러 과목을 골고루 풀어요</small></span></button>
          <button class="big-act" id="me-wrong" ${wrong?'':'disabled'}><span class="act-pic">🔁</span><span><b>틀린 문제 다시 풀기</b><small>${wrong?`${wrong}문제가 기다려요`:'지금은 틀린 문제가 없어요'}</small></span></button>
        </div>
        <div class="me-head"><h2>주제 골라 풀기</h2><div class="filter" id="me-filter">
          <div class="seg"><button data-k="sem" data-v="1">1학기</button><button data-k="sem" data-v="2">2학기</button></div>
          <div class="seg subj"><button data-k="subj" data-v="kor">국어</button><button data-k="subj" data-v="math">수학</button><button data-k="subj" data-v="int">통합</button></div></div></div>
        <div class="units" id="me-topics"></div>
        <footer class="me-foot"><span>전체 ${G2.questions.length}문제 중 <b>${done}문제</b>를 맞혔어요</span><button class="btn small" id="me-reset" ${Object.keys(rec).length?'':'disabled'}>내 기록 지우기</button></footer>`;
      $('#me-today').onclick=()=>start('오늘의 10문제',today());
      $('#me-wrong').onclick=()=>start('틀린 문제 다시 풀기',G2.shuffle(wrongList()).slice(0,10));
      $('#me-filter').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.k==='sem')sem=b.dataset.v;else subj=b.dataset.v;drawTopics()};
      $('#me-topics').onclick=e=>{const b=e.target.closest('[data-topic]');if(b)start(G2.topic(b.dataset.topic).name,G2.shuffle(G2.questions.filter(q=>q.topic===b.dataset.topic)))};
      $('#me-reset').onclick=async()=>{if(await G2.ask('이 기기에 저장된 기록을 모두 지울까요? 지운 기록은 되돌릴 수 없어요.','지우기','그대로 두기')){rec={};G2.drop('me');G2.route()}};
      drawTopics();
    }
  };

  function question(){
    const q=run.qs[run.i],t=G2.topic(q.topic),opts=G2.shuffle([...q.opts]);
    $('#quiz').innerHTML=`
      <div class="steps" role="img" aria-label="${run.qs.length}문제 중 ${run.i+1}번째">${run.qs.map((x,i)=>`<i class="${i<run.i?(run.missed.includes(x)?'no':'ok'):i===run.i?'now':''}"></i>`).join('')}</div>
      <div class="q-tag">${G2.topicTag(t)} <span>${t.name}</span></div>
      <h2 class="q-text">${esc(q.q)}</h2>
      <div class="q-opts">${opts.map((o,k)=>`<button class="q-opt" data-k="${k}"><i>${k+1}</i><span>${esc(o)}</span></button>`).join('')}</div>
      <div id="q-after" aria-live="polite"></div>`;
    $('#quiz .q-opts').onclick=e=>{
      const b=e.target.closest('.q-opt');if(!b||b.disabled)return;
      const ok=opts[+b.dataset.k]===q.a,r=rec[q.id]||(rec[q.id]={ok:0,no:0});
      r.last=ok?1:0;r[ok?'ok':'no']++;G2.save('me',rec);
      if(!ok)run.missed.push(q);
      G2.sfx(ok?'correct':'wrong');
      G2.$$('#quiz .q-opt').forEach(x=>{x.disabled=true;if(opts[+x.dataset.k]===q.a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});
      const last=run.i===run.qs.length-1;
      $('#q-after').innerHTML=`<div class="note ${ok?'ok':'no'}"><p><b>${ok?'정답이에요!':`정답은 ‘${esc(q.a)}’`}</b>${esc(q.note)}</p><button class="btn mark" id="q-next">${last?'결과 보기':'다음 문제 ▶'}</button></div>`;
      $('#q-next').onclick=()=>{run.i++;last?result():question();window.scrollTo(0,0)};
      $('#q-after').scrollIntoView({block:'nearest',behavior:'smooth'});
    };
  }
  function result(){
    const n=run.qs.length,ok=n-run.missed.length,missed=run.missed;
    $('#quiz').innerHTML=`
      <div class="result"><div class="owl">${G2.pic.owl}</div><h2>${n}문제 중 <em>${ok}문제</em>를 맞혔어요!</h2>
      <p>${missed.length?'틀린 문제는 다시 보면 더 오래 기억해요.':'모두 맞혔어요. 정말 멋져요!'}</p>
      <div class="row">${missed.length?'<button class="btn mark" id="r-wrong">틀린 문제 다시 풀기</button>':''}<button class="btn" data-go="me">다른 문제 고르기</button></div></div>
      ${missed.length?`<ul class="missed">${missed.map(q=>`<li><span>${esc(q.q)}</span><b>${esc(q.a)}</b><small>${esc(q.note)}</small></li>`).join('')}</ul>`:''}`;
    if(missed.length)$('#r-wrong').onclick=()=>{run={title:'틀린 문제 다시 풀기',qs:G2.shuffle([...missed]),i:0,missed:[]};G2.route()};
    else{G2.confetti();G2.sfx('fanfare')}
  }
  G2.screens.quiz={
    cls:'me quiz-screen',
    render(el){
      if(!run||run.i>=run.qs.length){location.replace('#/me');return}
      el.innerHTML=G2.bar(esc(run.title),'me')+'<div id="quiz"></div>';question();
    }
  };
})();
