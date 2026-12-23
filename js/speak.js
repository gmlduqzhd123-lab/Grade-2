/* 문제 읽어 주기 (기기에 들어 있는 한국어 목소리를 써요) */
"use strict";
(()=>{
  const synth=window.speechSynthesis,ko=()=>synth.getVoices().find(v=>/^ko/i.test(v.lang));
  let now=null; // 읽는 중인 글. 변수에 담아 두지 않으면 끝났다는 신호가 안 오는 브라우저가 있어요
  if(synth)synth.getVoices(); // 목소리 목록을 미리 불러 둬요
  G2.canSay=()=>!!synth&&(!synth.getVoices().length||!!ko());
  G2.hush=()=>{if(!now)return;const end=now.done;now=null;synth.cancel();end()};
  G2.say=(text,done=()=>{})=>{
    G2.hush();const u=new SpeechSynthesisUtterance(text),v=ko(),me={u,done};
    u.lang='ko-KR';u.rate=.9;if(v)u.voice=v;
    u.onend=u.onerror=()=>{if(now===me){now=null;done()}};
    now=me;synth.speak(u);
  };
  const MARK={'?':'물음표','!':'느낌표','.':'마침표',',':'쉼표'};
  const plain=s=>MARK[s]||s.replace(/\p{Extended_Pictographic}\uFE0F?/gu,' ').replace(/[「」『』‘’[\]]/g,'').replace(/\(\s*\)/g,' 빈칸 ').replace(/○○/g,'누구누구').replace(/○/g,' 동그라미').replace(/△/g,' 세모').replace(/□/g,' 네모')
    .replace(/×/g,' 곱하기 ').replace(/\+/g,' 더하기 ').replace(/−/g,' 빼기 ').replace(/=/g,' 는 ').replace(/cm/g,'센티미터').replace(/m/g,'미터').replace(/\s+/g,' ').trim();
  /* 소리나 맞춤법을 묻는 문제는 읽어 주면 답이 드러나서, 그 낱말과 보기는 빼고 읽어요 */
  G2.speakable=(q,opts,skip=[])=>{
    const sound=q.opts[0].startsWith('['),spell=/바르게 쓴/.test(q.q);
    if(sound||spell)return plain(q.q.replace(/‘[^’]*’/,'이 낱말'))+' 보기는 눈으로 읽어 보세요.';
    /* ‘ㄱ’의 이름은? → 글자를 읽어 주면 이름이 바로 들려서 ‘이것’이라고 읽어요 */
    return `${plain(q.q.replace(/‘.’의 이름/,'이것의 이름'))} ${opts.map((o,i)=>skip.includes(i)?'':`${i+1}번. ${plain(o)}.`).filter(Boolean).join(' ')}`;
  };
})();
