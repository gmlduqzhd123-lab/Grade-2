/* 활동 3: 빙고 땅따먹기
   S 가 게임의 모든 상태예요. 바뀔 때마다 저장해서 창을 닫아도 이어서 할 수 있어요.
   S.phase : null(칸 고르기) · 'ask'(문제 푸는 중, 내용은 S.ask) · 'cards'(보상 카드) · 'team:카드'(팀 고르기) · 'answer:칸:정답여부'(답을 고른 직후) · 'advance'(차례 넘기기 직전) */
"use strict";
(()=>{
const $=G2.$,$$=G2.$$,esc=G2.esc,sfx=G2.sfx,pick=G2.pick;
const TEAMS=[
  {name:'1모둠',emoji:'🦊',color:'#C4382B',dark:'#9E2B21'},
  {name:'2모둠',emoji:'🐳',color:'#2B6CC4',dark:'#1B4888'},
  {name:'3모둠',emoji:'🐸',color:'#237A4B',dark:'#1A5C39'},
  {name:'4모둠',emoji:'🦄',color:'#8A56C2',dark:'#5D3589'}
];
const EMOJIS=['🦊','🐳','🐸','🦄','🐯','🐼','🐰','🐻','🐧','🐙','🦁','🐲','🐱','🐶','🐥','🦖','🐨','🐝','🦉','🐹'];
const TILE=10,BINGO=30,GOLD=3,CHANCE=5; // CHANCE: 다른 모둠이 틀린 문제를 이어서 맞혔을 때
const BEHIND=30; // 꼴찌 모둠이 1위와 이만큼 벌어지면 역전 찬스가 나와요
const REWARDS=[
  {id:'pts10',kind:'good',icon:'💰',name:'보너스 +10',desc:'보너스 점수 10점을 받아요.',w:10},
  {id:'pts20',kind:'good',icon:'💎',name:'보너스 +20',desc:'보너스 점수 20점을 받아요.',w:6},
  {id:'dice',kind:'good',icon:'🎲',name:'행운 주사위',desc:'주사위를 굴려 나온 눈 × 5점을 받아요.',w:6},
  {id:'grab',kind:'good',icon:'🚩',name:'땅따먹기',desc:'우리 땅과 붙어 있는 빈 칸 하나를 문제 없이 차지해요.',w:10},
  {id:'steal',kind:'good',icon:'🗡️',name:'땅 뺏기',desc:'다른 팀의 칸 하나를 빼앗아 우리 땅으로 만들어요.',w:6},
  {id:'swap',kind:'good',icon:'🔄',name:'칸 바꾸기',desc:'우리 칸 하나와 다른 팀 칸 하나를 맞바꿔요.',w:6},
  {id:'shield',kind:'good',icon:'🛡️',name:'방패',desc:'다른 팀의 공격을 한 번 막아요.',w:7},
  {id:'double',kind:'good',icon:'✨',name:'2배 찬스',desc:'다음에 문제를 맞히면 칸 점수를 한 번 더 받아요.',w:5},
  {id:'stealPts',kind:'good',icon:'🧲',name:'점수 자석',desc:'다른 팀 하나에게서 15점을 끌어와요.',w:5},
  {id:'share',kind:'good',icon:'🎁',name:'모두에게 선물',desc:'모든 팀이 10점씩 받아요. 사이좋게!',w:4},
  {id:'bomb',kind:'good',strong:true,icon:'💣',name:'폭탄',desc:'고른 칸과 위·아래·왼쪽·오른쪽의 다른 팀 칸을 빈 땅으로 만들어요.',w:3},
  {id:'scoreSwap',kind:'good',strong:true,icon:'🔀',name:'점수 바꾸기',desc:'다른 팀 하나와 지금 점수를 통째로 바꿔요.',w:2},
  {id:'comeback',kind:'good',icon:'🚀',name:'역전 카드',desc:'1위와 벌어진 점수의 절반을 받아요. <no-br>(10점~50점)</no-br>',w:0},
  {id:'none',kind:'bad',icon:'💨',name:'꽝!',desc:'아무 일도 일어나지 않아요. 다음 기회에!',w:6},
  {id:'minus10',kind:'bad',icon:'📉',name:'점수 −10',desc:'보너스 점수 10점을 잃어요.',w:5},
  {id:'quake',kind:'bad',icon:'🌋',name:'지진',desc:'방금 얻은 칸을 뺀 우리 칸 중 하나가 빈 땅이 돼요.',w:3},
  {id:'gift',kind:'bad',icon:'🤲',name:'인심 쓰기',desc:'다른 팀 하나를 골라 우리 점수 10점을 선물해요.',w:3},
  {id:'mission',kind:'bad',icon:'🎤',name:'벌칙 미션',desc:'팀이 함께 재미있는 미션을 해요.',w:5}
];
const MISSIONS=['팀 모두 일어나서 박수 10번 치기!','팀 모두 5초 동안 춤추기!','다른 팀을 보고 다 같이 “멋져요!” 외치기','우리 팀 이름을 넣어 응원 한마디 외치기','팀 모두 한 발로 서서 5초 버티기','선생님께 다 같이 손하트 보내기','우리 팀 응원 구호를 만들어 크게 외치기','동물 흉내 내기 (다른 팀이 무슨 동물인지 맞히기)','팀 모두 10초 동안 웃지 않기','오늘 배운 내용 한 가지를 큰 소리로 말하기'];
const ALL=[...Array(25).keys()];
const LINES=[...[0,1,2,3,4].map(r=>[0,1,2,3,4].map(c=>r*5+c)),...[0,1,2,3,4].map(c=>[0,1,2,3,4].map(r=>r*5+c)),[0,6,12,18,24],[4,8,12,16,20]];
const near=i=>{const r=i/5|0,c=i%5,n=[];if(r>0)n.push(i-5);if(r<4)n.push(i+5);if(c>0)n.push(i-1);if(c<4)n.push(i+1);return n};
const reward=id=>REWARDS.find(r=>r.id===id);

/* ================= 설정 ================= */
const DEF={count:4,time:30,timer:0,rounds:0,chance:true,rewards:true,comeback:true,penalties:false,strong:false,sem:'0',subj:'all'};
let setup=G2.load('bingo_setup',null,s=>Array.isArray(s.teams)&&s.teams.length===4&&s.teams.every(t=>G2.isObj(t)&&typeof t.name==='string'&&EMOJIS.includes(t.emoji)));
if(!setup)setup={teams:TEAMS.map(t=>({name:t.name,emoji:t.emoji}))};
setup.opt={...DEF,...setup.opt};
for(const k in DEF)if(typeof setup.opt[k]!==typeof DEF[k]||k==='count'&&![2,3,4].includes(setup.opt.count))setup.opt[k]=DEF[k];
if(!setup.rule){setup.rule=2;setup.opt.penalties=false} // 예전에 저장된 설정도 벌칙 카드는 한 번 꺼 둬요
const keepSetup=()=>G2.save('bingo_setup',setup);
function loadGame(){
  /* 저장된 값이 손상됐으면 하던 게임이 없는 것으로 봐요 */
  return G2.load('bingo_game',null,s=>{
    const n=s.teams.length,ok=k=>Number.isInteger(k)&&k>=0&&k<n;
    return s.v===2&&n>=2&&n<=4&&s.teams.every(t=>typeof t.name==='string'&&Number.isFinite(t.bonus))&&ok(s.turn)&&Number.isInteger(s.round)&&G2.isObj(s.opt)&&G2.isObj(s.stats)
      &&s.lines.length===12&&Array.isArray(s.log)&&Array.isArray(s.used)&&s.tiles.length===25&&s.tiles.every(t=>(t.owner===-1||ok(t.owner))&&(!t.q||G2.question(t.q)))
      &&(s.phase!=='ask'||G2.question(s.ask.q)&&ok(s.ask.who)&&Array.isArray(s.ask.opts)&&Array.isArray(s.ask.out))&&(s.phase!=='cards'||s.cards.every(c=>reward(c.id)))
      &&(!String(s.phase).startsWith('team:')||reward(s.phase.slice(5)))&&(!s.pending||['grab','steal','swap','bomb'].includes(s.pending.type));
  });
}
const OPTS=[
  ['time','수업 시간','시간이 되면 그 라운드까지만 해요',[[0,'없음'],[15,'15분'],[20,'20분'],[30,'30분']]],
  ['timer','문제 제한 시간','‘시작’을 누르면 줄어들어요',[[0,'없음'],[20,'20초'],[30,'30초'],[60,'60초']]],
  ['rounds','라운드 수','정한 만큼만 하고 끝나요',[[0,'끝까지'],[3,'3라운드'],[5,'5라운드']]],
  ['chance','도전 기회','틀리면 다른 모둠이 이어서 풀어요 (+'+CHANCE+'점)'],
  ['rewards','보상 카드','맞히면 카드 3장 중 1장을 골라요'],
  ['comeback','역전 찬스','많이 뒤진 꼴찌 모둠은 카드를 보고 골라요'],
  ['penalties','벌칙 카드','꽝, 점수 −10, 벌칙 미션이 섞여요'],
  ['strong','강력 카드','폭탄과 점수 바꾸기가 섞여요']
];
const drawSetup=()=>G2.keepFocus(paintSetup);
function paintSetup(){
  const o=setup.opt,n=G2.inScope(o.sem,o.subj).length;
  $('#t-count').innerHTML=[2,3,4].map(k=>`<button data-count="${k}" class="${o.count===k?'on':''}" aria-pressed="${o.count===k}">${k}팀</button>`).join('');
  $('#t-rows').innerHTML=setup.teams.slice(0,o.count).map((t,k)=>`<div class="team-row" style="--c:${TEAMS[k].color}"><button class="emo" data-emo="${k}" aria-label="${k+1}번째 팀 캐릭터 바꾸기">${t.emoji}</button><input data-name="${k}" maxlength="8" value="${esc(t.name)}" placeholder="${TEAMS[k].name}" aria-label="${k+1}번째 팀 이름"></div>`).join('');
  const seg=(key,list)=>`<div class="seg wide">${list.map(([v,l])=>`<button data-pick="${key}" data-v="${v}" class="${o[key]===v?'on':''}" aria-pressed="${o[key]===v}">${l}</button>`).join('')}</div>`;
  $('#q-pick').innerHTML=`${G2.canGrade('all')?`<h3>학년</h3><div id="b-grade">${G2.gradeSeg()}</div>`:''}<h3>학기</h3>${seg('sem',[['0','전체'],['1','1학기'],['2','2학기']])}<h3>과목</h3>${seg('subj',[['all','전체'],['kor','국어'],['math','수학'],['int','통합']])}
    <p class="info"><b>${n}문제</b> 중 25문제가 빙고판에 올라가요.<br>틀린 칸에는 남은 문제가 새로 들어가요.</p>`;
  if($('#b-grade'))G2.pressed('#b-grade',{grade:G2.grade});
  $('#o-rows').innerHTML=OPTS.map(([k,name,sub,list])=>`<label class="opt"><span>${name}<small>${sub}</small></span>${list?`<select data-opt="${k}">${list.map(([v,l])=>`<option value="${v}" ${o[k]===v?'selected':''}>${l}</option>`).join('')}</select>`:`<input type="checkbox" data-opt="${k}" ${o[k]?'checked':''} ${['comeback','penalties','strong'].includes(k)&&!o.rewards?'disabled':''}>`}</label>`).join('');
}
G2.screens.bingo={
  cls:'bingo-setup',graded:true,
  render(el){
    const saved=loadGame(),going=saved&&!saved.over;
    el.innerHTML=G2.bar('빙고 땅따먹기','','<button class="btn small" id="b-how">게임 방법</button>')+`
      ${going?`<div class="resume"><span>하던 게임이 있어요. ${saved.round}라운드, ${esc(saved.teams[saved.turn].name)} 차례예요.</span><button class="btn mark" id="b-resume">이어서 하기</button></div>`:''}
      <div class="setup">
        <section class="panel"><h2>팀</h2><div class="seg wide" id="t-count"></div><div id="t-rows"></div><p class="tip">동물을 누르면 캐릭터가 바뀌어요.</p></section>
        <section class="panel"><h2>문제</h2><div id="q-pick"></div></section>
        <section class="panel"><h2>규칙</h2><div id="o-rows"></div></section>
      </div>
      <div class="row start-row"><button class="btn ink big" id="b-start">게임 시작</button></div>`;
    drawSetup();
    $('#b-how').onclick=howto;
    if(going)$('#b-resume').onclick=()=>{S=saved;undo=[];G2.go('game')};
    $('#b-start').onclick=async()=>{
      if(going&&!(await G2.ask('새 게임을 시작하면 하던 게임은 지워져요. 시작할까요?','새로 시작','그만두기')))return;
      newGame();
    };
    el.onclick=e=>{
      const b=e.target.closest('[data-count],[data-emo],[data-pick],[data-k=grade]');if(!b)return;
      sfx('click');const d=b.dataset;
      if(d.count)setup.opt.count=+d.count;
      else if(d.pick)setup.opt[d.pick]=d.v;
      else if(d.k)G2.setGrade(d.v);
      else{
        const k=+d.emo,used=setup.teams.map(t=>t.emoji);let i=EMOJIS.indexOf(used[k]);
        do i=(i+1)%EMOJIS.length;while(used.includes(EMOJIS[i]));
        setup.teams[k].emoji=EMOJIS[i];
      }
      keepSetup();drawSetup();
    };
    el.oninput=e=>{const k=e.target.dataset.name;if(k!=null){setup.teams[k].name=e.target.value;keepSetup()}};
    el.onchange=e=>{const k=e.target.dataset.opt;if(!k)return;setup.opt[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;keepSetup();drawSetup()};
  }
};

/* ================= 상태 ================= */
let S=null,undo=[],lastScores=null,lock=false,timer=null,intro=false;
let clock=null,low=G2.load('low',false);
let gen=0; // 화면을 나가면 바뀌어서, 기다리던 진행이 멈춰요
const save=()=>{if(S)G2.save('bingo_game',S)};
const owners=()=>LINES.map(l=>{const o=S.tiles[l[0]].owner;return o>=0&&l.every(i=>S.tiles[i].owner===o)?o:-1});
const tiles=t=>S.tiles.filter(x=>x.owner===t).length;
const bingos=t=>owners().filter(o=>o===t).length;
const score=t=>S.teams[t].bonus+S.tiles.reduce((s,x)=>s+(x.owner===t?TILE*(x.gold?2:1):0),0)+bingos(t)*BINGO;
const tag=t=>`${S.teams[t].emoji} ${esc(S.teams[t].name)}`;
const log=m=>{S.log.push(`${S.round}라운드 · ${m}`);if(S.log.length>300)S.log.shift()};

function newGame(){
  const opt={...setup.opt,grade:G2.grade||'all'},qs=G2.spread(G2.inScope(opt.sem,opt.subj,opt.grade),25);
  const t=ALL.map(i=>({q:qs[i]?qs[i].id:null,owner:-1,open:false,gold:false,fails:0}));
  G2.shuffle([...ALL]).slice(0,GOLD).forEach(i=>t[i].gold=true);
  S={v:2,opt,tiles:t,turn:0,round:1,lines:Array(12).fill(-1),pending:null,phase:null,cards:null,last:-1,ask:null,clock:0,final:false,over:false,log:[],stats:{},used:qs.map(q=>q.id),
    teams:setup.teams.slice(0,opt.count).map((x,k)=>({name:x.name.trim()||TEAMS[k].name,emoji:x.emoji,color:TEAMS[k].color,dark:TEAMS[k].dark,bonus:0,shield:0,double:false}))};
  undo=[];intro=true;save();G2.go('game');
}
/* 아직 안 나온 문제를 먼저, 다 나왔으면 빙고판에 없는 문제를 골라요 */
function freshQuestion(){
  const all=G2.inScope(S.opt.sem,S.opt.subj,S.opt.grade||'2'),on=new Set(S.tiles.filter(t=>!t.open).map(t=>t.q));
  let pool=all.filter(q=>!S.used.includes(q.id));
  if(!pool.length)pool=all.filter(q=>!on.has(q.id));
  if(!pool.length)pool=all;
  const q=pick(pool);S.used.push(q.id);return q.id;
}

/* ================= 게임 화면 ================= */
G2.screens.game={
  cls:'full game',
  render(el){
    if(!S)S=loadGame();
    if(!S){location.replace('#/bingo');return}
    lock=false;lastScores=null;
    el.innerHTML=`<header class="bar"><button class="btn small" data-go="bingo">◀ 나가기</button><h1 class="hide">빙고 땅따먹기</h1>
        <div class="g-tools"><button class="btn small" id="g-undo">되돌리기</button>${G2.fullBtn()}<details id="g-more"><summary class="btn small">더 보기</summary><div><button class="btn small" id="g-low"></button><button class="btn small" id="g-sfx"></button><button class="btn small" id="g-bgm"></button><button class="btn small" id="g-log">게임 기록</button><button class="btn small" id="g-how">게임 방법</button></div></details></div>
        <div class="bar-right"><span class="count" id="g-time"></span><span class="count" id="g-round"></span><button class="btn small ink" id="g-end"></button></div></header>
      <div class="arena" id="arena"><aside id="side-l" aria-label="왼쪽 점수판"></aside><div class="center"><div class="banner" id="banner"></div><div class="board" id="board"></div></div><aside id="side-r" aria-label="오른쪽 점수판"></aside></div>`;
    el.onclick=e=>{if(!e.target.closest('#g-more'))$('#g-more').open=false};
    $('#board').onclick=e=>{const b=e.target.closest('.tile');if(b)tapTile(+b.dataset.i)};
    $('#banner').onclick=async e=>{
      if(e.target.id!=='skip'||G2.busy)return;
      if(await G2.ask('이 카드를 쓰지 않고 넘어갈까요?')&&S.pending){log(`${S.teams[S.turn].name} 카드 건너뜀`);finish()}
    };
    $('#arena').onclick=e=>{const b=e.target.closest('[data-adj]');if(!b||G2.busy||(lock&&!S.pending))return;const t=S.teams[b.dataset.adj],v=+b.dataset.v;remember(`${t.name} 점수를 ${v>0?'+':'−'}10점 고치기 전으로`);t.bonus+=v;log(`선생님이 ${t.name} 점수 ${v>0?'+':'−'}10`);sfx('click');draw()};
    $('#g-undo').onclick=async()=>{
      if(G2.busy||(lock&&!S.pending))return;
      if(!undo.length){G2.toast('되돌릴 기록이 없어요');return}
      if(!(await G2.ask(undo[undo.length-1].label+' 되돌릴까요?','되돌리기','그대로 두기')))return;
      const spent=S.clock;S=JSON.parse(undo.pop().state);S.clock=spent;lock=false;lastScores=null;draw();G2.toast('한 단계 되돌렸어요');
    };
    $('#g-log').onclick=()=>{const b=G2.openModal(`<h2>게임 기록</h2><ol class="log">${S.log.map(l=>`<li>${esc(l)}</li>`).reverse().join('')||'<li>아직 기록이 없어요.</li>'}</ol><div class="row"><button class="btn mark" id="m-close">닫기</button></div>`);$('#m-close',b).onclick=G2.closeModal};
    $('#g-sfx').onclick=()=>{G2.sound.sfx=!G2.sound.sfx;G2.save('sfx',G2.sound.sfx);top();sfx('click')};
    $('#g-bgm').onclick=()=>{G2.bgm(!G2.sound.bgm);top()};
    $('#g-low').onclick=()=>{low=!low;G2.save('low',low);sfx('click');top()};
    $('#g-how').onclick=howto;
    $('#g-end').onclick=async()=>{
      if(S.over){G2.go('result');return}
      if(G2.busy)return;
      const wait=S.turn>0?S.teams.slice(S.turn).map(t=>t.name).join(', '):'';
      if(await G2.ask(wait?`이번 라운드에 ${wait} 차례가 남았어요. 지금 끝내면 도전 횟수가 달라져요. 그래도 끝낼까요?`:'지금 점수로 게임을 끝낼까요?','끝내기','계속하기'))gameOver('선생님이 게임을 마쳤어요');
    };
    draw();startClock();
    if(intro){intro=false;sfx('fanfare');G2.announce('게임 시작!',`${tag(0)}부터 시작해요`,'',1800)}
    else if(S.over)return;
    else if(S.phase==='ask'&&S.ask)openAsk();
    else if(S.phase==='cards')showCards();
    else if(S.phase==='advance')settle();
    else if(S.phase&&S.phase.startsWith('answer:')){const [,i,ok]=S.phase.split(':');lock=true;answered(+i,ok==='1')}
    else if(S.phase&&S.phase.startsWith('team:'))pickTeam(reward(S.phase.slice(5)));
    else if(S.final&&!S.pending)openBonus();
  },
  leave(){gen++;clearInterval(timer);clearInterval(clock);save();document.documentElement.classList.remove('low');G2.bgm(false)}
};
/* 수업 시간: 게임 화면이 열려 있는 동안만 흘러요 */
const timeUp=()=>!!S.opt.time&&S.clock>=S.opt.time*60000;
function startClock(){
  let last=Date.now(),n=0;clearInterval(clock);
  clock=setInterval(()=>{
    const now=Date.now(),was=timeUp();S.clock=(S.clock||0)+(S.over?0:Math.min(now-last,70000));last=now;
    if(++n%10===0)save();
    if(!was&&timeUp()&&!S.over){save();sfx('turn');G2.toast('수업 시간이 다 됐어요. 이번 라운드까지만 해요')}
    showTime();
  },1000);
}
function showTime(){
  const el=$('#g-time');if(!el)return;const left=S.opt.time*60000-(S.clock||0);
  el.hidden=!S.opt.time||S.over;el.textContent=left<=0?'마지막 라운드':left<60000?'1분도 안 남음':`남은 시간 ${Math.ceil(left/60000)}분`;
}
function draw(){save();if($('#board'))G2.keepFocus(()=>{board();teams();top();banner()})}
function targets(p){
  const me=S.turn,own=ALL.filter(i=>S.tiles[i].owner===me),opp=ALL.filter(i=>S.tiles[i].owner>=0&&S.tiles[i].owner!==me),empty=ALL.filter(i=>S.tiles[i].owner<0);
  if(p.type==='grab'){const adj=empty.filter(i=>near(i).some(n=>S.tiles[n].owner===me));return adj.length?adj:empty}
  if(p.type==='steal')return opp;
  if(p.type==='swap')return p.first==null?(opp.length?own:[]):opp;
  return ALL.filter(i=>[i,...near(i)].some(k=>opp.includes(k))); // 폭탄
}
function board(){
  const own=owners(),hot=new Set(LINES.filter((l,k)=>own[k]>=0).flat()),tg=S.pending&&new Set(targets(S.pending));
  $('#board').style.setProperty('--tc',S.over?'#22313F':S.teams[S.turn].color);
  $('#board').innerHTML=S.tiles.map((t,i)=>{
    const tm=S.teams[t.owner];
    const cls=['tile',tm?'owned p'+t.owner:t.open?'empty':'closed',hot.has(i)&&'bingo',t.gold&&t.open&&'gold',tg&&(tg.has(i)?'target':'dim'),S.pending&&S.pending.first===i&&'picked'].filter(Boolean).join(' ');
    return `<button class="${cls}" data-i="${i}" ${tm?`style="--c:${tm.color};--d:${tm.dark}"`:''} aria-label="${i+1}번 ${tm?esc(tm.name)+' 땅':t.open?'빈 땅':'문제'}"><span class="no">${i+1}</span>${tm?`<span class="em">${tm.emoji}</span>`:t.open?'<small>빈 땅</small>':''}${t.gold&&t.open?'<span class="star">⭐</span>':''}</button>`;
  }).join('');
}
function teams(){
  const now=S.teams.map((_,k)=>score(k)),side=[$('#side-l'),$('#side-r')];side.forEach(s=>s.innerHTML='');
  S.teams.forEach((t,k)=>{
    const d=lastScores?now[k]-lastScores[k]:0,rank=1+now.filter(s=>s>now[k]).length;
    side[k%2].insertAdjacentHTML('beforeend',`<div class="tcard ${k===S.turn&&!S.over?'turn':''}" style="--c:${t.color};--d:${t.dark}">
      <div class="t-top"><span class="ava">${t.emoji}</span><span class="nm">${esc(t.name)}</span><span class="rank">${rank}위</span></div>
      <div class="sc">${now[k]}<small>점</small>${d?`<span class="float ${d>0?'up':'down'}">${d>0?'+':'−'}${Math.abs(d)}</span>`:''}</div>
      <div class="meta"><span>땅 ${tiles(k)}칸</span><span>빙고 ${bingos(k)}줄</span></div>
      <div class="t-foot"><span>${t.shield?`🛡️${t.shield} `:''}${t.double?'✨2배':''}</span><span class="adj"><button data-adj="${k}" data-v="-10" aria-label="${esc(t.name)} 10점 빼기">−10</button><button data-adj="${k}" data-v="10" aria-label="${esc(t.name)} 10점 더하기">+10</button></span></div></div>`);
  });
  lastScores=now;
}
function top(){
  $('#g-round').innerHTML=`<b>${S.round}</b>${S.opt.rounds?` / ${S.opt.rounds}`:''}라운드`;
  $('#g-sfx').textContent=G2.sound.sfx?'소리 끄기':'소리 켜기';$('#g-bgm').textContent=G2.sound.bgm?'음악 끄기':'음악 켜기';
  $('#g-end').textContent=S.over?'결과 보기':'끝내기';
  $('#g-low').textContent=low?'키 낮춤 끄기':'키 낮춤';$('#g-low').setAttribute('aria-pressed',low);document.documentElement.classList.toggle('low',low);
  showTime();
}
function banner(){
  const t=S.teams[S.turn],b=$('#banner'),p=S.pending;
  b.style.setProperty('--c',S.over?'#22313F':t.color);b.classList.toggle('pending',!!p);
  if(S.over){b.innerHTML='<b>게임이 끝났어요</b>';return}
  const msg=p?{grab:'차지할 빈 칸을 골라요',steal:'빼앗을 다른 팀 칸을 골라요',swap:p.first==null?'먼저 내줄 우리 칸을 골라요':'이제 가져올 다른 팀 칸을 골라요',bomb:'폭탄을 터뜨릴 가운데 칸을 골라요'}[p.type]:S.final?'보너스 문제! 아무 칸이나 눌러요':'칸을 하나 골라요';
  b.innerHTML=`<span class="b-e">${p?reward(p.type).icon:t.emoji}</span><span class="b-m"><b>${esc(t.name)} 차례</b> ${msg}</span>${p?'<button class="btn small" id="skip">건너뛰기</button>':S.final?'':`<span class="b-left">남은 칸 ${S.tiles.filter(x=>!x.open).length}</span>`}`;
}

/* ================= 문제 풀기 ================= */
function remember(label='바로 전 칸을 고르기 전으로'){undo.push({label,state:JSON.stringify(S)});if(undo.length>40)undo.shift()}
function tapTile(i){
  if(G2.busy||S.over)return;
  if(S.pending){aim(i);return}
  if(lock)return;
  if(S.final){openBonus();return}
  const t=S.tiles[i];
  if(t.open){G2.toast(t.owner>=0?`${S.teams[t.owner].name}의 땅이에요`:'빈 땅은 땅따먹기 카드로 차지할 수 있어요');return}
  remember();sfx('open');
  if(t.q)ask(G2.question(t.q),i);else lucky(i);
}
async function lucky(i){const g=gen;lock=true;await G2.announce('행운 칸!','문제 없이 이 칸을 차지해요','gold',1600);if(g===gen)win(i)}
function openBonus(){if(G2.busy||lock||S.over)return;remember();sfx('open');ask(G2.question(freshQuestion()),-1)}

/* 문제를 열면 그 칸으로 정해져요. 새로고침해도 같은 문제가 다시 나와요.
   S.ask = {q:문제, i:칸(-1은 보너스), opts:섞인 보기, out:이미 틀린 보기, who:푸는 모둠, stage:'ask'(차례 모둠) · 'offer'(도전할 모둠 고르기) · 'chance'(도전 모둠)} */
function ask(q,i){S.ask={q:q.id,i,opts:G2.shuffle([...q.opts]),out:[],who:S.turn,stage:'ask'};S.phase='ask';save();openAsk()}
function openAsk(){
  const A=S.ask,q=G2.question(A.q),bonus=A.i<0,topic=G2.topic(q.topic),total=S.opt.timer*1000;
  let picked=null,left=total,running=false,seen=0,last=0;lock=true;
  /* 게임 도중에 앱이 새로 바뀌어 보기 글이 달라졌으면 보기를 다시 섞어요 */
  if(A.opts.length!==q.opts.length||!q.opts.every(o=>A.opts.includes(o))){A.opts=G2.shuffle([...q.opts]);A.out=[];save()}
  const box=G2.openModal(`
    <div class="q-head"><span id="q-who"></span><span class="q-where">${bonus?`보너스 문제 +${TILE}점`:`${A.i+1}번 칸<button id="q-cancel">선생님 취소</button>`}</span></div>
    ${total?'<div class="q-timer"><div><i></i><span></span></div><button id="q-time"></button></div>':''}
    <div class="q-body"><div class="q-tag">${G2.topicTag(topic)} <span>${topic.name}</span></div>
    ${G2.askHtml(q)}
    <div class="${G2.optsClass(q)}">${A.opts.map((o,k)=>`<button class="q-opt" data-k="${k}"><i>${k+1}</i>${G2.optHtml(q,o)}</button>`).join('')}</div>
    <div id="q-after" aria-live="polite"></div></div>`,'quiz');
  const after=$('#q-after',box),opts=$$('.q-opt',box);
  const showTimer=()=>{
    if(!total)return;const sec=Math.ceil(left/1000);
    $('.q-timer i',box).style.width=left/total*100+'%';$('.q-timer span',box).textContent=sec+'초';
    $('#q-time',box).textContent=running?'⏸ 잠깐 멈춤':left===total?'▶ 시작':'▶ 이어서';
    if(running&&sec!==seen&&sec&&sec<=5)sfx('tick');seen=sec;
  };
  const stop=()=>{running=false;clearInterval(timer);showTimer()};
  const go=()=>{
    if(!total)return;clearInterval(timer);running=true;last=Date.now();showTimer();
    timer=setInterval(()=>{const now=Date.now();left=Math.max(0,left-(now-last));last=now;showTimer();if(!left){stop();submit(picked)}},100);
  };
  function show(){
    const t=S.teams[A.who],offer=A.stage==='offer';box.style.setProperty('--c',t.color);picked=null;
    $('#q-who',box).textContent=`${t.emoji} ${t.name}${A.stage==='chance'?' 도전!':''}`;
    const cancel=$('#q-cancel',box);if(cancel)cancel.hidden=A.stage!=='ask';
    if(total)$('#q-time',box).hidden=offer;
    opts.forEach((x,k)=>{const out=A.out.includes(k);x.disabled=offer||out;x.classList.toggle('wrong',out);x.classList.remove('pick')});
    if(offer){
      after.innerHTML=`<div class="note no offer"><p><b>아쉬워요! 도전할 모둠 있나요?</b>먼저 손든 모둠을 눌러요. 맞히면 +${CHANCE}점이에요.</p><div class="ch">${S.teams.map((x,k)=>k===S.turn?'':`<button class="btn" data-ch="${k}" style="--c:${x.color}">${x.emoji} ${esc(x.name)}</button>`).join('')}<button class="btn" id="q-pass">정답 보기</button></div></div>`;
      $('.ch',after).onclick=e=>{const b=e.target.closest('[data-ch]');if(!b)return;sfx('click');A.who=+b.dataset.ch;A.stage='chance';save();left=total;show();go()};
      $('#q-pass',after).onclick=()=>done(false);
    }else{
      after.innerHTML='<div class="row"><button class="btn mark" id="q-ok" disabled>정답 확인</button></div>';
      $('#q-ok',after).onclick=()=>submit(picked);
    }
    if(!box.contains(document.activeElement))G2.focus(box);
    showTimer();
  }
  /* k가 null이면 아무것도 고르지 못하고 시간이 끝난 거예요 */
  function submit(k){
    if(!S.ask||A.stage==='offer')return;stop();
    const ok=k!==null&&A.opts[k]===q.a,first=A.stage==='ask',t=S.teams[A.who];
    if(!ok&&k!==null)A.out.push(k);
    if(first){
      const st=S.stats[q.id]||(S.stats[q.id]={ok:0,no:0});st[ok?'ok':'no']++;
      if(!ok&&S.opt.chance&&A.opts.length-A.out.length>1){sfx('wrong');A.stage='offer';left=total;save();show();return}
      done(ok);
    }else{
      if(ok){t.bonus+=CHANCE;log(`${t.name} 도전 성공 +${CHANCE}`)}else log(`${t.name} 도전 실패`);
      done(false,ok?t:null);
    }
  }
  function done(ok,helper){
    stop();sfx(ok||helper?'correct':'wrong');
    S.phase=`answer:${A.i}:${ok?1:0}`;S.ask=null;save();
    const cancel=$('#q-cancel',box);if(cancel)cancel.hidden=true;if(total)$('#q-time',box).hidden=true;
    opts.forEach((x,k)=>{x.disabled=true;x.classList.remove('pick');x.classList.toggle('right',A.opts[k]===q.a);x.classList.toggle('wrong',A.out.includes(k))});
    after.innerHTML=`<div class="note ${ok||helper?'ok':'no'}"><p><b>${ok?'정답이에요!':helper?`${esc(helper.name)} 도전 성공! +${CHANCE}점`:q.only?`정답은 ${A.opts.indexOf(q.a)+1}번이에요`:G2.text(`정답은 ‘${q.a}’`)}</b>${G2.text(q.note)}</p><button class="btn mark" id="q-next">${ok&&!bonus&&S.opt.rewards?'보상 카드 고르기':'계속하기'}</button></div>`;
    after.scrollIntoView({block:'nearest'});
    const next=$('#q-next',after);G2.focus(next);next.onclick=()=>{next.onclick=null;G2.closeModal();answered(A.i,ok)};
  }
  $('.q-opts',box).onclick=e=>{
    const b=e.target.closest('.q-opt');if(!b||b.disabled||!S.ask)return;
    sfx('click');picked=+b.dataset.k;opts.forEach(x=>{x.classList.toggle('pick',x===b);x.setAttribute('aria-pressed',x===b)});$('#q-ok',after).disabled=false;
  };
  if(total)$('#q-time',box).onclick=()=>running?stop():go();
  if(!bonus)$('#q-cancel',box).onclick=async()=>{
    const was=running;stop();
    if(!(await G2.ask('이 문제를 취소하고 칸을 다시 고를까요? 이 칸에는 새 문제가 들어가요.','취소하기','계속 풀기'))){if(was&&box.isConnected)go();return}
    if(!box.isConnected||S.ask!==A)return;
    G2.closeModal();undo.pop();S.tiles[A.i].q=freshQuestion();S.ask=null;S.phase=null;lock=false;log(`선생님이 ${A.i+1}번 칸 문제를 취소함`);draw();
  };
  show();if(A.stage==='chance')go();
}
const answered=(i,ok)=>i<0?bonusDone(ok):ok?win(i):lose(i);
async function win(i){
  const g=gen,t=S.tiles[i],tm=S.teams[S.turn];lock=true;
  t.owner=S.turn;t.open=true;S.last=i;
  if(tm.double){tm.bonus+=TILE*(t.gold?2:1);tm.double=false;G2.toast('2배 찬스! 칸 점수를 한 번 더 받아요')}
  log(`${tm.name} ${i+1}번 칸 차지${t.gold?' (황금 칸)':''}`);
  S.phase=S.opt.rewards?'cards':'advance';S.cards=S.opt.rewards?drawCards():null;draw();
  if(t.gold){sfx('good');await G2.announce('⭐ 황금 칸!','점수가 2배예요','gold');if(g!==gen)return}
  await checkBingo();if(g!==gen)return;
  S.opt.rewards?showCards():endTurn();
}
function lose(i){
  const t=S.tiles[i];t.fails++;t.q=freshQuestion();
  log(`${S.teams[S.turn].name} ${i+1}번 문제 틀림`);S.phase='advance';draw();
  G2.toast(`${i+1}번 칸에 새 문제가 들어갔어요`);endTurn();
}
function bonusDone(ok){
  const t=S.teams[S.turn];
  if(ok){const p=TILE*(t.double?2:1);t.bonus+=p;t.double=false;log(`${t.name} 보너스 문제 정답 +${p}`)}else log(`${t.name} 보너스 문제 틀림`);
  S.phase='advance';draw();endTurn();
}
async function checkBingo(){
  const g=gen,now=owners(),got={},lost={};
  now.forEach((o,k)=>{const p=S.lines[k];if(o===p)return;if(o>=0)got[o]=(got[o]||0)+1;if(p>=0)lost[p]=(lost[p]||0)+1});
  S.lines=now;save();
  for(const t in lost){G2.toast(`${S.teams[t].name}의 빙고 ${lost[t]}줄이 깨졌어요`);log(`${S.teams[t].name} 빙고 ${lost[t]}줄 깨짐`)}
  for(const t in got){
    log(`${S.teams[t].name} 빙고 ${got[t]}줄 완성`);sfx('bingo');G2.confetti();
    await G2.announce('빙고!',`${tag(t)} ${got[t]}줄 완성 +${got[t]*BINGO}점`,'bingo',2300);if(g!==gen)return;
  }
}
async function settle(){const g=gen;lock=true;await checkBingo();if(g===gen)endTurn()}

/* 모든 모둠이 똑같은 횟수만큼 풀고 끝나게 차례를 넘겨요 */
async function endTurn(){
  const g=gen,n=S.teams.length,last=S.turn===n-1,left=S.tiles.filter(t=>!t.open).length;
  lock=true;S.pending=null;S.cards=null;S.phase='advance';
  if(!S.final&&!left){
    if(last)return gameOver('모든 칸이 열렸어요');
    S.final=true;log('칸이 모두 열려서 남은 모둠은 보너스 문제를 풀어요');draw();
    await G2.announce('보너스 문제!','아직 안 푼 모둠도 한 번씩 풀어요','gold',2400);if(g!==gen)return;
  }
  if(last){
    if(S.final)return gameOver('모든 모둠이 똑같이 도전했어요');
    if(left<n)return gameOver(`남은 칸이 ${left}개라서 여기서 끝나요`);
    if(timeUp())return gameOver('수업 시간이 다 됐어요');
    if(S.opt.rounds&&S.round>=S.opt.rounds)return gameOver(`${S.opt.rounds}라운드를 모두 마쳤어요`);
    S.round++;
  }
  S.turn=(S.turn+1)%n;S.phase=null;lock=false;draw();sfx('turn');
  $('#announce').style.setProperty('--tc',S.teams[S.turn].color);
  await G2.announce(tag(S.turn),`${last?`${S.round}라운드! `:''}차례예요`,'turn',1200);
  if(g===gen&&S.final)openBonus();
}
async function gameOver(why){
  const g=gen;S.over=true;S.pending=null;S.phase=null;lock=false;G2.closeModal();draw();
  sfx('fanfare');await G2.announce('게임 끝!',why,'',2000);if(g===gen)G2.go('result');
}

/* ================= 보상 카드 ================= */
const gap=t=>Math.max(...S.teams.map((_,k)=>score(k)))-score(t);
const comeback=t=>S.opt.comeback&&gap(t)>=BEHIND&&S.teams.every((_,k)=>score(k)>=score(t));
function drawCards(){
  const back=comeback(S.turn),out=back?[{id:'comeback',mission:'',open:true}]:[];
  const pool=REWARDS.filter(r=>r.w&&(r.kind==='good'||(S.opt.penalties&&!back))&&(!r.strong||S.opt.strong));
  while(out.length<3){
    let x=Math.random()*pool.reduce((s,r)=>s+r.w,0),k=0;
    while(k<pool.length-1&&(x-=pool[k].w)>0)k++;
    const c=pool.splice(k,1)[0];out.push({id:c.id,mission:c.id==='mission'?pick(MISSIONS):'',open:back});
  }
  return out;
}
function showCards(){
  const t=S.teams[S.turn],cs=S.cards.map(c=>({...reward(c.id),mission:c.mission})),open=!!S.cards[0].open,since=Date.now();
  const box=G2.openModal(`<div class="q-head"><span>${t.emoji} ${esc(t.name)}</span><span>${open?'🚀 역전 찬스':'보상 카드'}</span></div><div class="q-body"><h2 class="c-title">${open?'카드를 보고 한 장 골라요':'카드를 한 장 골라요'}</h2>
    <div class="rcards">${cs.map((c,k)=>`<button class="rcard ${open?'flip':''}" data-k="${k}" aria-label="${open?c.name:`${k+1}번째 카드`}"><span class="inner"><span class="back">?</span><span class="front ${c.kind}"><span class="ci">${c.icon}</span><b>${c.name}</b><small>${c.mission||c.desc}</small></span></span></button>`).join('')}</div><div class="row c-foot" id="c-foot"></div></div>`,'quiz');
  box.style.setProperty('--c',t.color);
  $('.rcards',box).onclick=e=>{
    const b=e.target.closest('.rcard');if(!b||b.disabled||G2.tooSoon(e,since))return;
    const c=cs[+b.dataset.k];sfx('flip');b.classList.add('flip','chosen');$$('.rcard',box).forEach(x=>x.disabled=true);
    setTimeout(()=>{
      if(!box.isConnected)return;
      sfx(c.kind);$$('.rcard',box).forEach(x=>{if(x!==b)x.classList.add('flip','dim')});
      $('#c-foot').innerHTML=`<button class="btn mark big" id="c-ok">${c.kind==='bad'?'확인':c.name+' 받기'}</button>`;
      const ok=$('#c-ok');G2.focus(ok);ok.onclick=()=>{ok.onclick=null;G2.closeModal();apply(c)};
    },open?0:600);
  };
}
function blocked(k){
  const t=S.teams[k];if(!t.shield)return false;
  t.shield--;sfx('good');G2.toast(`🛡️ ${t.name}의 방패가 공격을 막았어요`);log(`${t.name} 방패로 막음`);return true;
}
async function apply(r){
  const g=gen,me=S.turn,T=S.teams[me];lock=true;
  log(`${T.name} ${r.icon} ${r.name}${r.mission?` (${r.mission})`:''}`);
  if(['stealPts','scoreSwap','gift'].includes(r.id)){pickTeam(r);return}
  if(['grab','steal','swap','bomb'].includes(r.id)){
    if(targets({type:r.id}).length){S.pending={type:r.id};S.phase=null;S.cards=null;draw();return}
    T.bonus+=10;sfx('coin');G2.toast('쓸 수 있는 칸이 없어서 보너스 +10점으로 바뀌었어요');
  }
  const add={pts10:10,pts20:20,minus10:-10}[r.id];
  const dice=r.id==='dice'?1+(Math.random()*6|0):0;
  const jump=r.id==='comeback'?Math.min(50,Math.max(10,Math.round(gap(me)/10)*5)):0;
  let fallen=-1;
  if(add){T.bonus+=add;sfx(add>0?'coin':'bad')}
  if(dice)T.bonus+=dice*5;
  if(jump)T.bonus+=jump;
  if(r.id==='shield')T.shield++;
  if(r.id==='double')T.double=true;
  if(r.id==='share'){S.teams.forEach(t=>t.bonus+=10);sfx('coin')}
  if(r.id==='quake'){const own=ALL.filter(i=>S.tiles[i].owner===me&&i!==S.last);if(own.length){fallen=pick(own);S.tiles[fallen].owner=-1;sfx('bomb')}else G2.toast('무너질 칸이 없어서 무사해요!')}
  S.phase='advance';S.cards=null;draw();
  if(dice){sfx('coin');await G2.announce(`🎲 ${dice}`,`${dice} × 5 = ${dice*5}점!`,'gold',1600)}
  if(jump){sfx('coin');await G2.announce('🚀 역전!',`${tag(me)} +${jump}점`,'gold',1800)}
  if(fallen>=0)await G2.announce('🌋 지진!',`${fallen+1}번 칸이 빈 땅이 됐어요`,'bad',1600);
  if(r.id==='mission')await G2.announce('벌칙 미션',esc(r.mission),'bad',6000);
  if(g===gen)finish();
}
function finish(){S.pending=null;S.cards=null;S.phase='advance';draw();settle()}
async function aim(i){
  const p=S.pending,me=S.turn,T=S.teams[me],t=S.tiles[i],g=gen;
  if(!targets(p).includes(i)){if(i===p.first){delete p.first;draw()}return}
  if(p.type==='swap'&&p.first==null){p.first=i;sfx('click');draw();return}
  if(p.type==='grab'){t.owner=me;t.open=true;sfx('good');log(`${T.name} ${i+1}번 칸 땅따먹기`)}
  else if(p.type==='bomb'){
    const area=[i,...near(i)].filter(k=>S.tiles[k].owner>=0&&S.tiles[k].owner!==me),safe=[...new Set(area.map(k=>S.tiles[k].owner))].filter(blocked);
    const hit=area.filter(k=>!safe.includes(S.tiles[k].owner));hit.forEach(k=>S.tiles[k].owner=-1);
    S.pending=null;S.phase='advance';lock=true;log(`${T.name} 폭탄으로 ${hit.length}칸을 비움`);draw();sfx('bomb');
    await G2.announce('💥 쾅!',hit.length?`다른 팀 칸 ${hit.length}개가 빈 땅이 됐어요`:'방패에 막혔어요!','bad',1600);if(g!==gen)return;
  }else{
    const o=t.owner,who=S.teams[o].name;
    if(!blocked(o)){
      if(p.type==='swap')S.tiles[p.first].owner=o;
      t.owner=me;sfx('steal');log(`${T.name} ${who}의 ${i+1}번 칸 ${p.type==='swap'?'바꾸기':'뺏기'}`);
      G2.toast(p.type==='swap'?`${p.first+1}번 칸과 ${i+1}번 칸을 바꿨어요`:`${who}의 ${i+1}번 칸을 빼앗았어요`);
    }
  }
  finish();
}
function pickTeam(r){
  S.phase='team:'+r.id;S.cards=null;save();const since=Date.now();
  const box=G2.openModal(`<h2>${r.icon} ${r.name}</h2><p>${r.desc}</p><p><b>${tag(S.turn)}</b>, 어느 팀을 고를까요?</p><div class="row">${S.teams.map((t,k)=>k===S.turn?'':`<button class="btn pickteam" data-t="${k}" style="--c:${t.color}"><span>${t.emoji}</span>${esc(t.name)}<small>${score(k)}점${t.shield&&r.id!=='gift'?' · 방패 있음':''}</small></button>`).join('')}</div>`,'center');
  box.onclick=async e=>{
    const b=e.target.closest('[data-t]');if(!b||G2.tooSoon(e,since))return;
    const g=gen,k=+b.dataset.t,A=S.teams[S.turn],B=S.teams[k];G2.closeModal();lock=true;
    let note=null;
    if(r.id==='gift'){A.bonus-=10;B.bonus+=10;sfx('coin');G2.toast(`${B.name}에 10점을 선물했어요`)}
    else if(!blocked(k)){
      sfx('steal');
      if(r.id==='stealPts'){A.bonus+=15;B.bonus-=15;G2.toast(`${B.name}에게서 15점을 가져왔어요`)}
      else{const a=score(S.turn),c=score(k);A.bonus+=c-a;B.bonus+=a-c;note=`${tag(S.turn)} ${c}점, ${tag(k)} ${a}점`}
    }
    log(`${A.name} → ${B.name} ${r.name}`);S.phase='advance';draw();
    if(note)await G2.announce('점수 바꾸기!',note,'gold',2000);
    if(g===gen)finish();
  };
}

/* ================= 결과 ================= */
G2.screens.result={
  cls:'result-screen',
  render(el){
    if(!S)S=loadGame();
    if(!S||!S.over){location.replace('#/bingo');return}
    const sc=S.teams.map((_,k)=>score(k)),order=S.teams.map((_,k)=>k).sort((a,b)=>sc[b]-sc[a]),rank=k=>1+sc.filter(s=>s>sc[k]).length;
    const missed=Object.entries(S.stats).filter(([id,s])=>s.no&&G2.question(id)).sort((a,b)=>b[1].no-a[1].no).map(([id,s])=>({q:G2.question(id),no:s.no}));
    el.innerHTML=G2.bar('게임 결과','bingo')+`
      <div class="podium">${order.map(k=>{const t=S.teams[k];return `<div class="pod r${rank(k)}" style="--c:${t.color}"><span class="ava">${t.emoji}</span><b>${esc(t.name)}</b><span class="pts">${sc[k]}점</span><span class="rk">${rank(k)}위</span><small>땅 ${tiles(k)}칸 · 빙고 ${bingos(k)}줄 · 보너스 ${t.bonus<0?'−':''}${Math.abs(t.bonus)}점</small></div>`}).join('')}</div>
      <div class="row"><button class="btn mark" id="r-again">같은 설정으로 다시</button>${missed.length?'<button class="btn" id="r-qr">틀린 문제 QR</button>':''}<button class="btn" data-go="game">빙고판 보기</button></div>
      <section class="review"><h2>${missed.length?`다시 볼 문제 ${missed.length}개`:'틀린 문제가 없어요. 모두 대단해요!'}</h2>${missed.length?`<p>정답 칸을 누르면 답과 해설이 나와요.</p><ul>${missed.map(({q,no})=>`<li><div><span class="q-tag">${G2.topicTag(G2.topic(q.topic))} <span>${G2.topic(q.topic).name}</span>${no>1?` <span>${no}번 틀림</span>`:''}</span><p>${G2.text(q.q)}</p></div><button class="reveal" data-q="${q.id}">정답 보기</button></li>`).join('')}</ul>`:''}</section>`;
    const send=missed.slice(0,10).map(m=>m.q); // QR 하나에 10문제까지 들어가요. 많이 틀린 문제부터 담아요
    if(send.length)$('#r-qr').onclick=()=>G2.showQr('again/'+send.map(G2.code).join(''),'태블릿으로 찍어요',`빙고에서 틀린 ${send.length}문제를 다시 풀어요`);
    $('#r-again').onclick=()=>{setup.opt={...S.opt};newGame()};
    $('.review').onclick=e=>{const b=e.target.closest('[data-q]');if(!b||b.classList.contains('on'))return;const q=G2.question(b.dataset.q);b.classList.add('on');b.innerHTML=`<b>${G2.answerPic(q)}${G2.text(q.a)}</b><small>${G2.text(q.note)}</small>`;sfx('flip')};
    G2.confetti(120);
  }
};
function howto(){
  const box=G2.openModal(G2.keep(`<h2>게임 방법</h2><ol class="how">
    <li>모둠 차례가 되면 5×5 빙고판에서 칸을 하나 골라 문제를 풀어요.</li>
    <li>칸을 고르면 그 문제를 꼭 풀어요. 보기를 고르고 ‘정답 확인’을 눌러요.</li>
    <li>맞히면 우리 땅이 되고 보상 카드를 한 장 골라요. 틀리면 다른 모둠이 한 번 도전할 수 있고, 맞힌 모둠은 ${CHANCE}점을 받아요. 그 칸에는 새 문제가 들어가요.</li>
    <li>칸 하나는 ${TILE}점, 가로·세로·대각선 한 줄을 채우면 빙고 ${BINGO}점이에요. 숨은 황금 칸 ${GOLD}개는 점수가 2배예요.</li>
    <li>모든 모둠이 똑같은 횟수만큼 도전하면 게임이 끝나요.</li></ol>
    <h3>카드</h3><div class="rw">${REWARDS.filter(r=>(!r.strong||setup.opt.strong)&&(r.kind==='good'||setup.opt.penalties)&&(r.id!=='comeback'||setup.opt.comeback)).map(r=>`<div class="${r.kind}"><span>${r.icon}</span><p><b>${r.name}</b>${r.desc}</p></div>`).join('')}</div>
    <h3>선생님께</h3><p>점수판의 −10, +10으로 점수를 고치고, ‘되돌리기’로 한 단계씩 돌아갈 수 있어요. 문제를 잘못 열었을 때는 문제 창 위의 ‘선생님 취소’를 눌러요. 학생 손이 위쪽 칸에 닿지 않으면 ‘더 보기’에서 ‘키 낮춤’을 켜요. 게임은 자동으로 저장돼요. 게임이 끝나면 ‘틀린 문제 QR’로 학생 태블릿에 문제를 보낼 수 있어요.</p>
    <div class="row"><button class="btn mark" id="m-close">닫기</button></div>`));
  $('#m-close',box).onclick=G2.closeModal;
}
})();
