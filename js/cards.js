/* 활동 1: 그림 퀴즈 */
"use strict";
(()=>{
  const $=G2.$,seen=new Set();
  let list=[],cur=0,subj='all',hint=false,answer=false;
  const pickSubj=s=>{subj=s;list=G2.cards.filter(c=>s==='all'||c.subj===s);cur=0;hint=answer=false};
  const boxes=w=>[...w.split(' · ')[0]].map(c=>c===' '?'<i class="gap"></i>':'<i></i>').join('');
  const draw=newPic=>G2.keepFocus(()=>paint(newPic));
  function paint(newPic){
    const c=list[cur],s=G2.SUBJ[c.subj];
    if(newPic)$('#pic').innerHTML=c.pic;
    $('#picnum').textContent=`${cur+1} / ${list.length}`;
    $('#reveal').innerHTML=answer
      ?`<div class="answer ${c.subj}"><span class="tag ${c.subj}">${s.name} ${c.sem}</span><b>${c.word}</b><p>${G2.keep(c.note)}</p></div>`
      :hint?`<div class="hint"><span class="tag ${c.subj}">${s.name} ${c.sem}</span><div class="cells big">${boxes(c.word)}</div></div>`:'';
    $('#b-hint').textContent=hint?'힌트 닫기':'💡 힌트';$('#b-hint').disabled=answer;
    $('#b-ans').textContent=answer?'정답 가리기':'정답 보기';
    $('#b-prev').disabled=cur===0;$('#b-next').textContent=cur===list.length-1?'처음으로 ↻':'다음 ▶';
    $('#dots').innerHTML=list.map((x,i)=>`<button class="dot ${i===cur?'on':''} ${seen.has(x)?'done':''}" data-i="${i}" aria-label="${i+1}번 그림${seen.has(x)?', 본 그림':''}" ${i===cur?'aria-current="true"':''}>${i+1}</button>`).join('');
    G2.pressed('#card-subj',{subj});
  }
  const move=i=>{cur=(i+list.length)%list.length;hint=answer=false;draw(true)};
  const prev=()=>{if(cur>0)move(cur-1)},next=()=>move(cur+1);
  const toggle=()=>{answer=!answer;if(answer){seen.add(list[cur]);G2.sfx('good')}draw()};
  G2.screens.cards={
    cls:'full cards-screen',
    render(el){
      if(!list.length)pickSubj('all');
      el.innerHTML=G2.bar('그림 퀴즈','',`${G2.fullBtn()}<div id="card-subj">${G2.subjSeg(true)}</div>`)+`
        <div class="stage">
          <div class="picbox"><span class="picnum" id="picnum"></span><div class="pic" id="pic"></div></div>
          <div class="side">
            <h2>이 그림을 보면 어떤 공부가 떠오르나요?</h2>
            <div id="reveal" aria-live="polite"></div>
            <div class="pair"><button class="btn" id="b-hint"></button><button class="btn mark" id="b-ans"></button></div>
            <div class="pair"><button class="btn" id="b-prev">◀ 이전</button><button class="btn" id="b-next"></button></div>
          </div>
        </div>
        <div class="dots" id="dots"></div>`;
      $('#card-subj').onclick=e=>{const b=e.target.closest('[data-v]');if(b){pickSubj(b.dataset.v);draw(true)}};
      $('#dots').onclick=e=>{const b=e.target.closest('.dot');if(b)move(+b.dataset.i)};
      $('#b-hint').onclick=()=>{hint=!hint;draw()};
      $('#b-ans').onclick=toggle;$('#b-prev').onclick=prev;$('#b-next').onclick=next;
      el.onclick=e=>{if(e.detail)document.activeElement.blur()}; // 손으로 누른 뒤에도 스페이스로 정답을 열 수 있게
      const box=$('.picbox');let sx=null,sy=0;
      box.onpointerdown=e=>{sx=e.clientX;sy=e.clientY};
      box.onpointercancel=()=>sx=null;
      box.onpointerup=e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>80&&Math.abs(dx)>Math.abs(dy)*1.5)dx<0?next():prev()};
      draw(true);
    },
    /* 키보드와 발표용 리모컨 */
    key(e){
      if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();next()}
      else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();prev()}
      else if(e.key===' '&&!(document.activeElement&&document.activeElement.matches('button'))){e.preventDefault();toggle()}
    }
  };
})();
