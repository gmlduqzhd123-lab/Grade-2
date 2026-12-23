/* data 폴더의 글을 앱에서 쓰는 모양으로 바꿔요 */
"use strict";
(()=>{
  const code={국어:'kor',수학:'math',통합:'int'};
  /* 문제 글이 같으면 번호도 같아서, 문제를 추가해도 학생 기록이 그대로 이어져요 */
  const hash=s=>{let h=5381;for(const c of s)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};

  /* 2학년 주제 번호(1-kor-0)는 이미 나눠 준 QR과 기록에 쓰여서 그대로 두고, 1학년에만 g1-을 붙여요 */
  const SOURCE={1:G2.GRADE1,2:{topics:G2.TOPIC_SOURCE,questions:G2.QUESTION_SOURCE}};
  G2.topics=[];
  for(const grade of ['1','2'])for(const sem of ['1','2'])for(const subj of ['kor','math','int'])
    SOURCE[grade].topics[sem][subj].forEach(([icon,hint,name,learn],i)=>G2.topics.push({id:`${grade==='1'?'g1-':''}${sem}-${subj}-${i}`,grade,sem,subj,icon,hint,name,learn}));
  G2.topic=id=>G2.topics.find(t=>t.id===id);

  /* 문제나 보기 맨 앞의 {그림}. 글과 그림을 따로 두어서, 그림을 넣거나 빼도 문제 번호와 기록이 그대로예요.
     {🦋} · {🍓*6 🍊*4} · {시계 2:30} · {묶음 3 6} · {모으기 2 3} · {색 빨파파} · {저울 🍉 🍓} · {연필 7 4} · {태극기}
     name은 그림을 말로 풀어 쓴 것이고, 글이 없는 보기에서는 보기 글이 돼요 */
  const EMO=/^\p{Extended_Pictographic}/u,COLOR={빨:'빨강',파:'파랑',노:'노랑',초:'초록'};
  G2.picSpec=s=>{
    const [kind,...v]=s.trim().split(/\s+/),n=v.map(Number),two=v.length===2,num=(a,b)=>two&&n.every(x=>Number.isInteger(x)&&x>=a&&x<=b);
    if(kind==='시계'){
      const m=(v[0]||'').match(/^(\d{1,2}):(00|30)$/),h=m&&+m[1];if(!m||v.length>1||h<1||h>12)return null;
      return {kind:'clock',v:[h,+m[2]],name:m[2]==='00'?`짧은바늘 ${h}, 긴바늘 12`:`짧은바늘 ${h}${[2,4,5,9,12].includes(h)?'와':'과'} ${h%12+1} 사이, 긴바늘 6`};
    }
    if(kind==='묶음')return num(0,9)?{kind:'tens',v:n,name:`10개씩 묶음 ${n[0]}개와 낱개 ${n[1]}개`}:null;
    if(kind==='모으기')return num(1,9)?{kind:'gather',v:n,name:`빨간 점 ${n[0]}개와 파란 점 ${n[1]}개`}:null;
    if(kind==='연필')return num(1,9)?{kind:'pencils',v:n,name:'위아래로 놓인 연필 두 자루'}:null;
    if(kind==='색')return v.length===1&&[...v[0]].every(c=>COLOR[c])?{kind:'colors',v:[...v[0]],name:[...v[0]].map(c=>COLOR[c]).join(', ')}:null;
    if(kind==='저울')return two&&v.every(x=>EMO.test(x))?{kind:'scale',v,name:'왼쪽이 아래로 내려간 양팔저울'}:null;
    if(kind==='태극기')return v.length?null:{kind:'flag',v,name:'우리나라 국기'};
    if(!EMO.test(kind))return null;
    const rows=[kind,...v].map(x=>x.split('*'));
    if(rows.every(r=>r.length===2&&+r[1]>0&&+r[1]<=10))return {kind:'count',v:rows.map(r=>[r[0],+r[1]]),name:rows.map(r=>`${r[0]} ${r[1]}개`).join(', ')};
    return rows.some(r=>r.length>1)?null:{kind:'emoji',v:[kind,...v],name:''};
  };
  const cut=s=>{const m=s.match(/^\{([^}]*)\}\s*(.*)$/);return m?{pic:m[1],text:m[2]}:{pic:'',text:s}};

  G2.parseQuestions=(text,grade='2')=>{
    const list=[],errors=[];let topic=null;
    text.split(/\r?\n/).forEach((raw,i)=>{
      let line=raw.trim();const at=`${grade}학년 ${i+1}번째 줄`;
      if(!line)return;
      if(line.startsWith('##')){
        const m=line.match(/^##\s*([12])학기\s+(국어|수학|통합)\s+(.+)$/);
        topic=m&&G2.topics.find(t=>t.grade===grade&&t.sem===m[1]&&t.subj===code[m[2]]&&t.name===m[3].trim());
        if(!topic)errors.push(`${at}: 배움 지도에 없는 주제예요 → ${line}`);
        return;
      }
      const check=line.startsWith('★');if(check)line=line.slice(1).trim();
      const end=line.lastIndexOf('=>'),note=end<0?'':line.slice(end+2).trim();
      const cells=(end<0?line:line.slice(0,end)).split('|').map(s=>cut(s.trim())),badPic=cells.find(c=>c.pic&&!G2.picSpec(c.pic)||/[{}]/.test(c.text));
      if(badPic){errors.push(`${at}: 알 수 없는 그림이에요 → {${badPic.pic||badPic.text}}`);return}
      const only=cells.length>1&&cells.slice(1).every(c=>c.pic&&!c.text); // 글 없이 그림에서 고르는 문제
      const [q,a,...wrong]=cells.map((c,k)=>c.text||(k&&c.pic?G2.picSpec(c.pic).name:'')),pics={};
      cells.slice(1).forEach((c,k)=>{if(c.pic)pics[[a,...wrong][k]]=c.pic});
      if(!topic)errors.push(`${at}: 어느 주제의 문제인지 알 수 없어요`);
      else if(!q||!a||!wrong.length||wrong.some(w=>!w))errors.push(`${at}: 문제 | 정답 | 오답 모양이 아니에요 → ${line.slice(0,30)}`);
      else if(new Set([a,...wrong]).size!==wrong.length+1)errors.push(`${at}: 같은 보기가 두 번 있어요 → ${q}`);
      else if(!note)errors.push(`${at}: 해설이 없어요 → ${q}`);
      else list.push({id:hash(grade==='1'?'1학년 '+q:q),grade,q:q.replace(/\(\s+\)/g,'(\u2003\u2003)'),a,opts:[a,...wrong],pic:cells[0].pic,pics,only,note,topic:topic.id,check});
    });
    return {list,errors};
  };
  const parsed=['1','2'].map(g=>G2.parseQuestions(SOURCE[g].questions,g));
  G2.questionErrors=parsed.flatMap(p=>p.errors);
  G2.questionErrors.forEach(e=>console.warn('[문제 모음]',e));
  G2.questions=parsed.flatMap(p=>p.list);
  const byId=new Map(G2.questions.map(q=>[q.id,q]));
  G2.question=id=>byId.get(id);
  /* QR에 담는 짧은 문제 번호 4글자 */
  G2.code=q=>q.id.padStart(4,'0').slice(-4);
  G2.fromCodes=s=>[...new Set((s.match(/.{4}/g)||[]).map(c=>G2.questions.find(q=>G2.code(q)===c)).filter(Boolean))];

  /* 학기('0'은 전체), 과목('all'은 전체), 학년('all'은 모두)으로 고르기 */
  G2.inScope=(sem,subj,grade=G2.grade)=>G2.questions.filter(q=>{const t=G2.topic(q.topic);return (!grade||grade==='all'||q.grade===grade)&&(sem==='0'||t.sem===sem)&&(subj==='all'||t.subj===subj)});
  /* 주제가 골고루 나오도록 n개 뽑기 */
  G2.spread=(pool,n)=>{
    const groups=new Map();
    G2.shuffle([...pool]).forEach(q=>{if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q)});
    const lists=G2.shuffle([...groups.values()]),out=[];
    for(let r=0;out.length<n&&lists.some(l=>l[r]);r++)for(const l of lists)if(l[r]&&out.length<n)out.push(l[r]);
    return G2.shuffle(out);
  };
})();
