/* 손으로 해 보는 활동: 글자 만들기(#/letters), 수 가르기와 모으기(#/numbers)
   전자칠판과 태블릿에서 똑같이 써요. 연습이라서 학생 기록이나 도장은 남기지 않아요. */
"use strict";
(()=>{
  const $=G2.$,N=5; // 한 번에 5개씩
  /* 처음 온 기기가 QR로 바로 들어오면 1학년으로 시작해요 */
  const enter=()=>{if(!G2.grade&&G2.canGrade('1'))G2.setGrade('1')};
  const seg=(k,now,list,label)=>`<div class="seg" role="group" aria-label="${label}">${list.map(([v,t])=>`<button data-k="${k}" data-v="${v}" class="${v===now?'on':''}" aria-pressed="${v===now}">${t}</button>`).join('')}</div>`;
  const steps=(i,done)=>`<div class="steps" role="img" aria-label="${N}개 가운데 ${Math.min(i+1,N)}번째">${Array.from({length:N},(_,k)=>`<i class="${k<i||(done&&k===i)?'ok':k===i?'now':''}"></i>`).join('')}</div>`;
  const ear=()=>G2.canSay()?'<button class="ear" data-do="say">🔊<b>듣기</b></button>':'';
  const finish=(text)=>`<div class="result"><div class="owl">${G2.pic.owl}</div><h2>${text}</h2><div class="row"><button class="btn mark" data-do="again">또 하기</button><button class="btn" data-go="">처음 화면으로</button></div></div>`;
  const bar=title=>G2.bar(title,'',`<button class="btn small" id="p-send">태블릿으로 보내기</button>${G2.fullBtn()}`);
  const speak=text=>{if(G2.canSay())G2.say([G2.sayOpt(text)],()=>{},{rate:.8});else G2.toast('이 기기에는 한국어 목소리가 없어요')};
  /* 누르면 다시 그리는 화면: 누른 단추의 data-do 이름으로 할 일을 찾아요 */
  const wire=(root,acts,draw)=>{
    root.onclick=e=>{const b=e.target.closest('[data-do]');if(!b||b.disabled)return;if(acts[b.dataset.do](b.dataset.v)===false)return;draw();
      if(document.activeElement===document.body)G2.focus($('[data-do=next],[data-do=again]',root))}; // 맞히면 다음 단추로
  };

  /* ---------- 글자 만들기 ---------- */
  const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JONG=' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const BASIC='ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ',TWIN='ㄲㄸㅃㅆㅉ',VOWEL='ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ';
  const join=(c,v,b='')=>String.fromCharCode(0xAC00+(CHO.indexOf(c)*21+JUNG.indexOf(v))*28+JONG.indexOf(b||' '));
  const split=s=>{const n=s.charCodeAt(0)-0xAC00;return {c:CHO[n/588|0],v:JUNG[(n%588)/28|0],b:JONG[n%28].trim()}};
  /* [그림, 낱말, 만들 글자의 순서(1부터)]. 만들 글자는 기본 자음자와 모음자, 받침 하나로 된 것만 넣어요 */
  const WORDS={
    open:[['🦋','나비',2],['🌳','나무',1],['🌳','나무',2],['🌊','바다',1],['🧢','모자',1],['🧢','모자',2],['🦁','사자',1],['🥒','오이',1],['🍇','포도',1],['🍇','포도',2],['🥛','우유',2],['🦊','여우',1],['🌶️','고추',2],['🍕','피자',1],['👞','구두',1],['🕷️','거미',2],['🐮','소',1],['🦆','오리',2],['⚾','야구',1],['🍅','토마토',1],['🍠','고구마',3],['🦛','하마',1],['🚂','기차',2],['🍌','바나나',2]],
    final:[['🌙','달',1],['⭐','별',1],['✋','손',1],['🚪','문',1],['🐻','곰',1],['⛰️','산',1],['🏠','집',1],['🍊','귤',1],['🥕','당근',1],['🥕','당근',2],['✏️','연필',2],['🍉','수박',2],['👟','신발',2],['☁️','구름',2],['🍄','버섯',2],['🎒','가방',2],['🍬','사탕',2],['🧦','양말',1],['🧤','장갑',2],['🎈','풍선',1],['☂️','우산',2],['👓','안경',2],['🦒','기린',2],['🐢','거북',2],['🎁','선물',2],['🎃','호박',2],['🦕','공룡',1]]
  };
  const PLACE={c:'자음자',v:'모음자',b:'받침'},flat=v=>'ㅗㅛㅜㅠㅡ'.includes(v);
  let L=null,lMode='open',word=''; // word: 마음껏 만들기에서 모은 글자
  const letter=()=>{
    const [pic,w,at]=L.list[L.i],goal=split(w[at-1]),must=[...new Set([goal.c,goal.b].filter(Boolean))];
    const more=G2.shuffle([...BASIC].filter(x=>!must.includes(x))).slice(0,6-must.length),vow=G2.shuffle([...VOWEL].filter(x=>x!==goal.v)).slice(0,3);
    Object.assign(L,{pic,w,at,goal,slot:{c:'',v:'',b:''},bad:[],hint:false,ok:false,cons:[...BASIC].filter(x=>must.includes(x)||more.includes(x)),vows:[...VOWEL].filter(x=>x===goal.v||vow.includes(x))});
  };
  const newLetters=()=>{
    if(lMode==='free'){L={free:true,slot:{c:'',v:'',b:''},bad:[]};return}
    /* 같은 낱말이 한 번에 두 번 나오지 않게 */
    const seen=new Set();L={list:G2.shuffle([...WORDS[lMode]]).filter(x=>!seen.has(x[1])&&seen.add(x[1])).slice(0,N),i:0,end:false};letter();
  };
  const made=()=>L.slot.c&&L.slot.v?join(L.slot.c,L.slot.v,L.slot.b):'';
  const put=x=>{
    if(L.ok)return false;
    const s=L.slot,vowel=JUNG.includes(x),last=L.free||L.goal.b;let to='v';
    if(!vowel){
      /* 빈 자리부터 채우고, 빈 자리가 없으면 고쳐야 할 자리를 바꿔요 */
      to=!s.c?'c':last&&!s.b?'b':L.bad.find(k=>k!=='v')||(last?'b':'c');
      if(to==='b'&&!JONG.includes(x)){G2.toast(`${x}은 받침으로 쓰지 않아요`);return false}
    }
    s[to]=x;L.bad=L.bad.filter(k=>k!==to);G2.sfx('click');
    if(L.free)return;
    const need=['c','v',...(L.goal.b?['b']:[])];
    if(need.some(k=>!s[k])||L.bad.length)return;
    L.bad=need.filter(k=>s[k]!==L.goal[k]);L.ok=!L.bad.length;L.at0=Date.now();G2.sfx(L.ok?'correct':'wrong');
  };
  const slotBtn=k=>{
    const x=L.slot[k],ghost=!x&&L.hint?L.goal[k]:'';
    return `<button class="slot ${k} ${L.bad.includes(k)?'fix':''} ${x?'full':''}" data-do="take" data-v="${k}" ${x&&!L.ok?'':'disabled'} aria-label="${PLACE[k]} 자리${x?`, ${x}, 누르면 빼요`:', 비어 있어요'}">${x||(ghost?`<em>${ghost}</em>`:`<small>${PLACE[k]}</small>`)}</button>`;
  };
  const tiles=(list,cls)=>`<div class="tiles ${cls}">${[...list].map(x=>`<button class="jamo" data-do="put" data-v="${x}" ${L.ok?'disabled':''}>${x}</button>`).join('')}</div>`;
  const drawLetters=()=>{
    $('#play').className=L.free?'free':'';
    if(L.end){$('#play').innerHTML=finish(`글자 <em>${N}개</em>를 만들었어요!`);return}
    const v=L.free?L.slot.v:L.goal.v,g=made(),last=L.free||L.goal.b;
    const frame=`<div class="frame ${flat(v)&&v?'tall':'wide'} ${last?'three':''}">${slotBtn('c')}${slotBtn('v')}${last?slotBtn('b'):''}</div>`;
    const tray=`<div class="tray"><h2>자음자</h2>${tiles(L.free?BASIC+TWIN:L.cons,'cons')}<h2>모음자</h2>${tiles(L.free?'ㅏㅐㅑㅓㅔㅕㅗㅛㅜㅠㅡㅣ':L.vows,'vows')}</div>`;
    if(L.free){
      $('#play').innerHTML=`<div class="p-ask"><h2>자음자와 모음자를 골라 글자를 만들어요</h2></div>
        <div class="letters"><div class="build">${frame}<div class="grow" aria-live="polite">${g?`<b>${g}</b>`:'<small>만든 글자</small>'}</div>
          <div class="pair"><button class="btn" data-do="empty" ${L.slot.c||L.slot.v||L.slot.b?'':'disabled'}>비우기</button><button class="btn mark" data-do="add" ${g&&word.length<6?'':'disabled'}>낱말에 넣기</button></div></div>${tray}</div>
        <div class="word"><h2>내가 만든 낱말</h2><div class="cells big" aria-live="polite">${[...word].map(c=>`<i>${c}</i>`).join('')||'<i></i><i></i>'}</div><div class="pair">${G2.canSay()?`<button class="btn small" data-do="say" ${word||g?'':'disabled'}>🔊 듣기</button>`:''}<button class="btn small" data-do="cut" ${word?'':'disabled'}>한 글자 지우기</button></div></div>`;
      return;
    }
    const cells=[...L.w].map((c,i)=>i===L.at-1?`<i class="${L.ok?'hit':'blank'}">${L.ok?c:'?'}</i>`:`<i>${c}</i>`).join('');
    $('#play').innerHTML=`${steps(L.i,L.ok)}
      <div class="p-ask">${ear()}<g2-pic class="p-emo" aria-hidden="true">${L.pic}</g2-pic><div class="cells big" role="img" aria-label="${L.ok?L.w:'빈칸이 있는 낱말'}">${cells}</div><h2 aria-live="polite">${L.bad.length?`‘${g}’${L.slot.b?'이':'가'} 됐어요. <span class="redo">${L.bad.map(k=>PLACE[k]).join(', ')}</span> 자리를 다시 골라요`:L.ok?'잘 만들었어요!':L.hint?'흐린 글자를 보고 똑같이 골라요':[...L.w].length>1?'물음표에 들어갈 글자를 만들어요':'그림에 알맞은 글자를 만들어요'}</h2></div>
      <div class="letters"><div class="build">${frame}${L.ok?'':`<div class="pair"><button class="btn" data-do="hint" ${L.hint?'disabled':''}>💡 힌트</button><button class="btn" data-do="empty" ${L.slot.c||L.slot.v||L.slot.b?'':'disabled'}>비우기</button></div>`}</div>
        ${L.ok?`<div class="won"><p class="sum">${[L.goal.c,L.goal.v,L.goal.b].filter(Boolean).join(' + ')} = <b>${g}</b></p><button class="btn mark big" data-do="next">${L.i+1<N?'다음 글자':'끝내기'}</button></div>`:tray}</div>`;
  };
  G2.letterWords=WORDS;G2.splitLetter=split;
  G2.screens.letters={
    cls:'play',
    render(el){
      enter();if(['open','final','free'].includes(G2.arg))lMode=G2.arg;
      word='';newLetters();
      el.innerHTML=bar('글자 만들기')+`<div class="tools" id="p-tools"></div><section id="play"></section>`;
      const draw=()=>{G2.keepFocus(drawLetters)},tools=()=>{$('#p-tools').innerHTML=seg('mode',lMode,[['open','받침 없는 글자'],['final','받침 있는 글자'],['free','마음껏 만들기']],'만들 글자')};
      $('#p-tools').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||b.dataset.v===lMode)return;G2.sfx('click');G2.hush();lMode=b.dataset.v;newLetters();G2.keepFocus(tools);draw()};
      $('#p-send').onclick=()=>G2.showQr('letters/'+lMode,'태블릿으로 찍어요','글자 만들기를 해요');
      wire($('#play'),{
        put,
        take:k=>{L.slot[k]='';L.bad=L.bad.filter(x=>x!==k);G2.sfx('click')},
        empty:()=>{L.slot={c:'',v:'',b:''};L.bad=[];G2.sfx('click')},
        hint:()=>{L.hint=true;for(const k of L.bad)L.slot[k]='';L.bad=[];G2.sfx('open')},
        next:()=>{if(Date.now()-L.at0<350)return false;G2.hush();if(++L.i<N)letter();else{L.end=true;G2.sfx('fanfare');G2.confetti()}},
        again:()=>newLetters(),
        add:()=>{word+=made();L.slot={c:'',v:'',b:''};G2.sfx('good')},
        cut:()=>{word=word.slice(0,-1);G2.sfx('click')},
        say:()=>{speak(L.free?word||made():L.w);return false}
      },draw);
      tools();draw();
    },
    leave:()=>G2.hush()
  };

  /* ---------- 수 가르기와 모으기 ---------- */
  const THINGS=['🍎','🍓','🍊','⭐','🐥','🌸','🎈','🍪'];
  const open=n=>[2,4,5,9].includes(n); // 받침 없이 끝나는 수: 이, 사, 오, 구
  const wa=n=>n+(open(n)?'와':'과'),nun=n=>n+(open(n)?'는':'은'),rul=n=>n+(open(n)?'를':'을'),ro=n=>n+([3,6,10].includes(n)?'으로':'로');
  const RANGE={5:[3,5],9:[5,9],10:[10,10]};
  let M=null,mMode='join',max='5',whole=5;
  const sum=()=>{const q=M.list[M.i],ans=mMode==='join'?q.w:q.b;
    const near=[ans-1,ans+1,ans-2,ans+2,ans+3].filter(n=>n>0&&n<=10);
    M.q=q;M.ans=ans;M.opts=G2.shuffle([ans,...G2.shuffle(near.slice(0,3)).slice(0,2)]);M.moved=[];M.out=[];M.ok=false;M.e=G2.pick(THINGS)};
  const newNumbers=()=>{
    if(mMode==='ways'){M={ways:true,e:G2.pick(THINGS),left:Array(whole).fill(true),found:[]};return}
    const all=[],[lo,hi]=RANGE[max];
    for(let w=lo;w<=hi;w++)for(let a=1;a<w;a++)all.push({w,a,b:w-a});
    M={list:G2.shuffle(all).slice(0,N),i:0,end:false};sum();
  };
  const thing=(id,where,no='')=>`<button class="thing" data-do="move" data-v="${id}" ${M.ok?'disabled':''} aria-label="${id+1}번 그림 ${where}">${M.e}${no?`<i>${no}</i>`:''}</button>`;
  const plate=(cls,label,num,items)=>`<div class="plate ${cls}" role="group" aria-label="${label}"><b class="num">${num}</b><div class="things">${items.join('')}</div></div>`;
  const drawNumbers=()=>{
    const el=$('#play');
    if(M.end){el.innerHTML=finish(`문제 <em>${N}개</em>를 풀었어요!`);return}
    if(M.ways){
      const a=M.left.filter(Boolean).length,b=whole-a,can=a&&b,has=M.found.includes(a),all=M.found.length===whole-1;
      const side=on=>M.left.flatMap((x,i)=>x===on?[thing(i,'옮기기')]:[]);
      el.innerHTML=`<div class="p-ask">${ear()}<h2>${rul(whole)} 두 묶음으로 갈라요. 그림을 누르면 옆으로 옮겨 가요.</h2></div>
        <div class="tools">${`<div class="seg nums" role="group" aria-label="가를 수">${[3,4,5,6,7,8,9,10].map(n=>`<button data-do="whole" data-v="${n}" class="${n===whole?'on':''}" aria-pressed="${n===whole}">${n}</button>`).join('')}</div>`}</div>
        <div class="tree ways"><div class="whole-num">${whole}</div>${plate('one','왼쪽 묶음',a,side(true))}${plate('two','오른쪽 묶음',b,side(false))}</div>
        <div class="p-foot"><p class="tell" aria-live="polite">${can?`${nun(whole)} <b>${wa(a)} ${ro(b)}</b> 가를 수 있어요.`:'그림을 눌러 두 묶음으로 나눠 봐요.'}</p><button class="btn mark" data-do="keep" ${can&&!has?'':'disabled'}>${has?'찾은 방법이에요':'이 방법 적기'}</button></div>
        <div class="found"><h2>${all?'모두 찾았어요!':'찾은 방법'} <small>${M.found.length} / ${whole-1}</small></h2><ul>${[...M.found].sort((x,y)=>x-y).map(x=>`<li>${wa(x)} ${whole-x}</li>`).join('')}</ul></div>`;
      return;
    }
    const q=M.q,join=mMode==='join',ids=[...Array(q.w).keys()],on=i=>M.moved.includes(i),ask=M.ok?`<span class="hit">${M.ans}</span>`:'?';
    let one,two,top;
    if(join){
      top=M.moved.map((i,k)=>thing(i,'되돌리기',k+1));
      one=ids.filter(i=>i<q.a&&!on(i)).map(i=>thing(i,'모으기'));two=ids.filter(i=>i>=q.a&&!on(i)).map(i=>thing(i,'모으기'));
    }else{
      top=ids.filter(i=>!on(i)).map(i=>thing(i,'가르기'));
      one=M.moved.slice(0,q.a).map(i=>thing(i,'되돌리기'));two=M.moved.slice(q.a).map((i,k)=>thing(i,'되돌리기',k+1));
    }
    const text=join?`${wa(q.a)} ${rul(q.b)} 모으면 얼마일까요?`:`${nun(q.w)} ${wa(q.a)} 얼마로 가를 수 있을까요?`;
    M.text=text;
    const W=plate('top',join?'모은 수':'가를 수',join?ask:q.w,top),A=plate('one','왼쪽 묶음',q.a,one),B=plate('two','오른쪽 묶음',join?q.b:ask,two);
    el.innerHTML=`${steps(M.i,M.ok)}<div class="p-ask">${ear()}<h2>${text}</h2></div>
      <div class="tree ${join?'join':'split'}">${join?A+B+W:W+A+B}</div>
      <div class="p-foot">${M.ok
        ?`<p class="tell good">${join?`${wa(q.a)} ${rul(q.b)} 모으면 <b>${q.w}</b>`:`${nun(q.w)} ${wa(q.a)} <b>${ro(q.b)}</b> 갈라요`}</p><button class="btn mark big" data-do="next">${M.i+1<N?'다음 문제':'끝내기'}</button>`
        :`<div class="nums3" role="group" aria-label="답 고르기">${M.opts.map(n=>`<button class="btn big" data-do="answer" data-v="${n}" ${M.out.includes(n)?'disabled':''}>${n}</button>`).join('')}</div><p class="tell" aria-live="polite">${M.out.length?'다시 세어 봐요. ':''}${join?'그림을 누르면 하나씩 모이면서 셀 수 있어요.':'그림을 누르면 왼쪽부터 차례로 갈라져요.'}</p>`}</div>`;
  };
  G2.screens.numbers={
    cls:'play',
    render(el){
      enter();
      const [m,r]=G2.arg.split('-');if(['join','split','ways'].includes(m)){mMode=m;if(m==='ways'&&+r>=3&&+r<=10)whole=+r;if(m!=='ways'&&RANGE[r])max=r}
      newNumbers();
      el.innerHTML=bar('수 가르기와 모으기')+`<div class="tools" id="p-tools"></div><section id="play" class="math"></section>`;
      const draw=()=>G2.keepFocus(drawNumbers),tools=()=>{$('#p-tools').innerHTML=seg('mode',mMode,[['join','모으기'],['split','가르기'],['ways','여러 가지로 가르기']],'활동')+(mMode==='ways'?'':seg('max',max,[['5','5까지'],['9','9까지'],['10','10']],'수의 크기'))};
      $('#p-tools').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||b.classList.contains('on'))return;G2.sfx('click');G2.hush();if(b.dataset.k==='mode')mMode=b.dataset.v;else max=b.dataset.v;newNumbers();G2.keepFocus(tools);draw()};
      $('#p-send').onclick=()=>G2.showQr(`numbers/${mMode}-${mMode==='ways'?whole:max}`,'태블릿으로 찍어요','수 가르기와 모으기를 해요');
      wire($('#play'),{
        move:v=>{
          const i=+v;G2.sfx('click');
          if(M.ways)M.left[i]=!M.left[i];else M.moved=M.moved.includes(i)?M.moved.filter(x=>x!==i):[...M.moved,i];
        },
        answer:v=>{
          if(+v!==M.ans){M.out.push(+v);G2.sfx('wrong');return}
          M.ok=true;M.at0=Date.now();G2.sfx('correct');
          M.moved=[...M.moved,...Array(M.q.w).keys()].filter((x,k,a)=>a.indexOf(x)===k); // 남은 그림도 제자리로
        },
        next:()=>{if(Date.now()-M.at0<350)return false;G2.hush();if(++M.i<N)sum();else{M.end=true;G2.sfx('fanfare');G2.confetti()}},
        again:()=>newNumbers(),
        whole:v=>{whole=+v;newNumbers();G2.sfx('click')},
        keep:()=>{M.found.push(M.left.filter(Boolean).length);const all=M.found.length===whole-1;G2.sfx(all?'fanfare':'good');if(all)G2.confetti()},
        say:()=>{const a=M.ways&&M.left.filter(Boolean).length;speak(M.ways?(a&&a<whole?`${nun(whole)} ${wa(a)} ${ro(whole-a)} 가를 수 있어요`:`${rul(whole)} 두 묶음으로 갈라요`):M.text);return false}
      },draw);
      tools();draw();
    },
    leave:()=>G2.hush()
  };

  /* 첫 화면과 혼자 복습하기에 넣는 단추. 1학년 내용이라 2학년만 고르면 나오지 않아요 */
  G2.canPlay=()=>G2.canGrade('1')&&G2.grade!=='2';
  G2.playBtns=()=>'<button class="act-row" data-go="letters"><span class="act-pic">🧩</span><span><b>글자 만들기</b><small>자음자와 모음자를 골라요</small></span></button><button class="act-row" data-go="numbers"><span class="act-pic">🍎</span><span><b>수 가르기와 모으기</b><small>그림을 나누고 모아요</small></span></button>';
})();
