/* 학년 고르기: '1' · '2' · 'all'(1·2학년 모두). 고른 학년은 이 기기에 기억해요.
   아직 고르지 않았으면 G2.grade가 null이고, 모두 고른 것처럼 보여 줘요 */
"use strict";
(()=>{
  const NAMES={1:'1학년',2:'2학년',all:'1·2학년'};
  const have=['1','2'].filter(g=>G2.questions.some(q=>q.grade===g)),both=have.length>1;
  G2.canGrade=g=>g==='all'?both:have.includes(g);
  G2.setGrade=g=>{G2.grade=g;G2.save('grade',g)};
  G2.grade=G2.load('grade',null,G2.canGrade);
  if(!G2.grade&&!both)G2.grade=have[0];
  /* 1학년이 생기기 전부터 쓰던 기기는 2학년으로 이어 가요 */
  if(!G2.grade&&['me','run','days','map','bingo_game','bingo_setup'].some(k=>G2.load(k,null)!==null))G2.setGrade('2');

  /* 오늘의 문제 수. 1학년은 짧게 풀어요 */
  G2.daily=()=>G2.grade==='1'?5:10;
  const mine=x=>!G2.grade||G2.grade==='all'||x.grade===G2.grade;
  G2.myTopics=()=>G2.topics.filter(mine);
  G2.myQuestions=()=>G2.questions.filter(mine);
  G2.myCards=()=>G2.cards.filter(c=>mine({grade:c.grade||'2'}));

  const seg=(k,list)=>`<div class="seg" role="group" aria-label="학년">${list.map(g=>`<button data-k="${k}" data-v="${g}" ${G2.canGrade(g)?'':'disabled'}>${NAMES[g]}</button>`).join('')}</div>`;
  G2.gradeSeg=()=>seg('grade',['1','2','all']);
  /* 1·2학년을 함께 고르면 배움 지도와 주제 목록은 한 학년씩 봐요 */
  let view='1';
  G2.viewGrade=()=>G2.grade&&G2.grade!=='all'?G2.grade:view;
  G2.setView=g=>{view=g};
  G2.viewSeg=()=>both&&(!G2.grade||G2.grade==='all')?seg('view',['1','2']):'';
  /* 두 학년이 다 있을 때만 학년을 써 줘요 */
  G2.gradeName=()=>both&&G2.grade?NAMES[G2.grade]:'';
  G2.withGrade=title=>G2.gradeName()?`${title} <small class="gr">${G2.gradeName()}</small>`:title;
  G2.tagName=(grade,subj,sem)=>both?`${grade}학년 ${sem} ${G2.SUBJ[subj].name}`:`${G2.SUBJ[subj].name} ${sem}`;
  G2.topicTag=t=>`<span class="tag ${t.subj}">${G2.tagName(t.grade,t.subj,t.sem+'학기')}</span>`;

  /* 처음 온 기기에는 학년부터 물어봐요 */
  G2.askGrade=()=>{
    const box=G2.openModal(`<h2>몇 학년 공부를 할까요?</h2><div class="stack">${['1','2','all'].map(g=>`<button class="btn big" data-grade="${g}">${NAMES[g]}</button>`).join('')}</div><p>첫 화면에서 언제든 바꿀 수 있어요.</p>`,'narrow center');
    box.onclick=e=>{const b=e.target.closest('[data-grade]');if(!b)return;G2.sfx('click');G2.setGrade(b.dataset.grade);G2.route()};
  };
})();
