/* data 폴더의 글을 앱에서 쓰는 모양으로 바꿔요 */
"use strict";
(()=>{
  const code={국어:'kor',수학:'math',통합:'int'};
  /* 문제 글이 같으면 번호도 같아서, 문제를 추가해도 학생 기록이 그대로 이어져요 */
  const hash=s=>{let h=5381;for(const c of s)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};

  G2.topics=[];
  for(const sem of ['1','2'])for(const subj of ['kor','math','int'])
    G2.TOPIC_SOURCE[sem][subj].forEach(([icon,hint,name,learn],i)=>G2.topics.push({id:`${sem}-${subj}-${i}`,sem,subj,icon,hint,name,learn}));
  G2.topic=id=>G2.topics.find(t=>t.id===id);

  G2.parseQuestions=text=>{
    const list=[],errors=[];let topic=null;
    text.split(/\r?\n/).forEach((raw,i)=>{
      let line=raw.trim();const at=`${i+1}번째 줄`;
      if(!line)return;
      if(line.startsWith('##')){
        const m=line.match(/^##\s*([12])학기\s+(국어|수학|통합)\s+(.+)$/);
        topic=m&&G2.topics.find(t=>t.sem===m[1]&&t.subj===code[m[2]]&&t.name===m[3].trim());
        if(!topic)errors.push(`${at}: 배움 지도에 없는 주제예요 → ${line}`);
        return;
      }
      const check=line.startsWith('★');if(check)line=line.slice(1).trim();
      const cut=line.lastIndexOf('=>'),note=cut<0?'':line.slice(cut+2).trim();
      const [q,a,...wrong]=(cut<0?line:line.slice(0,cut)).split('|').map(s=>s.trim());
      if(!topic)errors.push(`${at}: 어느 주제의 문제인지 알 수 없어요`);
      else if(!q||!a||!wrong.length||wrong.some(w=>!w))errors.push(`${at}: 문제 | 정답 | 오답 모양이 아니에요 → ${line.slice(0,30)}`);
      else if(new Set([a,...wrong]).size!==wrong.length+1)errors.push(`${at}: 같은 보기가 두 번 있어요 → ${q}`);
      else if(!note)errors.push(`${at}: 해설이 없어요 → ${q}`);
      else list.push({id:hash(q),q:q.replace(/\(\s+\)/g,'(\u2003\u2003)'),a,opts:[a,...wrong],note,topic:topic.id,check});
    });
    return {list,errors};
  };
  const parsed=G2.parseQuestions(G2.QUESTION_SOURCE);
  parsed.errors.forEach(e=>console.warn('[문제 모음]',e));
  G2.questionErrors=parsed.errors;
  G2.questions=parsed.list;
  const byId=new Map(G2.questions.map(q=>[q.id,q]));
  G2.question=id=>byId.get(id);
  /* QR에 담는 짧은 문제 번호 4글자 */
  G2.code=q=>q.id.padStart(4,'0').slice(-4);
  G2.fromCodes=s=>[...new Set((s.match(/.{4}/g)||[]).map(c=>G2.questions.find(q=>G2.code(q)===c)).filter(Boolean))];

  /* 학기('0'은 전체)와 과목('all'은 전체)으로 고르기 */
  G2.inScope=(sem,subj)=>G2.questions.filter(q=>{const t=G2.topic(q.topic);return (sem==='0'||t.sem===sem)&&(subj==='all'||t.subj===subj)});
  /* 주제가 골고루 나오도록 n개 뽑기 */
  G2.spread=(pool,n)=>{
    const groups=new Map();
    G2.shuffle([...pool]).forEach(q=>{if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q)});
    const lists=G2.shuffle([...groups.values()]),out=[];
    for(let r=0;out.length<n&&lists.some(l=>l[r]);r++)for(const l of lists)if(l[r]&&out.length<n)out.push(l[r]);
    return G2.shuffle(out);
  };
  G2.topicTag=t=>`<span class="tag ${t.subj}">${G2.SUBJ[t.subj].name} ${t.sem}학기</span>`;
})();
