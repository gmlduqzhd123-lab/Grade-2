/* 문제 모음 검사:  node tools/check.js */
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace('"use strict";','');
const G2=new Function('console','const G2={screens:{},SUBJ:{kor:{name:"국어"},math:{name:"수학"},int:{name:"통합"}},shuffle:a=>a};'+read('data/topics.js')+read('data/questions.js')+read('js/content.js')+';return G2')({warn(){}});
const errors=[...G2.questionErrors],ids=new Set();
for(const q of G2.questions){if(ids.has(q.id))errors.push('같은 문제가 두 번 있어요 → '+q.q);ids.add(q.id)}
const codes=new Set(G2.questions.map(G2.code));if(codes.size!==ids.size)errors.push('QR에 담는 짧은 번호가 겹치는 문제가 있어요. 새로 넣은 문제의 글을 조금 바꿔 주세요');
for(const t of G2.topics)if(!G2.questions.some(q=>q.topic===t.id))errors.push(`문제가 없는 주제 → ${t.sem}학기 ${t.name}`);
for(const sem of ['1','2'])console.log(`${sem}학기`,['kor','math','int'].map(s=>`${G2.SUBJ[s].name} ${G2.inScope(sem,s).length}`).join(' · '));
console.log(`전체 ${G2.questions.length}문제`);
const check=G2.questions.filter(q=>q.check);
if(check.length)console.log(`\n교과서로 학기·주제를 확인할 문제 ${check.length}개`),check.forEach(q=>console.log(` - [${G2.topic(q.topic).sem}학기 ${G2.topic(q.topic).name}] ${q.q}`));
if(errors.length){console.error('\n고칠 곳\n'+errors.map(e=>' - '+e).join('\n'));process.exit(1)}
console.log('\n잘못된 줄이 없어요.');
