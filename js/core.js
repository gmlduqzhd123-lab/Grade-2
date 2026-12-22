/* 공통 기능: 화면 이동, 저장, 소리, 알림 창 */
"use strict";
const G2={screens:{}};

G2.$=(s,root=document)=>root.querySelector(s);
G2.$$=(s,root=document)=>[...root.querySelectorAll(s)];
G2.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
G2.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
G2.pick=a=>a[Math.random()*a.length|0];
G2.sleep=ms=>new Promise(r=>setTimeout(r,ms));
G2.load=(key,def)=>{try{const v=JSON.parse(localStorage.getItem('g2_'+key));return v==null?def:v}catch(e){return def}};
G2.save=(key,v)=>{try{localStorage.setItem('g2_'+key,JSON.stringify(v))}catch(e){}};
G2.drop=key=>{try{localStorage.removeItem('g2_'+key)}catch(e){}};

G2.SUBJ={
  kor:{name:'국어',icon:'📕'},
  math:{name:'수학',icon:'📘'},
  int:{name:'통합',icon:'📗'}
};

/* ---------- 화면 이동 (주소의 # 뒤가 화면 이름, 그 뒤 / 다음은 G2.arg) ---------- */
G2.current=null;G2.arg='';
G2.go=name=>{const h='#/'+name;if(location.hash===h||(!name&&!location.hash))G2.route();else location.hash=h};
G2.route=()=>{
  const [name,arg='']=location.hash.replace(/^#\/?/,'').split('/');G2.arg=arg;
  const screen=G2.screens[name]||G2.screens[''];
  if(G2.current&&G2.current.leave)G2.current.leave();
  G2.closeModal();G2.closeAsk();G2.closeAnnounce();
  G2.current=screen;
  const app=G2.$('#app');
  app.className='screen '+(screen.cls||'');
  app.onclick=app.oninput=app.onchange=null;
  app.innerHTML='';
  screen.render(app);
  window.scrollTo(0,0);
};
/* 전체 화면: 지원하지 않는 기기에서는 단추가 나오지 않아요 */
const fullLabel=()=>document.fullscreenElement?'원래 화면':'전체 화면';
G2.fullBtn=()=>document.fullscreenEnabled?`<button class="btn small" data-full>${fullLabel()}</button>`:'';
G2.start=()=>{
  document.addEventListener('click',e=>{if(!e.target.closest('[data-full]'))return;(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>G2.toast('이 기기에서는 전체 화면을 켤 수 없어요'))});
  document.addEventListener('fullscreenchange',()=>G2.$$('[data-full]').forEach(b=>b.textContent=fullLabel()));
  addEventListener('hashchange',G2.route);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){G2.sfx('click');G2.go(b.dataset.go)}});
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!G2.$('#modal').hidden||!G2.$('#ask').hidden)return;
    if(G2.current&&G2.current.key)G2.current.key(e);
  });
  G2.route();
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
};
G2.bar=(title,back='',right='')=>`<header class="bar"><button class="btn small" data-go="${back}">◀ 뒤로</button><h1>${title}</h1><div class="bar-right">${right}</div></header>`;

/* ---------- 창 ---------- */
G2.openModal=(html,cls='')=>{
  const m=G2.$('#modal');m.hidden=false;
  m.innerHTML=`<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  return m.firstElementChild;
};
G2.closeModal=()=>{const m=G2.$('#modal');m.hidden=true;m.innerHTML=''};
let askDone=null;
G2.closeAsk=()=>{if(askDone)askDone(false)};
G2.ask=(msg,yes='네',no='아니요')=>new Promise(res=>{
  G2.closeAsk();
  const el=G2.$('#ask');el.hidden=false;
  el.innerHTML=`<div class="box narrow" role="alertdialog" aria-modal="true"><p class="ask-msg">${G2.esc(msg)}</p><div class="row"><button class="btn" data-a="0">${no}</button><button class="btn mark" data-a="1">${yes}</button></div></div>`;
  askDone=v=>{askDone=null;el.hidden=true;el.innerHTML='';res(v)};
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
