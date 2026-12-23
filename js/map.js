/* 활동 2: 배움 지도 (카드로 찾기 · 한눈에 보기) */
"use strict";
(()=>{
  const $=G2.$;
  const open=new Set(G2.load('map',[],Array.isArray).filter(id=>G2.topic(id)));
  let sem='1',subj='kor',mode='card';
  const all=()=>G2.topics.filter(t=>t.grade===G2.viewGrade()),opens=()=>all().filter(t=>open.has(t.id)).length;
  const scope=()=>mode==='mind'?all():all().filter(t=>t.sem===sem&&t.subj===subj);
  const keep=()=>G2.save('map',[...open]);

  const W=1800,H=900,CW=226,CH=58,GAP=10,PAD=12;
  const POS={kor:{at:[690,450],side:-1,sem:{1:[540,235],2:[540,665]}},math:{at:[1110,255],side:1,sem:{1:[1260,140],2:[1260,372]}},int:{at:[1110,705],side:1,sem:{1:[1260,610],2:[1260,800]}}};
  const curve=(a,b)=>{const m=(a[0]+b[0])/2;return `M${a[0]} ${a[1]}C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}`};
  function mind(){
    let lines='',nodes=`<div class="mn root" style="left:900px;top:450px">${G2.viewGrade()}학년<br>공부</div>`;
    for(const k in POS){
      const p=POS[k];lines+=`<path class="${k}" d="${curve([900,450],p.at)}" stroke-width="12"/>`;
      nodes+=`<div class="mn subj ${k}" style="left:${p.at[0]}px;top:${p.at[1]}px">${G2.SUBJ[k].name}</div>`;
      for(const s in p.sem){
        const at=p.sem[s],items=all().filter(t=>t.sem===s&&t.subj===k),rows=Math.ceil(items.length/2);
        const w=CW*2+GAP+PAD*2,h=rows*CH+(rows-1)*GAP+PAD*2,x=p.side<0?at[0]-64-w:at[0]+64,y=at[1]-h/2;
        lines+=`<path class="${k}" d="${curve(p.at,at)}M${at[0]} ${at[1]}H${at[0]+p.side*64}" stroke-width="7"/>`;
        nodes+=`<div class="mn sem ${k}" style="left:${at[0]}px;top:${at[1]}px">${s}학기</div><div class="mbox ${k}" style="left:${x}px;top:${y}px;width:${w}px">${items.map(t=>`<button class="chip ${open.has(t.id)?'open':''} ${t.name.length>10?'long':''}" data-id="${t.id}" aria-label="${open.has(t.id)?t.name:'아직 안 연 주제: '+t.hint}"><span>${t.icon}</span><b>${open.has(t.id)?t.name:'?'}</b></button>`).join('')}</div>`;
      }
    }
    return `<div class="mstage"><svg viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" aria-hidden="true">${lines}</svg>${nodes}</div>`;
  }
  function fit(){const b=$('.mind'),s=$('.mstage');if(s)s.style.transform=`translate(-50%,-50%) scale(${Math.min(b.clientWidth/W,b.clientHeight/H)})`}
  const draw=()=>G2.keepFocus(paint);
  function paint(){
    const items=scope(),opened=items.filter(t=>open.has(t.id)).length;
    $('#map-body').innerHTML=mode==='mind'?`<div class="mind">${mind()}</div>`
      :`<div class="topics n${items.length} ${subj}">${items.map(t=>{const o=open.has(t.id);const e=`<span class="e" aria-hidden="true">${t.icon}</span>`;return o?`<div class="topic open">${e}<b>${t.name}</b><span class="l">${G2.keep(t.learn)}</span><button class="btn small" data-solve="${t.id}" aria-label="${t.name} 문제 풀기">문제 풀기</button></div>`:`<button class="topic" data-id="${t.id}">${e}<span class="h">${t.hint}</span><span class="q">?</span></button>`}).join('')}</div>`;
    fit();
    $('#map-count').textContent=`${opens()} / ${all().length}`;
    $('#m-open').disabled=opened===items.length;$('#m-cover').disabled=!opened;
    $('#map-filter').hidden=mode==='mind';
    G2.pressed('#map-tools',{mode,sem,subj,view:G2.viewGrade()});
  }
  function change(fn){
    const before=opens(),n=all().length;fn();keep();draw();
    if(before<n&&opens()===n){G2.confetti(140);G2.sfx('fanfare')}
  }
  G2.screens.map={
    cls:'full map-screen',graded:true,
    render(el){
      el.innerHTML=G2.bar(G2.withGrade('배움 지도'),'','<span class="count">연 카드 <b id="map-count"></b></span>')+`
        <div class="tools" id="map-tools">
          <div class="seg" role="group" aria-label="보는 방법"><button data-k="mode" data-v="card">카드로 찾기</button><button data-k="mode" data-v="mind">한눈에 보기</button></div>${G2.viewSeg()}
          <div class="filter" id="map-filter">${G2.semSeg}${G2.subjSeg()}</div>
          <div class="tail"><button class="btn small" id="m-open">모두 열기</button><button class="btn small" id="m-cover">다시 덮기</button></div>
        </div>
        <div id="map-body"></div>`;
      $('#map-tools').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const {k,v}=b.dataset;if(k==='mode')mode=v;else if(k==='view')G2.setView(v);else if(k==='sem')sem=v;else subj=v;draw()};
      $('#map-body').onclick=e=>{
        const s=e.target.closest('[data-solve]');if(s){G2.sfx('click');G2.solveTopic(s.dataset.solve);return}
        const b=e.target.closest('[data-id]');if(!b)return;
        if(!open.has(b.dataset.id)){G2.sfx('good');change(()=>open.add(b.dataset.id));G2.focus($(`[data-solve="${b.dataset.id}"]`));return}
        const t=G2.topic(b.dataset.id),box=G2.openModal(`<div class="topic-pop ${t.subj}"><span class="e">${t.icon}</span><h2>${t.name}</h2><p>${G2.keep(t.learn)}</p></div><div class="row"><button class="btn" id="m-close">닫기</button><button class="btn" id="m-send">태블릿으로 보내기</button><button class="btn mark" id="m-solve">문제 풀기</button></div>`,'center');
        $('#m-close',box).onclick=G2.closeModal;$('#m-solve',box).onclick=()=>G2.solveTopic(t.id);$('#m-send',box).onclick=()=>G2.sendTopic(t.id);
      };
      $('#m-open').onclick=()=>change(()=>scope().forEach(t=>open.add(t.id)));
      $('#m-cover').onclick=()=>change(()=>scope().forEach(t=>open.delete(t.id)));
      addEventListener('resize',fit);draw();
    },
    leave(){removeEventListener('resize',fit)}
  };
})();
