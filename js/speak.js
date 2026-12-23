/* 문제 읽어 주기 (기기에 들어 있는 한국어 목소리를 써요) */
"use strict";
(()=>{
  const synth=window.speechSynthesis,ko=()=>synth.getVoices().find(v=>/^ko/i.test(v.lang));
  let now=null; // 읽는 중인 글. 변수에 담아 두지 않으면 끝났다는 신호가 안 오는 브라우저가 있어요
  if(synth)synth.getVoices(); // 목소리 목록을 미리 불러 둬요
  G2.canSay=()=>!!synth&&(!synth.getVoices().length||!!ko());
  G2.hush=()=>{if(!now)return;const end=now.done;now=null;synth.cancel();end()};
  /* 글 여러 개를 차례로 읽어요. on(i)는 i번째 글을 읽기 시작할 때, done은 다 읽거나 멈췄을 때 불러요 */
  G2.say=(text,done=()=>{},{rate=.9,on=()=>{}}={})=>{
    G2.hush();const list=[].concat(text),v=ko(),me={done};now=me;
    const read=i=>{
      const u=me.u=new SpeechSynthesisUtterance(list[i]);u.lang='ko-KR';u.rate=rate;if(v)u.voice=v;
      u.onend=()=>{if(now!==me)return;if(i+1<list.length)read(i+1);else{now=null;done()}};
      u.onerror=()=>{if(now===me){now=null;done()}};
      on(i);synth.speak(u);
    };
    read(0);
  };
  const MARK={'?':'물음표','!':'느낌표','.':'마침표',',':'쉼표'};
  /* 낱자는 읽지 못하는 목소리가 있어서 이름으로 바꿔 읽어요 */
  const JAMO=Object.fromEntries('ㄱ기역 ㄲ쌍기역 ㄴ니은 ㄷ디귿 ㄸ쌍디귿 ㄹ리을 ㅁ미음 ㅂ비읍 ㅃ쌍비읍 ㅅ시옷 ㅆ쌍시옷 ㅇ이응 ㅈ지읒 ㅉ쌍지읒 ㅊ치읓 ㅋ키읔 ㅌ티읕 ㅍ피읖 ㅎ히읗 ㅏ아 ㅑ야 ㅓ어 ㅕ여 ㅗ오 ㅛ요 ㅜ우 ㅠ유 ㅡ으 ㅣ이 ㄵ니은지읒 ㄺ리을기역'.split(' ').map(x=>[x[0],x.slice(1)]));
  const plain=s=>MARK[s]||s.replace(/[ㄱ-ㅣ]/g,c=>JAMO[c]||c).replace(/\p{Extended_Pictographic}\uFE0F?/gu,' ').replace(/[「」『』‘’[\]]/g,'').replace(/\(\s*\)/g,' 빈칸 ').replace(/○○/g,'누구누구').replace(/○/g,' 동그라미').replace(/△/g,' 세모').replace(/□/g,' 네모')
    .replace(/×/g,' 곱하기 ').replace(/\+/g,' 더하기 ').replace(/−/g,' 빼기 ').replace(/=/g,' 는 ').replace(/cm/g,'센티미터').replace(/m/g,'미터').replace(/\s+/g,' ').replace(/빈칸 (?=[.,])/g,'빈칸').trim();
  /* 소리나 맞춤법을 묻는 문제는 읽어 주면 답이 드러나서, 그 낱말과 보기는 빼고 읽어요 */
  const spell=q=>q.opts[0].startsWith('[')||/바르게 (띄어 )?쓴/.test(q.q);
  G2.canSayOpts=q=>!spell(q)&&!q.only;
  G2.sayOpt=o=>plain(o);
  /* [문제, 보기 1, 보기 2 …]. 힌트로 지운 보기(skip)는 빈칸으로 둬요 */
  G2.speakable=(q,opts,skip=[])=>{
    if(q.only)return [plain(q.q)+' 그림을 보고 골라 보세요.'];
    if(spell(q))return [plain(/띄어 쓴/.test(q.q)?q.q:q.q.replace(/‘[^’]*’/,'이 낱말').replace('이 낱말를','이 낱말을'))+' 보기는 눈으로 읽어 보세요.'];
    /* ‘ㄱ’의 이름은? → 글자를 읽어 주면 이름이 바로 들려서 ‘이것’이라고 읽어요 */
    return [plain(q.q.replace(/‘.’의 이름/,'이것의 이름')),...opts.map((o,i)=>skip.includes(i)?'':`${i+1}번. ${plain(o)}`.replace(/[^.!?]$/,'$&.'))];
  };
})();
