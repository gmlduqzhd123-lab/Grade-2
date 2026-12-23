/* 공통 기능: 화면 이동, 저장, 소리, 알림 창 */
"use strict";
const G2={screens:Object.create(null),NAME:'1~2학년 복습'};

G2.$=(s,root=document)=>root.querySelector(s);
G2.$$=(s,root=document)=>[...root.querySelectorAll(s)];
G2.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ‘옥수수밭’을, 당나귀」에서, 없다[업따]처럼 따옴표나 괄호에 붙은 말이 줄 끝에서 떨어지지 않게 묶어요 */
G2.keep=html=>html.replace(/[가-힣]\(\u2003+\)(?:[’”」』]+[가-힣])?|[^\s;>]?[’”」』\])□]+[가-힣]|[가-힣][[(‘“「『][^\s&<]|[가-힣][~·]\S/g,m=>`<no-br>${m}</no-br>`);
G2.text=s=>G2.keep(G2.esc(s));
G2.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
G2.pick=a=>a[Math.random()*a.length|0];
G2.isObj=v=>typeof v==='object'&&v!==null&&!Array.isArray(v);
/* 저장: 값의 모양이 ok에 맞지 않으면(손상된 값) def를 써요. 저장할 수 없는 기기에서는 창이 열려 있는 동안만 기억하고 한 번 알려 줘요 */
const mem=new Map();let warned=false;
G2.load=(key,def,ok=()=>true)=>{try{const v=JSON.parse(mem.has(key)?mem.get(key):localStorage.getItem('g2_'+key));return v==null||!ok(v)?def:v}catch(e){return def}};
G2.save=(key,v)=>{
  const s=JSON.stringify(v);
  try{localStorage.setItem('g2_'+key,s);mem.delete(key)}
  catch(e){mem.set(key,s);if(!warned){warned=true;G2.toast('이 기기에 저장할 수 없어요. 창을 닫으면 기록이 사라져요')}}
};
G2.drop=key=>{mem.delete(key);try{localStorage.removeItem('g2_'+key)}catch(e){}};
/* 화면이 바뀌자마자 들어온 누름은 앞 화면을 두 번 누른 것이라 받지 않아요 */
G2.tooSoon=(e,since)=>e.isTrusted&&Date.now()-since<350;

G2.SUBJ={
  kor:{name:'국어',icon:'📕'},
  math:{name:'수학',icon:'📘'},
  int:{name:'통합',icon:'📗'}
};

/* ---------- 화면 이동 (주소의 # 뒤가 화면 이름, 그 뒤 / 다음은 G2.arg) ---------- */
G2.current=null;G2.arg='';
let here=null;const spots={}; // 화면마다 보던 자리
G2.go=name=>{const h='#/'+name;if(location.hash===h||(!name&&!location.hash))G2.route();else location.hash=h};
G2.route=()=>{
  const [name,arg='']=location.hash.replace(/^#\/?/,'').split('/');G2.arg=arg;
  const screen=G2.screens[name]||G2.screens[''],from=here;
  if(from!==null)spots[from]=scrollY;
  here=name;
  if(G2.current&&G2.current.leave)G2.current.leave();
  G2.closeModal();G2.closeAsk();G2.closeAnnounce();
  G2.current=screen;
  const app=G2.$('#app');
  app.className='screen '+(screen.cls||'');
  app.onclick=app.oninput=app.onchange=null;
  app.innerHTML='';
  try{screen.render(app)}
  catch(e){
    console.error(e);
    app.innerHTML='<section class="oops"><h1>화면을 열지 못했어요</h1><p>다시 열어도 같으면 선생님께 알려 주세요.</p><div class="row"><button class="btn" data-go="">처음 화면으로</button><button class="btn mark" id="retry">다시 열기</button></div></section>';
    G2.$('#retry').onclick=()=>location.reload();
  }
  const h=G2.$('h1',app);
  document.title=h&&name?h.textContent+' - '+G2.NAME:G2.NAME;
  if(from!==null&&!app.inert&&!app.contains(document.activeElement))G2.focus(h); // 화면 읽기 프로그램이 새 화면의 제목부터 읽어요
  scrollTo(0,from==='quiz'?spots[name]||0:0); // 문제를 풀고 돌아오면 고르던 자리로
  if(!G2.grade&&screen.graded)G2.askGrade();
};
G2.focus=el=>{if(!el)return;if(!el.matches('button,input,select,summary'))el.tabIndex=-1;el.focus({preventScroll:true})};
/* 다시 그려도 키보드로 고르던 단추를 잃지 않게 해요 */
const mark=()=>{const a=document.activeElement;if(!a||a===document.body)return null;return {a,find:a.id?'#'+a.id:[...a.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}=${JSON.stringify(x.value)}]`).join('')}};
const goBack=m=>{if(m)G2.focus(m.a.isConnected?m.a:m.find&&G2.$('#app '+m.find))};
G2.keepFocus=draw=>{const m=mark();draw();if(m&&!m.a.isConnected)goBack(m)};
/* 전체 화면: 지원하지 않는 기기에서는 단추가 나오지 않아요 */
const fullLabel=()=>document.fullscreenElement?'원래 화면':'전체 화면';
G2.fullBtn=()=>document.fullscreenEnabled?`<button class="btn small" data-full>${fullLabel()}</button>`:'';
G2.start=()=>{
  history.scrollRestoration='manual';
  document.addEventListener('click',e=>{if(!e.target.closest('[data-full]'))return;(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>G2.toast('이 기기에서는 전체 화면을 켤 수 없어요'))});
  document.addEventListener('fullscreenchange',()=>G2.$$('[data-full]').forEach(b=>b.textContent=fullLabel()));
  addEventListener('hashchange',G2.route);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){G2.sfx('click');G2.go(b.dataset.go)}});
  document.addEventListener('keydown',e=>{
    if(e.repeat&&e.key==='Enter'&&document.activeElement.matches('button')){e.preventDefault();return} // 꾹 눌러도 한 번만
    if(annDone&&[' ','Enter','Escape'].includes(e.key)){e.preventDefault();annDone();return}
    if(e.key==='Escape'){if(askDone)askDone(false);else{const b=G2.$('#modal #m-close');if(b)b.click()}return}
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!G2.$('#modal').hidden||!G2.$('#ask').hidden)return;
    if(G2.current&&G2.current.key)G2.current.key(e);
  });
  G2.route();
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
};
/* 학기·과목 고르기 단추. 고른 단추는 G2.pressed로 표시해요 */
G2.semSeg='<div class="seg" role="group" aria-label="학기"><button data-k="sem" data-v="1">1학기</button><button data-k="sem" data-v="2">2학기</button></div>';
G2.subjSeg=all=>`<div class="seg" role="group" aria-label="과목">${all?'<button data-k="subj" data-v="all">전체</button>':''}${Object.keys(G2.SUBJ).map(k=>`<button data-k="subj" data-v="${k}">${G2.SUBJ[k].name}</button>`).join('')}</div>`;
G2.pressed=(root,now)=>G2.$$('[data-k]',G2.$(root)).forEach(b=>{const on=now[b.dataset.k]===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
G2.bar=(title,back='',right='')=>`<header class="bar"><button class="btn small" data-go="${back}">◀ 뒤로</button><h1>${title}</h1><div class="bar-right">${right}</div></header>`;

/* ---------- 창 (열린 동안 뒤쪽 화면은 눌리지 않고, 닫으면 누르던 단추로 돌아가요) ---------- */
let modalBack=null,askDone=null;
const layers=()=>{const ask=!G2.$('#ask').hidden;G2.$('#modal').inert=ask;G2.$('#app').inert=ask||!G2.$('#modal').hidden};
G2.openModal=(html,cls='')=>{
  const m=G2.$('#modal');if(m.hidden)modalBack=mark();
  m.hidden=false;m.innerHTML=`<div class="box ${cls}" role="dialog" aria-modal="true" aria-labelledby="box-title">${html}</div>`;
  const box=m.firstElementChild,h=G2.$('h2',box);if(h)h.id='box-title';
  layers();G2.focus(box);
  return box;
};
G2.closeModal=()=>{const m=G2.$('#modal');if(m.hidden)return;m.hidden=true;m.innerHTML='';layers();goBack(modalBack);modalBack=null};
G2.closeAsk=()=>{if(askDone)askDone(false)};
G2.ask=(msg,yes='네',no='아니요')=>new Promise(res=>{
  G2.closeAsk();
  const el=G2.$('#ask'),back=mark();el.hidden=false;
  el.innerHTML=`<div class="box narrow" role="alertdialog" aria-modal="true" aria-labelledby="ask-msg"><p class="ask-msg" id="ask-msg">${G2.text(msg)}</p><div class="row"><button class="btn" data-a="0">${no}</button><button class="btn mark" data-a="1">${yes}</button></div></div>`;
  layers();G2.focus(G2.$('[data-a="0"]',el));
  askDone=v=>{askDone=null;el.hidden=true;el.innerHTML='';layers();goBack(back);res(v)};
  el.onclick=e=>{const b=e.target.closest('[data-a]');if(b)askDone(b.dataset.a==='1')};
});
G2.toast=msg=>{const t=document.createElement('div');t.className='toast';t.textContent=msg;G2.$('#toasts').appendChild(t);setTimeout(()=>t.remove(),3200)};

let annDone=null;
G2.busy=false;
G2.closeAnnounce=()=>{if(annDone)annDone()};
G2.announce=(big,small='',cls='',ms=1700)=>new Promise(res=>{
  G2.closeAnnounce();
  G2.busy=true;const el=G2.$('#announce');
  el.hidden=false;el.className=cls;
  el.innerHTML=`<div class="ann-big">${big}</div>${small?`<div class="ann-small">${small}</div>`:''}`;
  const timer=setTimeout(()=>annDone&&annDone(),ms);
  annDone=()=>{annDone=null;clearTimeout(timer);el.hidden=true;el.onclick=null;G2.busy=false;res()};
  el.onclick=()=>annDone&&annDone();
});
G2.confetti=(n=90)=>{
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const cols=['#D9483B','#FFD84D','#2B6CC4','#2B8A57','#8A56C2'];
  for(let i=0;i<n;i++){
    const d=document.createElement('i');d.className='cf';
    d.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%cols.length]};animation-delay:${Math.random()*.6}s;animation-duration:${1.8+Math.random()*1.5}s;--dx:${Math.random()*240-120}px`;
    document.body.appendChild(d);setTimeout(()=>d.remove(),4200);
  }
};

/* ---------- 소리 (파일 없이 브라우저에서 만들어요) ---------- */
G2.sound={sfx:G2.load('sfx',true),bgm:false};
let actx=null,bgmTimer=null,step=0;
const ac=()=>{
  if(!actx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;actx=new C()}
  if(actx.state==='suspended')actx.resume();
  return actx;
};
const tone=(f,d=.12,type='triangle',v=.06,delay=0)=>{
  const c=ac();if(!c)return;
  const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.03);
};
const run=(notes,d,type,v,gap)=>notes.forEach((f,k)=>tone(f,d,type,v,k*gap));
const SFX={
  click:()=>tone(700,.05,'triangle',.05),
  open:()=>run([520,780],.1,'triangle',.06,.07),
  correct:()=>run([523,659,784,1047],.16,'triangle',.08,.08),
  wrong:()=>run([330,262],.24,'triangle',.07,.15),
  flip:()=>run([900,1250],.07,'triangle',.06,.05),
  good:()=>run([784,988,1175,1568],.12,'triangle',.07,.07),
  bad:()=>run([392,330,262],.18,'triangle',.07,.12),
  coin:()=>run([988,1319],.15,'triangle',.06,.07),
  steal:()=>run([1200,600],.12,'triangle',.06,.06),
  bomb:()=>run([110,80,60],.3,'sawtooth',.09,.06),
  bingo:()=>run([523,659,784,1047,784,1047,1319],.18,'triangle',.08,.09),
  tick:()=>tone(1000,.03,'square',.03),
  turn:()=>run([660,880],.1,'triangle',.06,.08),
  fanfare:()=>run([523,523,523,659,784,659,784,1047],.2,'triangle',.08,.13)
};
G2.sfx=n=>{if(!G2.sound.sfx)return;try{SFX[n]()}catch(e){}};
const MEL=[72,0,76,79,76,0,74,72,69,0,72,74,76,0,0,0,72,0,76,79,81,0,79,76,74,0,76,74,72,0,0,0],BASS=[48,45,41,43,48,45,43,43];
const hz=n=>440*Math.pow(2,(n-69)/12);
G2.bgm=on=>{
  G2.sound.bgm=on;clearInterval(bgmTimer);bgmTimer=null;
  if(on)bgmTimer=setInterval(()=>{const n=MEL[step%MEL.length];if(n)tone(hz(n),.18,'triangle',.025);if(step%4===0)tone(hz(BASS[(step/4|0)%BASS.length]),.4,'triangle',.04);step++},210);
};
