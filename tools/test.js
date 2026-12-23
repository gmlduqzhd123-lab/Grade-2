/* 앱을 실제 브라우저(Edge 또는 Chrome)로 열어 동작을 검사해요:  node tools/test.js [검사 이름]
   Node 22 이상이면 따로 설치할 것이 없어요. GitHub Pages처럼 /Grade-2/ 아래에서 열고, 검사마다 저장 공간이 따로예요. */
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'..'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const APPS=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'];

/* mode.v : 'ok' · 'slow'(답을 하지 않음) · 'late'(4초 뒤에 답함), mode.add : speak.js 끝에 덧붙일 글(새 버전 흉내), mode.age : 브라우저가 파일을 보관하는 초(GitHub Pages는 600), mode.grade1 : data/grade1.js 대신 줄 글 */
function serve(mode={v:'ok'}){
  return new Promise(done=>{
    const s=http.createServer(async(q,a)=>{
      if(mode.v==='slow')return;if(mode.v==='late')await wait(4000);
      const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u.replace(/^\/Grade-2\//,'').replace(/^$/,'index.html'));
      if(!u.startsWith('/Grade-2/')||!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404);return a.end()}
      a.writeHead(200,{'content-type':(TYPE[path.extname(f)]||'application/octet-stream')+';charset=utf-8','cache-control':'max-age='+(mode.age??600)});a.end(mode.grade1&&f.endsWith('grade1.js')?mode.grade1:Buffer.concat([fs.readFileSync(f),Buffer.from(mode.add&&f.endsWith('speak.js')?mode.add:'')]));
    });
    s.listen(0,'127.0.0.1',()=>done({url:`http://localhost:${s.address().port}/Grade-2/`,stop:()=>{s.closeAllConnections();return new Promise(r=>s.close(r))}}));
  });
}
async function browser(){
  const exe=APPS.find(fs.existsSync);if(!exe)throw Error('Edge나 Chrome을 찾지 못했어요');
  /* 브라우저 설정 폴더는 하나를 계속 써요. 검사 기록은 시크릿 창에만 있어서 여기 남지 않아요 */
  const dir=path.join(os.tmpdir(),'g2-review-test'),file=path.join(dir,'DevToolsActivePort'),since=Date.now();
  const p=spawn(exe,['--headless=new','--disable-gpu','--no-first-run','--mute-audio','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
  const fresh=()=>fs.existsSync(file)&&fs.statSync(file).mtimeMs>=since-1000&&fs.readFileSync(file,'utf8').includes('\n');
  for(let i=0;i<100&&!fresh();i++)await wait(150);
  if(!fresh()){p.kill();throw Error('브라우저가 열리지 않아요. 이 검사를 이미 돌리고 있는지 확인해 주세요')}
  const [port,where]=fs.readFileSync(file,'utf8').trim().split(/\r?\n/),ws=new WebSocket(`ws://127.0.0.1:${port}${where}`);await new Promise(r=>ws.onopen=r);
  let n=0;const back=new Map(),pages=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const f=back.get(m.id);back.delete(m.id);f(m)}else pages.get(m.sessionId)?.(m)};
  const send=(method,params={},sessionId)=>new Promise(r=>{back.set(++n,r);ws.send(JSON.stringify({id:n,method,params,sessionId}))});
  async function page(ctx,url,size=[1024,768]){
    const {targetId}=(await send('Target.createTarget',{url:'about:blank',browserContextId:ctx})).result,{sessionId}=(await send('Target.attachToTarget',{targetId,flatten:true})).result;
    const cdp=(m,p)=>send(m,p,sessionId),log=[];
    pages.set(sessionId,m=>{
      if(m.method==='Runtime.exceptionThrown')log.push((m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text).split('\n')[0]);
      if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')log.push(m.params.args.map(a=>a.description||a.value).join(' ').split('\n')[0]);
    });
    for(const d of ['Page','Runtime','Network'])await cdp(d+'.enable');
    await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
    await cdp('Page.addScriptToEvaluateOnNewDocument',{source:HELP});
    const P={cdp,log,
      size:(w,h)=>cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1100}),
      run:async code=>{const r=(await cdp('Runtime.evaluate',{expression:`(async()=>{${code}})()`,awaitPromise:true,returnByValue:true})).result;if(r.exceptionDetails)throw Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split('\n').slice(0,2).join(' '));return r.result.value},
      open:async(hash='',base=url)=>{await cdp('Page.navigate',{url:base+'?'+Math.random()+hash});await P.ready()},
      reload:async()=>{await cdp('Runtime.evaluate',{expression:'window.old=1'});await cdp('Page.reload');await P.ready()},
      ready:async(ms=9000)=>{for(const end=Date.now()+ms;Date.now()<end;await wait(60)){const r=await Promise.race([cdp('Runtime.evaluate',{expression:"!window.old&&document.readyState!=='loading'&&!!document.querySelector('#app')?.children.length&&!document.querySelector('.boot')",returnByValue:true}),wait(1000)]);if(r?.result?.result?.value)return true}throw Error('화면이 열리지 않아요')},
      key:async(key,o={})=>{const c={Enter:13,Tab:9,Escape:27,' ':32}[key],text={Enter:'\r',' ':' '}[key];await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:c,text,...o});if(!o.autoRepeat)await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:c})},
      tap:async(sel,times=1)=>{const [x,y]=await P.run(`const e=$(${JSON.stringify(sel)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);for(let i=1;i<=times;i++)for(const type of ['mousePressed','mouseReleased'])await cdp('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:i})}};
    await P.size(...size);return P;
  }
  return {page,context:async()=>(await send('Target.createBrowserContext')).result.browserContextId,close:async()=>{await Promise.race([send('Browser.close'),wait(2000)])}};
}
/* 화면 안에서 쓰는 짧은 도구 */
const HELP=`
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],zz=ms=>new Promise(r=>setTimeout(r,ms));
  const till=async(s,ms=6000)=>{for(const end=Date.now()+ms;Date.now()<end;await zz(15)){const e=typeof s==='function'?s():$(s);if(e)return e}throw Error('기다려도 없음: '+s+' '+location.hash)};
  const go=async(h,s)=>{G2.go(h);await zz(20);return till(s)};
  const now=()=>{const seen=$$('.q-opt span').map(e=>e.textContent);return G2.questions.find(q=>q.q===$('.q-text').textContent&&q.opts.length===seen.length&&q.opts.every(o=>seen.includes(o)))},opt=ok=>$$('.q-opt:not(:disabled)').find(b=>(b.querySelector('span').textContent===now().a)===ok);
  const get=k=>JSON.parse(localStorage.getItem('g2_'+k)),put=(k,v)=>localStorage.setItem('g2_'+k,JSON.stringify(v));
  const solve=async ok=>{(await till('.q-opt:not(:disabled)'));opt(ok).click();(await till('#q-next')).click();await zz(5)};
  const yes=async()=>(await till('#ask [data-a="1"]')).click(),who=()=>{const a=document.activeElement;return a.id||a.className||a.tagName};
  const G=()=>get('bingo_game'),tile=async i=>{await till(()=>$('#announce').hidden&&!$('#modal:not([hidden])')&&$$('.tile').length);$$('.tile')[i].click();await till('.q-opt')},say=async ok=>{opt(ok).click();$('#q-ok').click();await zz(10)};
  const skip=setInterval(()=>{const a=$('#announce');if(a&&!a.hidden)a.click()},30);`;

/* 가짜 1학년: 주제 36개에 문제 4개씩. 2학년과 이름이 같은 주제와 글이 같은 문제도 있어요 */
const FAKE1=(()=>{
  const max={kor:8,math:6,int:4},ko={kor:'국어',math:'수학',int:'통합'},topics={1:{},2:{}};let text='';
  for(const sem of [1,2])for(const s in max)topics[sem][s]=[...Array(max[s]).keys()].map(i=>{
    const name=s==='math'&&i===0?'덧셈과 뺄셈':`가짜 ${ko[s]} 주제 ${i+1}`;
    text+=`\n## ${sem}학기 ${ko[s]} ${name}\n`+[1,2,3,4].map(n=>`1학년 ${sem}학기 ${name} ${n}번은? | 맞음 | 틀림 | 아님 => 가짜 해설이에요.`).join('\n');
    return ['🧪','가짜 힌트',name,'가짜 배움'];
  });
  text+='\n28 + 19는 얼마일까요? | 47 | 37 => 글이 같은 문제예요.';
  return 'G2.GRADE1='+JSON.stringify({topics,questions:text});
})();
/* 1학년이 비어 있을 때 */
const EMPTY1='G2.GRADE1='+JSON.stringify({topics:{1:{kor:[],math:[],int:[]},2:{kor:[],math:[],int:[]}},questions:''});

const TESTS={
  async '학년 고르기'(P,is,{context,browser:b}){
    const none=await serve({v:'ok',grade1:EMPTY1}),E=await b.page(await context(),none.url);await E.open();
    is('1학년 문제가 없으면 2학년으로 열리고 1학년은 고를 수 없다',await E.run("return !$('#modal:not([hidden])')&&$('[data-v=\"1\"]').disabled&&$('[data-v=all]').disabled&&$('[data-v=\"2\"]').classList.contains('on')&&$('#n-topics').textContent==='36'&&$('h1').getAttribute('aria-label')==='1~2학년 복습'&&document.title==='1~2학년 복습'"));
    const s=await serve({v:'ok',grade1:FAKE1}),fresh=async(size)=>b.page(await context(),s.url,size),pick="(await till('#modal [data-grade=\"1\"]')).click();await zz(30);";
    const A=await fresh();await A.open();
    is('처음 온 기기에는 학년부터 물어보고 기억한다',await A.run(pick+"return $('#modal').hidden&&get('grade')==='1'&&$('#grade .on').dataset.v==='1'")&&(await A.reload(),await A.run("return !$('#modal:not([hidden])')&&G2.grade==='1'")));
    is('1학년을 고르면 1학년 문제만 나온다',await A.run("await go('me','#me-today');$('#me-today').click();await till('.q-opt');const all=get('run').ids.every(id=>G2.question(id).grade==='1');await go('me','.unit');return all&&$$('.unit').length===8&&$('.me-foot').textContent.includes('1학년 145문제')"));
    is('글이 같은 문제도 학년마다 기록이 따로다',await A.run("const same=G2.questions.filter(q=>q.q==='28 + 19는 얼마일까요?');return same.length===2&&same[0].id!==same[1].id&&new Set(G2.questions.map(q=>q.id)).size===G2.questions.length"));
    is('1학년 그림이 없으면 안내가 나온다',await A.run("const keep=G2.cards;G2.cards=keep.filter(c=>c.grade!=='1');await go('cards','.oops');const ok=!$('#b-ans');G2.cards=keep;return ok"));
    is('배움 지도도 학년마다 따로 센다',await A.run("await go('map','#m-open');$('[data-v=mind]').click();$('#m-open').click();const one=$('#map-count').textContent==='36 / 36'&&$('.mn.root').textContent.startsWith('1학년')&&$$('.chip').length===36;$('[data-v=card]').click();await go('','#grade');$('#grade [data-v=\"2\"]').click();await go('map','#m-open');return one&&$('#map-count').textContent==='0 / 36'"));
    is('1·2학년을 고르면 한 학년씩 골라 본다',await A.run("await go('','#grade');$('#grade [data-v=all]').click();const n=$('#n-topics').textContent;await go('me','#me-filter');$('[data-k=view][data-v=\"2\"]').click();const two=$('.unit b').textContent==='말차례';$('[data-k=view][data-v=\"1\"]').click();return n==='72'&&two&&$('.unit b').textContent.startsWith('가짜')"));
    is('문제에 학년이 함께 나온다',await A.run("await go('topic/g1-1-math-0','.q-opt');const a=$('.tag').textContent;await go('','#grade');G2.drop('run');await go('topic/1-math-2','.q-opt');return a==='1학년 1학기 수학'&&$('.tag').textContent==='2학년 1학기 수학'"));
    is('빙고는 고른 학년으로 시작하고, 학년을 바꿔도 하던 게임은 그대로다',await A.run("await go('bingo','#b-grade');$('#b-grade [data-v=\"1\"]').click();$('#b-start').click();await till('.tile');const one=()=>G().tiles.every(t=>G2.question(t.q).grade==='1');const a=one();await go('','#grade');$('#grade [data-v=\"2\"]').click();await go('bingo','#b-resume');$('#b-resume').click();await tile(0);await say(false);for(let i=0;i<3&&$('#q-pass');i++)$('#q-pass').click();(await till('#q-next')).click();await till(()=>!G().phase);return a&&one()&&G().opt.grade==='1'"));
    const T=await fresh([390,844]);await T.open('#/me/1');
    is('학생 접속 QR로 오면 그 학년으로 바로 열린다',await T.run("await till('#me-today');return G2.grade==='1'&&location.hash==='#/me'&&!$('#modal:not([hidden])')"));
    is('첫 화면 QR에 학년이 담긴다',await T.run("await go('','#show-qr');$('#show-qr').click();return $('#modal .url').textContent.endsWith('#/me/1')"));
    const Q=await fresh();await Q.open('#/topic/g1-2-int-3');
    is('주제 QR로 처음 오면 묻지 않고 그 학년이 된다',await Q.run("await till('.q-opt');return G2.grade==='1'&&!$('#modal:not([hidden])')"));
    /* 1학년이 생기기 전부터 쓰던 기기: 지금 올라가 있는 버전이 남긴 기록 모양 */
    const O=await fresh();await O.open('#/quiz');
    await O.run("localStorage.clear();const id=G2.questions.filter(q=>q.grade==='2').slice(0,3).map(q=>q.id);put('me',{[id[0]]:{ok:1,no:0,last:1},[id[1]]:{ok:0,no:2,last:0}});put('days',['2026-12-01']);put('map',['1-kor-0','2-int-3']);put('run',{title:'오늘의 10문제',kind:'today',i:1,ids:id,missed:[]})");
    await O.open('#/me');
    is('쓰던 기기는 묻지 않고 2학년 기록을 이어 간다',await O.run("return G2.grade==='2'&&!$('#modal:not([hidden])')&&!!$('#me-go')&&!$('#me-wrong').disabled&&$('.me-foot b').textContent==='1문제'&&$('.stamps b').textContent==='1개'&&(await go('map','#m-open'),$('#map-count').textContent==='2 / 36')"));
    /* 두 학년이 다 있을 때의 화면 */
    const over=[];
    for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768],[1366,768]]){
      await A.size(w,h);
      for(const [r,sel] of [['','.ways'],['cards','.dots'],['map','#m-open'],['me','#me-today'],['bingo','#b-start']]){await A.run("G2.setGrade('all');await go('"+r+"','"+sel+"')");if(await A.run("return document.documentElement.scrollWidth-document.documentElement.clientWidth")>0)over.push(w+' '+(r||'첫 화면'))}
    }
    is('두 학년이 있어도 옆으로 넘치지 않는다 '+over,!over.length);
    for(const x of [E,A,T,Q,O])if(x.log.length)is('콘솔 오류: '+[...new Set(x.log)].join(' / '),false);
    await s.stop();
  },
  async '혼자 풀기와 이어 풀기'(P,is){
    await P.open('#/me');
    is('처음 온 학생에게 3단계 안내',await P.run("return $$('.first li').length===3&&!$('#me-next')"));
    await P.run("$('#me-today').click();for(const ok of [true,false,true])await solve(ok)");
    await P.reload();
    is('새로고침 뒤 4번째부터 이어 풀기',await P.run("location.hash='#/me';(await till('#me-go')).click();await till('.steps');return $$('.steps i').map(x=>x.className).join()==='ok,no,ok,now,,,,,,'"));
    is('답하면 바로 기록',await P.run("const n=Object.keys(get('me')).length;opt(true).click();return Object.keys(get('me')).length===n+1&&get('run').i===4"));
    await P.run("$('#q-next').click();while(!$('.result'))await solve(true)");
    is('10문제 중 9문제, 도장 하나',await P.run("return $('.result h2').textContent.includes('10문제 중 9문제')&&get('days').length===1&&get('run')===null"));
    is('틀린 문제만 다시 풀기',await P.run("$('#r-wrong').click();await till('.steps');const one=$$('.steps i').length===1;await solve(true);await go('me','#me-wrong');return one&&$('#me-wrong').disabled"));
    is('점수 계산: 맞은 횟수와 틀린 횟수',await P.run("const r=Object.values(get('me'));return r.length===10&&r.reduce((s,x)=>s+x.ok,0)===10&&r.reduce((s,x)=>s+x.no,0)===1&&r.every(x=>x.last===1)"));
  },
  async '1학년 화면'(P,is){
    /* 목소리 대신 읽은 글을 heard에 적어 두고, show('문제 앞부분')로 그 문제를 열어요 */
    const TOOLS=`window.heard=[];Object.defineProperty(window,'SpeechSynthesisUtterance',{value:function(t){this.text=t},configurable:true});speechSynthesis.speak=u=>{heard.push(u.text);window.last=u};speechSynthesis.cancel=()=>{};G2.canSay=()=>true;
      window.show=async s=>{const q=G2.questions.find(q=>q.grade==='1'&&q.q.startsWith(s));G2.drop('run');await go('','.ways');await go('again/'+G2.code(q),'.q-opt');await till(()=>$('.q-text').textContent===q.q);return q};`;
    const again=async()=>{await P.reload();await P.run(TOOLS)};
    await P.open('#/me/1');await P.run(TOOLS);
    is('1학년은 오늘의 5문제',await P.run("await till('#me-today');const a=$('#me-today').textContent.includes('오늘의 5문제');$('#me-today').click();await till('.steps');return a&&$$('.steps i').length===5&&document.title.includes('오늘의 5문제')"));
    is('5문제를 마치면 도장을 받는다',await P.run("while(!$('.result'))await solve(true);return $('.result h2').textContent.includes('5문제 중 5문제')&&get('days').length===1"));
    await P.run("const me=get('me');G2.questions.filter(q=>q.grade==='1').slice(0,30).forEach(q=>me[q.id]={ok:0,no:1,last:0});put('me',me)");await again();
    is('틀린 문제가 많아도 오늘의 문제에는 2개까지만',await P.run("await go('me','#me-today');$('#me-today').click();await till('.steps');const ids=get('run').ids,me=get('me');return ids.length===5&&new Set(ids).size===5&&ids.filter(id=>me[id]&&!me[id].last).length===2"));
    is('2학년과 1·2학년은 그대로 10문제',await P.run("const n=[];for(const g of ['2','all']){G2.drop('run');G2.setGrade(g);await go('','.ways');n.push($('#n-daily').textContent);await go('me','#me-today');$('#me-today').click();await till('.steps');n.push($$('.steps i').length)}G2.drop('run');G2.setGrade('1');await go('','.ways');return n.join()==='10,10,10,10'&&$('#n-daily').textContent==='5'"));
    await P.run("put('run',{title:'오늘의 10문제',kind:'today',i:3,ids:G2.questions.filter(q=>q.grade==='1').slice(40,50).map(q=>q.id),missed:[]})");await again();
    is('10문제로 풀던 1학년 기록도 이어서 푼다',await P.run("await go('me','#me-go');$('#me-go').click();await till('.steps');return $$('.steps i').length===10&&document.title.includes('오늘의 10문제')"));
    is('듣기를 누르면 문제와 보기를 차례로 읽고 읽는 곳을 표시한다',await P.run("await show('축구공과');$('#q-say').click();const a=$('.q-text').classList.contains('saying');last.onend();const b=$$('.q-opt')[0].classList.contains('saying')&&!$('.q-text').classList.contains('saying');last.onend();last.onend();last.onend();return a&&b&&heard.length===4&&heard[1].startsWith('1번. ')&&!$('.saying')&&$('#q-say').textContent.includes('듣기')"));
    is('보기 듣기는 그 보기만 읽고 답으로 치지 않는다',await P.run("heard.length=0;$('[data-ear=\"1\"]').click();return heard.join()===$$('.q-opt span')[1].textContent&&!$('#q-next')&&$$('.q-opt')[1].classList.contains('saying')"));
    is('답을 고르면 읽기가 멈추고 풀이도 들을 수 있다',await P.run("opt(true).click();await till('#q-next');const quiet=!$('.saying');heard.length=0;$('#q-why').click();return quiet&&heard.length===1&&heard[0].includes('공 모양')"));
    is('소리와 맞춤법 문제에는 보기 듣기가 없다',await P.run("await show('‘꽃’을 소리');heard.length=0;$('#q-say').click();return !$('[data-ear]')&&heard.length===1&&!heard[0].includes('꼳')&&!heard[0].includes('꽃')"));
    is('그림에서 고르는 문제는 보기가 그림이고 이름은 글로도 있다',await P.run("await show('2시 30분을');const n=$$('.pics svg').length,names=$$('.q-opt').every(b=>b.textContent.includes('짧은바늘'));opt(false).click();await till('#q-next');const k=$$('.q-opt').findIndex(b=>b.classList.contains('right'));return n===3&&names&&!$('[data-ear]')&&$('.note b').textContent.includes((k+1)+'번')"));
    is('전자칠판과 2학년 문제는 전처럼 읽어 주기 단추 하나',await P.run("const plain=()=>!$('.easy')&&!$('.ear')&&!!$('#q-say');G2.drop('run');await go('','.ways');G2.solveTopic('g1-1-math-1');await till('.q-opt');const one=plain();G2.drop('run');await go('','.ways');await go('again/'+G2.code(G2.questions.find(q=>q.grade==='2')),'.q-opt');return one&&plain()"));
    is('목소리가 없는 기기에는 듣기 단추가 없다',await P.run("G2.canSay=()=>false;await show('축구공과');return !$('.ear')&&!$('#q-say')&&$$('.q-opt').length===3"));
    await P.run("G2.drop('run');await go('bingo','#b-start');$('#b-start').click();await till('.tile');const g=G();g.tiles[3].q=G2.questions.find(q=>q.q.startsWith('24를')).id;await go('','.ways');put('bingo_game',g)");await again();
    is('빙고에서도 그림에서 고른다',await P.run("await go('bingo','#b-resume');$('#b-resume').click();await tile(3);const n=$$('.quiz .pics svg').length;await say(true);await till('#q-next');return n===3&&$('.note').classList.contains('ok')"));
    is('잘못 쓴 그림을 찾아낸다',await P.run("return ['시계 13:00','시계 3:15','묶음 3','🍓*0','색 검','연필 0 3','사과','저울 🍉'].every(s=>!G2.picSpec(s))&&['🦋','🍓*6 🍊*4','시계 2:30','묶음 3 6','모으기 2 3','색 빨파파','저울 🍉 🍓','연필 7 4','태극기'].every(s=>G2.picSpec(s)&&G2.picture(s))"));
    is('시계 그림의 바늘 설명이 맞다',await P.run("return G2.picSpec('시계 12:30').name==='짧은바늘 12와 1 사이, 긴바늘 6'&&G2.picSpec('시계 9:00').name==='짧은바늘 9, 긴바늘 12'"));
    const over=[];
    for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768]]){
      await P.size(w,h);
      over.push(...await P.run("G2.canSay=()=>true;const bad=[],vw=innerWidth;for(const s of ['24를','곰, 토끼','딸기가 6개','비 오는 날의','빨강, 파랑','양팔저울','2시 30분','나비가 7마리']){await show(s);if(document.documentElement.scrollWidth>document.documentElement.clientWidth)bad.push(vw+' '+s);for(const e of $$('g2-pic,.ear')){const r=e.getBoundingClientRect(),p=(e.closest('.q-opt')||e.parentNode).getBoundingClientRect();if(r.right>p.right+1||r.left<p.left-1||r.bottom>p.bottom+1)bad.push(vw+' 그림 '+s)}}return bad"));
    }
    is('그림과 듣기 단추가 칸을 넘지 않는다 '+[...new Set(over)],!over.length);
  },
  async '글자 만들기'(P,is){
    const TOOLS="window.press=async(d,v)=>{const e=$$('[data-do=\"'+d+'\"]').find(x=>v===undefined||x.dataset.v===String(v));if(!e||e.disabled)throw Error('누를 수 없음 '+d+' '+v);e.click();await zz(5)};window.show=async h=>{await go('','.ways');await go(h,'#play>*')};window.goal=()=>{const c=$$('.p-ask .cells i').map(x=>x.textContent),pic=$('.p-emo').textContent;return [...G2.letterWords.open,...G2.letterWords.final].filter(x=>x[0]===pic&&x[1].length===c.length&&c[x[2]-1]==='?').map(x=>G2.splitLetter(x[1][x[2]-1]))[0]};window.build=async()=>{const s=goal();await press('put',s.c);await press('put',s.v);if(s.b)await press('put',s.b)};";
    await P.run("G2.drop('grade')");await P.open('#/letters/open');await P.run(TOOLS);
    is('낱말마다 기본 자음자, 모음자, 받침으로 만들 수 있다',await P.run("const bad=[];for(const [k,l] of Object.entries(G2.letterWords))for(const [e,w,i] of l){const s=w[i-1]&&G2.splitLetter(w[i-1]);if(!s||!'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.includes(s.c)||!'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'.includes(s.v)||(k==='final')!==!!s.b||s.b&&!'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.includes(s.b))bad.push(w+i)}return bad.length===0"));
    is('글자를 자음자, 모음자, 받침으로 나눈다',await P.run("const f=x=>Object.values(G2.splitLetter(x)).join('');return f('가')==='ㄱㅏ'&&f('힣')==='ㅎㅣㅎ'&&f('곰')==='ㄱㅗㅁ'&&f('왕')==='ㅇㅘㅇ'"));
    is('QR로 처음 온 기기는 1학년으로 열린다',await P.run("await till('.frame');return G2.grade==='1'&&!$('#modal:not([hidden])')&&$$('.slot').length===2"));
    is('알맞게 고르면 글자가 되고 한 칸만 나아간다',await P.run("await build();return $('.sum b').textContent===$('.cells .hit').textContent&&$$('.steps .ok').length===1&&!$('.jamo')"));
    is('5개를 만들면 끝나고 기록은 남지 않는다',await P.run("for(let i=0;i<5;i++){if(i)await build();await zz(360);await press('next')}return $('.result h2').textContent.includes('5개')&&!get('me')&&!get('days')&&!get('run')"));
    is('또 하기로 새로 시작한다',await P.run("await press('again');return $$('.steps .ok').length===0&&!!$('.frame')"));
    is('틀리면 고칠 자리만 알려 주고, 그 자리만 바꾸면 맞는다',await P.run("await show('letters/final');const s=goal(),other=$$('.vows .jamo').map(x=>x.dataset.v).find(x=>x!==s.v);await press('put',s.c);await press('put',other);await press('put',s.b);const fix=$$('.slot.fix').length===1&&$('.slot.v').classList.contains('fix')&&$('.redo').textContent==='모음자';await press('put',s.v);return fix&&!!$('.sum')"));
    is('받침만 틀리면 자음자를 눌렀을 때 받침이 바뀐다',await P.run("await show('letters/final');const s=goal(),other=$$('.cons .jamo').map(x=>x.dataset.v).find(x=>x!==s.b);await press('put',s.c);await press('put',s.v);await press('put',other);const fix=$$('.slot.fix').length===1&&$('.slot.b').classList.contains('fix');await press('put',s.b);return fix&&!!$('.sum')"));
    is('힌트를 누르면 흐린 글자가 보인다',await P.run("await show('letters/final');const s=goal();await press('hint');return $$('.slot em').map(x=>x.textContent).join('')===s.c+s.v+s.b"));
    is('글자 틀은 모음자에 따라 옆이나 위아래로 나뉜다',await P.run("await show('letters/free');await press('put','ㄴ');await press('put','ㅏ');const a=$('.frame').classList.contains('wide')&&$('.grow').textContent==='나';await press('take','v');await press('put','ㅗ');return a&&$('.frame').classList.contains('tall')&&$('.grow').textContent==='노'"));
    is('마음껏 만든 글자를 모아 낱말을 만든다',await P.run("await press('put','ㅇ');await press('add');await press('put','ㄲ');await press('put','ㅣ');await press('add');const w=$('.word .cells').textContent;await press('cut');return w==='농끼'&&$('.word .cells').textContent==='농'"));
    is('받침으로 쓰지 않는 자음자는 알려 준다',await P.run("await press('put','ㄱ');await press('put','ㅏ');await press('put','ㄸ');return $('.grow').textContent==='가'&&$('#toasts').textContent.includes('받침으로 쓰지 않아요')"));
    const over=[];
    for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768],[1366,768]]){await P.size(w,h);
      over.push(...await P.run("const bad=[];for(const h of ['letters/open','letters/final','letters/free','numbers/join-10','numbers/split-9','numbers/ways-10']){await show(h);if(h==='letters/free')for(const x of 'ㄲㅗㅇ')await press('put',x);if(document.documentElement.scrollWidth>document.documentElement.clientWidth)bad.push(innerWidth+' '+h);for(const e of $$('#play button')){const r=e.getBoundingClientRect();if(r.width<43.5||r.height<43.5||r.left<0)bad.push(innerWidth+' '+h+' '+e.className)}}return bad"))}
    is('새 활동 화면이 넘치지 않고 단추가 충분히 크다 '+[...new Set(over)].slice(0,5),!over.length);
  },
  async '수 가르기와 모으기'(P,is){
    const TOOLS="window.press=async(d,v)=>{const e=$$('[data-do=\"'+d+'\"]').find(x=>v===undefined||x.dataset.v===String(v));if(!e||e.disabled)throw Error('누를 수 없음 '+d+' '+v);e.click();await zz(5)};window.show=async h=>{await go('','.ways');await go(h,'#play>*')};window.num=c=>+$('.plate.'+c+' .num').textContent;window.cnt=c=>$$('.plate.'+c+' .thing').length;";
    await P.open('#/numbers/join-9');await P.run(TOOLS);
    is('모으기: 그림 수가 숫자와 같고, 누르면 하나씩 모인다',await P.run("const a=num('one'),b=num('two'),ok=cnt('one')===a&&cnt('two')===b&&cnt('top')===0;await press('move',0);await press('move',a);return ok&&cnt('one')===a-1&&cnt('two')===b-1&&$$('.plate.top .thing i').map(x=>x.textContent).join()==='1,2'"));
    is('모은 그림을 다시 누르면 돌아간다',await P.run("await press('move',0);return cnt('one')===num('one')&&cnt('top')===1"));
    is('틀린 답은 지워지고 바른 답을 고르면 모두 모인다',await P.run("const s=num('one')+num('two'),w=$$('[data-do=answer]').map(x=>+x.dataset.v);await press('answer',w.find(x=>x!==s));const off=$$('[data-do=answer]:disabled').length===1&&!$('.good');await press('answer',s);return w.length===3&&new Set(w).size===3&&off&&cnt('top')===s&&+$('.hit').textContent===s"));
    is('가르기: 왼쪽 수만큼 먼저 가고 나머지는 오른쪽으로 간다',await P.run("await show('numbers/split-9');const w=num('top'),a=num('one');for(let i=0;i<w;i++)await press('move',i);return cnt('one')===a&&cnt('two')===w-a&&cnt('top')===0&&$('.plate.two .num').textContent==='?'"));
    is('가르기 5문제를 풀면 끝나고 기록은 남지 않는다',await P.run("await show('numbers/split-5');for(let i=0;i<5;i++){await press('answer',num('top')-num('one'));if($$('.steps .ok').length!==i+1)return false;await zz(360);await press('next')}return $('.result h2').textContent.includes('5개')&&!get('me')&&!get('days')"));
    is('수의 크기를 고르면 그 안에서만 나온다',await P.run("const seen=[];for(const [r,lo,hi] of [[5,3,5],[9,5,9],[10,10,10]])for(let k=0;k<12;k++){await show('numbers/split-'+r);const n=num('top');if(n<lo||n>hi||num('one')<1||num('one')>=n)seen.push(r+':'+n);const w=$$('[data-do=answer]').map(x=>+x.dataset.v);if(new Set(w).size!==3||w.some(x=>x<1||x>10)||!w.includes(n-num('one')))seen.push('보기 '+w)}return !seen.length"));
    is('여러 가지로 가르기: 모든 방법을 하나씩 적는다',await P.run("await show('numbers/ways-5');if(!$('[data-do=keep]').disabled)return false;for(let i=0;i<4;i++){await press('move',i);await press('keep');if(!$('[data-do=keep]').disabled)return false}return $$('.found li').map(x=>x.textContent).join()==='1과 4,2와 3,3과 2,4와 1'&&$('.found h2').textContent.includes('모두 찾았어요')"));
    is('수에 맞는 조사를 쓴다',await P.run("await press('whole',9);const a=$('.p-ask h2').textContent.startsWith('9를');await press('whole',10);for(let i=0;i<3;i++)await press('move',i);return a&&$('.p-ask h2').textContent.startsWith('10을')&&$('.tell').textContent.startsWith('10은 7과 3으로')"));
    is('첫 화면과 혼자 복습하기에서 2학년일 때는 나오지 않는다',await P.run("await go('','#plays');const seen=()=>!$('#plays').hidden;$('#grade [data-v=\"2\"]').click();const two=seen();await go('me','#me-today');const me2=!!$('.plays');await go('','#plays');$('#grade [data-v=all]').click();const all=seen();$('#grade [data-v=\"1\"]').click();await go('me','#me-today');return !two&&!me2&&all&&$$('.plays .act-row').length===2"));
    is('태블릿으로 보내는 QR에 고른 활동이 담긴다',await P.run("await show('numbers/join-10');$('#p-send').click();const x=$('#modal .box').textContent.includes('수 가르기와 모으기')&&!!$('#modal svg');$('#m-close').click();return x"));
  },
  async '힌트와 여러 번 누르기'(P,is){
    await P.open();
    is('힌트는 틀린 보기만 지우고 둘을 남긴다',await P.run("const q=G2.questions.find(q=>q.opts.length===4);await go('again/'+G2.code(q),'#q-hint');$('#q-hint').click();$('#q-hint').click();$('#q-hint').click();return $$('.q-opt.out').length===2&&!$$('.q-opt.out').some(b=>b.textContent.includes(q.a))&&$('#q-hint').disabled&&!get('me')"));
    is('보기가 둘인 문제에는 힌트가 없다',await P.run("const q=G2.questions.find(q=>q.opts.length===2);if(!q)return true;await go('','.ways');await go('again/'+G2.code(q),'.q-opt');return !$('#q-hint')"));
    await P.run("await go('me','#me-today');$('#me-today').click();await till('.q-opt')");
    await wait(400);await P.tap('.q-opt',3);
    is('보기를 세 번 눌러도 한 번만 기록',await P.run("const r=Object.values(get('me'));return r.length===1&&r[0].ok+r[0].no===1"));
    await P.tap('#q-next',3);await wait(150);
    is('다음을 세 번 눌러도 한 문제만',await P.run("return get('run').i===1&&Object.keys(get('me')).length===1&&$$('.steps i').findIndex(x=>x.className==='now')===1"));
  },
  async '함께 쓰는 태블릿'(P,is,{more}){
    await P.open('#/me');const other=await more();await other.open('#/me');
    await P.run("$('#me-today').click();for(let i=0;i<4;i++)await solve(false);await go('me','#me-next')");
    await other.run("await go('','.ways');await go('me','#me-go');$('#me-go').click();await till('.q-opt')");
    is('그대로 두면 기록이 남는다',await P.run("$('#me-next').click();(await till('#ask [data-a=\"0\"]')).click();await zz(30);return Object.keys(get('me')).length===4"));
    await P.run("$('#me-next').click();await yes();await till('.first')");
    is('넘기면 기록과 풀던 문제가 사라진다',await P.run("return !get('me')&&!get('run')&&!get('days')&&!$('.resume')&&$('#me-wrong').disabled"));
    is('뒤로 가도 앞 친구 문제가 나오지 않는다',await P.run("history.back();await zz(250);return !$('.q-text')&&!$('.resume')&&!get('run')"));
    await P.reload();
    is('새로고침해도 처음 상태',await P.run("await go('me','.first');return !$('.resume')&&!$('#me-next')"));
    is('열려 있던 다른 창도 멈춘다',await other.run("await till('.first');return !get('run')&&!get('me')"));
    await P.run("$('#me-today').click();for(let i=0;i<3;i++)await solve(false);await go('me','#me-next')");await other.open('#/me');
    await P.run("$('#me-next').click();await yes();await till('.first')");
    is('다른 창의 첫 화면에도 앞 친구 기록이 남지 않는다',await other.run("await till('.first');return !$('.resume')&&$('#me-wrong').disabled&&!get('run')"));
    await other.run("$('#me-today').click();await till('.q-opt')");await P.run("await go('','.ways');await go('me','#me-next');$('#me-next').click();await yes();await till('.first')");
    is('한 문제도 풀지 않은 다른 창도 멈춘다',await other.run("await till('.first');return !get('run')"));
  },
  async '기록 저장과 불러오기'(P,is){
    await P.open('#/me');
    await P.run("window.pick=async(text,ok)=>{await go('me','#me-manage');$('#me-manage').click();const f=await till('#f-pick'),d=new DataTransfer();d.items.add(new File([text],'a.json'));f.files=d.files;f.dispatchEvent(new Event('change'));await zz(60);if(ok){await yes();await zz(60)}G2.closeModal()};$('#me-today').click();for(let i=0;i<10;i++)await solve(i>1);URL.createObjectURL=b=>{window.blob=b;return '#'}");
    await P.run("await go('me','#me-manage');$('#me-manage').click();(await till('#f-save')).click();window.file=await blob.text();window.before=localStorage.getItem('g2_me');G2.closeModal()");
    is('파일에 기록과 도장만 담긴다',await P.run("const d=JSON.parse(file);return Object.keys(d).join()==='app,v,me,days'&&Object.keys(d.me).length===10&&d.days.length===1"));
    is('같은 파일을 두 번 불러와도 늘지 않는다',await P.run("await pick(file,1);await pick(file,1);return JSON.stringify(get('me'))===before&&get('days').length===1"));
    is('잘못된 파일이면 기록을 지킨다',await P.run("for(const t of ['','{','[]','{\"app\":\"x\"}','{\"app\":\"grade2-review\",\"v\":2,\"me\":{},\"days\":[]}','{\"app\":\"grade2-review\",\"v\":1,\"me\":5,\"days\":[]}'])await pick(t);return localStorage.getItem('g2_me')===before&&!$('#ask:not([hidden])')"));
    is('이상한 값은 걸러 낸다',await P.run("await pick('{\"app\":\"grade2-review\",\"v\":1,\"me\":{\"__proto__\":{\"last\":1},\"<b>\":{\"last\":1},\"zz9\":{\"last\":1,\"ok\":-5,\"no\":\"x\"}},\"days\":[\"<img>\",\"2026-01-02\"]}',1);const m=get('me');return Object.keys(m).length===11&&m.zz9.ok===0&&m.zz9.no===0&&get('days').length===2"));
    is('빈 기기에 불러오면 그대로 돌아온다',await P.run("localStorage.clear();await pick(file,1);return JSON.stringify(get('me'))===before&&get('days').length===1"));
  },
  async '저장할 수 없거나 손상됐을 때'(P,is){
    await P.open();
    const bad=[['me','[1]'],['me','{"a":5}'],['run','{"ids":5}'],['run','{"title":1}'],['run','{"title":"a","ids":["x"],"missed":[],"i":0}'],['days','{}'],['map','{}'],['bingo_game','{"v":2}'],['bingo_game','{"v":2,"teams":[{},{}]}'],['bingo_setup','{"teams":[1,2,3,4]}'],['bingo_setup','{"opt":{"count":99}}'],['me','{'] ];
    for(const [k,v] of bad){
      await P.run(`localStorage.clear();localStorage.setItem('g2_${k}',${JSON.stringify(v)})`);await P.open(k.startsWith('bingo')?'#/bingo':k==='map'?'#/map':'#/me');
      if(await P.run("return !!$('.oops')||!$('h1')")||P.log.length){is(`손상된 ${k} ${v}`,false);P.log.length=0}
    }
    is(`손상된 저장값 ${bad.length}가지에서 모두 열린다`,true);
    is('저장 공간이 없어도 풀 수 있고 한 번 알려 준다',await P.run("localStorage.clear();Storage.prototype.setItem=()=>{throw new DOMException('x','QuotaExceededError')};await go('me','#me-today');$('#me-today').click();let n=0;while(!$('.result')){await solve(true);n=Math.max(n,$$('.toast').length)}await go('me','#me-topics');return n===1&&$('.me-foot b').textContent==='10문제'"));
    is('화면에 오류가 나면 안내가 나온다',await P.run("console.error=()=>{};const old=G2.screens.map.render;G2.screens.map.render=()=>{throw Error('x')};await go('map','.oops');G2.screens.map.render=old;$('.oops [data-go]').click();await till('.ways');return true"));
  },
  async '주소와 QR'(P,is){
    for(const [h,s] of [['','.ways'],['#/cards','#b-ans'],['#/map','#m-open'],['#/me','#me-today'],['#/bingo','#b-start'],['#/quiz','#me-today'],['#/game','#b-start'],['#/result','#b-start'],['#/again/','#me-today'],['#/again/zzzz','#me-today'],['#/topic/9-x-9','#me-today'],['#/constructor','.ways'],['#/__proto__','.ways'],['#/%E0%A4%A','.ways']]){
      await P.open(h);await P.run(`await till('${s}');if($('.oops'))throw Error('${h}')`);await P.reload();await P.run(`await till('${s}')`);
    }
    is('모든 주소가 직접 열기와 새로고침에서 열린다',true);
    is('주제 QR로 그 주제만 푼다',await P.run("for(const t of G2.topics){G2.drop('run');G2.go('topic/'+t.id);await till(()=>$('.q-opt')&&$('h1').textContent===t.name&&G2.question(get('run').ids[0]).topic===t.id);await zz(40);if($('h1').textContent!==t.name||$$('.steps i').length!==G2.questions.filter(q=>q.topic===t.id).length)return false}return true"));
    is('풀던 문제가 있으면 QR 문제를 풀지 물어본다',await P.run("await go('me','#me-today');$('#me-today').click();await solve(true);const id=get('run').ids.join();await go('','.ways');G2.go('topic/1-kor-0');(await till('#ask [data-a=\"0\"]')).click();await till('.q-opt');const kept=get('run').ids.join()===id&&get('run').i===1;await go('','.ways');G2.go('topic/1-kor-0');await yes();await till('.q-opt');return kept&&get('run').title==='말차례'"));
    is('인터넷 없이 여는 파일 목록이 실제 파일과 같다',await P.run("const t=await (await fetch('sw.js')).text(),list=t.match(/FILES=\\[(.*?)\\]/)[1].match(/'[^']+'/g).map(x=>x.slice(1,-1)),need=$$('script[src],link[href]').map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(u=>!u.startsWith('http'));return need.every(u=>list.includes(u))&&new Set(list).size===list.length&&(await Promise.all(list.map(u=>fetch(u,{cache:'no-store'})))).every(r=>r.ok)"));
    await P.run("await go('','.ways');$('[data-qr]').click();await till('.yq-qr')");await P.key('Escape');await P.run("$('[data-ys-install]').click();await till('.ysi-card')");await P.key('Escape');
    is('첫 화면의 앱 설치, QR, 사용 방법 창',await P.run("const shut=!$('.yq-back')&&!$('.ysi-back'),img=new Image();img.src='qr.svg';await img.decode();$('#guide').click();const how=!!$('#modal .how');$('#m-close').click();return shut&&how&&!!$('.ys-foot a')&&$('.ys-foot').textContent.includes('김성환 선생님과 함께 제작했습니다')"));
    is('지도에서 태블릿으로 보내기',await P.run("await go('map','#m-open');$('#m-open').click();const name=G2.topic($('[data-solve]').dataset.solve).name;$('[data-solve]').click();await till('#q-send');$('#q-send').click();return !!$('#modal .qr')&&$('#modal').textContent.includes(name)"));
    is('안쪽 파일과 단추의 연결이 모두 맞다',await P.run("const files=[...new Set($$('script[src],link[href]').map(e=>e.src||e.href).filter(u=>u.startsWith(location.origin)))];for(const u of [...files,location.origin+'/Grade-2/sw.js',...(await (await fetch('manifest.webmanifest')).json()).icons.map(i=>new URL(i.src,location.href).href),location.origin+'/Grade-2/og-image.jpg',location.origin+'/Grade-2/qr.svg'])if(!(await fetch(u)).ok)throw Error(u);G2.closeModal();for(const h of ['','cards','map','me','bingo']){G2.go(h);await zz(60);for(const b of $$('[data-go]'))if(!(b.dataset.go in G2.screens))throw Error(b.dataset.go)}return files.every(u=>u.includes('/Grade-2/'))"));
  },
  async '키보드로 쓰기'(P,is){
    await P.open('#/me');await wait(200);
    await P.run("$('#me-today').focus()");await P.key('Enter');await P.run("await till('.q-opt')");
    is('새 문제에서 문제 글로 간다',await P.run("return who()==='q-text'&&document.title.includes('오늘의 10문제')"));
    await wait(400);await P.run("opt(true).focus()");await P.key('Enter');for(let i=0;i<4;i++)await P.key('Enter',{autoRepeat:true});
    is('답하면 다음 단추로 가고, 꾹 눌러도 넘어가지 않는다',await P.run("return who()==='q-next'&&get('run').i===1"));
    await P.run("await go('','.ways');$('#guide').focus()");await P.key('Enter');for(let i=0;i<3;i++)await P.key('Tab');
    is('창이 열리면 그 안에서만 움직인다',await P.run("return !$('#app').contains(document.activeElement)&&$('#app').inert"));
    await P.key('Escape');
    is('Esc로 닫으면 누르던 단추로 돌아온다',await P.run("return $('#modal').hidden&&who()==='guide'&&!$('#app').inert"));
    await P.run("await go('map','#m-open');$('[data-k=subj][data-v=math]').focus()");await P.key('Enter');
    await P.run("$('[data-k=subj][data-v=kor]').click();$('.topic[data-id]').focus()");await P.key('Enter');
    is('카드를 열면 문제 풀기 단추로 간다',await P.run("return !!document.activeElement.dataset.solve"));
    await P.run("await go('cards','#b-ans')");await P.tap('.dot[data-i="4"]');await P.key(' ');
    is('그림 번호를 누른 뒤 스페이스로 정답을 연다',await P.run("return $('#picnum').textContent.startsWith('5 ')&&!!$('.answer')"));
    await P.run("await go('map','#m-open');$('[data-k=subj][data-v=math]').click();$('[data-k=subj][data-v=math]').focus()");
    is('과목을 바꿔도 고르던 자리를 지킨다',await P.run("return document.activeElement.dataset.v==='math'"));
    await P.run("await go('bingo','#b-start');$('[data-count=\"2\"]').focus()");await P.key('Enter');
    is('빙고 설정도 자리를 지킨다',await P.run("return document.activeElement.dataset.count==='2'&&$$('[data-name]').length===2"));
  },
  async '화면 크기와 회전'(P,is){
    await P.open();
    const wide="return document.documentElement.scrollWidth-document.documentElement.clientWidth";
    for(const [w,h] of [[320,640],[390,844],[844,390],[768,1024],[1024,768],[1440,900]]){
      await P.size(w,h);const over=[];
      for(const [s,sel] of [['','.ways'],['cards','#b-ans'],['map','#m-open'],['me','#me-today'],['bingo','#b-start']]){await P.run(`await go('${s}','${sel}')`);if(await P.run(wide)>0)over.push(s||'첫 화면')}
      await P.run("await go('map','#m-open');$('[data-v=mind]').click()");if(await P.run(wide)>0)over.push('한눈에 보기');await P.run("$('[data-v=card]').click()");
      is(`${w}×${h}에서 옆으로 넘치지 않는다 ${over}`,!over.length);
    }
    await P.size(768,1024);await P.run("await go('me','#me-today');$('#me-today').click();await solve(true);await till('.q-opt');window.q0=$('.q-text').textContent;$('#q-hint')?.click()");
    await P.size(1024,768);
    /* 문제, 보기, 해설, 배운 내용을 휴대전화 너비 여러 가지로 그려 봐요 */
    await P.size(390,844);
    const split=await P.run(`const box=document.createElement('p');box.style.cssText='position:absolute;left:0;top:0;font-size:24px';$('#app').append(box);
      const all=[...G2.questions.flatMap(q=>[q.q,q.note,...q.opts,'정답은 ‘'+q.a+'’']),...G2.topics.map(t=>t.learn)],bad=[],r=document.createRange();
      for(const w of [230,270,330])for(const s of all){box.style.width=w+'px';box.innerHTML=G2.text(s);if(box.textContent!==s){bad.push('글이 바뀜 '+s);continue}
        const at=[];const tw=document.createTreeWalker(box,4);for(let n;n=tw.nextNode();)for(let i=0;i<n.length;i++){r.setStart(n,i);r.setEnd(n,i+1);const b=r.getBoundingClientRect();at.push([n.data[i],b.top+b.height/2])}
        at.forEach(([c,y],i)=>{const p=at[i-1];if(p&&/\\S/.test(c)&&/\\S/.test(p[0])&&y-p[1]>8)bad.push(s.slice(Math.max(0,i-6),i+4))})}
      box.remove();return [...new Set(bad)].slice(0,5)`);
    is('휴대전화에서 낱말 중간이 끊기지 않는다 '+split.join(' / '),!split.length);
    is('돌려도 풀던 문제가 그대로다',await P.run("return $('.q-text').textContent===q0&&get('run').i===1"));
    await P.size(390,500);
    is('풀고 돌아오면 보던 자리와 고른 과목이 그대로다',await P.run("await go('me','#me-topics');$('[data-v=\"2\"]').click();$('[data-v=int]').click();scrollTo(0,400);await zz(40);const y=scrollY;$('[data-topic]').click();await till('.q-opt');history.back();await till('#me-topics');await zz(60);return y>0&&Math.abs(scrollY-y)<3&&$('[data-v=int]').classList.contains('on')"));
  },
  async '빙고 땅따먹기'(P,is){
    await P.open('#/bingo');await P.run("put('sfx',false)");
    await P.run("$('#b-start').click();await till('.tile')");
    is('모둠 넷, 칸 25개로 시작',await P.run("return $$('.tcard').length===4&&$$('.tile.closed').length===25&&G().turn===0"));
    /* 보기가 둘뿐인 문제는 틀리면 답이 드러나서 도전이 없어요. 그래서 보기가 셋 넘는 칸을 골라요 */
    const k=await P.run("return G().tiles.findIndex((t,i)=>i!==1&&G2.question(t.q).opts.length>2)");
    await P.run(`await tile(${k});await say(false)`);
    is('틀리면 다른 모둠이 도전해 5점',await P.run("(await till('[data-ch=\"1\"]')).click();await say(true);$('#q-next').click();await till(()=>G().turn===1);const g=G();return g.teams[1].bonus===5&&g.tiles["+k+"].owner===-1&&g.teams[0].bonus===0"));
    await P.run("await tile(1);window.asked=$('.q-text').textContent");await P.reload();
    is('새로고침해도 같은 문제로 돌아온다',await P.run("await till('.q-text');const m=G();return m.phase==='ask'&&G2.question(m.ask.q).q===$('.q-text').textContent"));
    is('맞히면 칸을 차지하고 카드가 나온다',await P.run("await say(true);$('#q-next').click();await till('.rcard');return G().tiles[1].owner===1&&G().phase==='cards'"));
    /* 게임의 모든 단계에서 새로고침 */
    const base=await P.run("return G()"),put=async s=>{await P.run("await go('','.ways');put('bingo_game',"+JSON.stringify(s)+")");await P.open('#/game')};
    const at={cards:{},team:{phase:'team:stealPts',cards:null},answer:{phase:'answer:5:1',cards:null},wrong:{phase:'answer:5:0',cards:null},advance:{phase:'advance',cards:null},pending:{phase:null,cards:null,pending:{type:'swap',first:1}},final:{phase:null,cards:null,final:true}},stuck=[];
    for(const k in at){await put({...base,...at[k]});try{await P.run("await till(()=>$('#announce').hidden&&$$('.tile').length===25&&($('#modal:not([hidden])')||!G().phase));if($('.oops'))throw 1")}catch(e){stuck.push(k)}}
    is('모든 단계에서 새로고침해도 이어진다 '+stuck,!stuck.length);
    for(const x of [{phase:'team:x'},{phase:null,pending:{type:'x'}}]){await put({...base,...x});if(!await P.run("await till('#b-start');return !$('.oops')&&!$('.resume')"))stuck.push('손상')}
    is('손상된 게임은 새 게임 화면으로',!stuck.includes('손상'));
    await put(base);await P.run("await till('.rcard')");
    /* 남은 게임을 끝까지 자동으로 */
    const g=await P.run(`let n=0;const turns=[0,0,0,0];for(const end=Date.now()+30000;Date.now()<end&&location.hash!=='#/result';await zz(8)){
      if(!$('#announce').hidden)continue;const m=$('#modal:not([hidden])');
      if($('#ask:not([hidden])')){$('#ask [data-a="1"]').click();continue}
      if(m){const b=$('#q-next')||$('#c-ok')||$('#modal [data-t]')||$('#q-pass');if(b){b.click();continue}const c=$('.rcard:not(:disabled)');if(c){c.click();continue}
        if($('#q-ok')){opt(Math.random()<.7)?.click();$('#q-ok').click();n++}continue}
      const t=$('.tile.target')||$('.tile.closed');if(t)t.click()}
      await till(".pts");const s=G();return {over:s.over,open:s.tiles.filter(t=>t.open).length,round:s.round,sum:$$('.pts').map(x=>parseInt(x.textContent)),calc:s.teams.map((t,k)=>t.bonus+s.tiles.reduce((a,x)=>a+(x.owner===k?10*(x.gold?2:1):0),0)+s.lines.filter(o=>o===k).length*30).sort((a,b)=>b-a)}`);
    is('끝까지 진행되고 점수 계산이 맞다'+(g.over&&g.sum.join()===g.calc.join()?'':' '+JSON.stringify(g)),g.over&&g.sum.join()===g.calc.join());
    is('결과에서 틀린 문제 QR과 다시 하기',await P.run("const qr=$('#r-qr');if(qr){qr.click();if(!$('#modal .qr'))return false;G2.closeModal()}$('#r-again').click();await till('.tile');return G().round===1&&!G().over"));
    is('점수 고치기와 되돌리기',await P.run("await till(()=>$('#announce').hidden);$('[data-adj=\"2\"][data-v=\"10\"]').click();const a=G().teams[2].bonus;$('#g-undo').click();await yes();await zz(30);return a===10&&G().teams[2].bonus===0"));
    is('더 보기 메뉴가 열리고, 밖을 누르면 접힌다',await P.run("$('#g-more').open=true;const w=$('#g-how').getBoundingClientRect().width>0;$('#banner').click();return w&&!$('#g-more').open"));
    is('팀 이름의 공백과 특수문자',await P.run("await go('bingo','#b-start');const set=(k,v)=>{const e=$(`[data-name=\"${k}\"]`);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};set(0,'   ');set(1,'<b>&\"');$('#b-start').click();await yes();await till('.tcard');return $$('.nm').map(e=>e.textContent).filter(t=>t==='1모둠'||t==='<b>&\"').length===2"));
  },
  async '인터넷이 끊기거나 느릴 때'(P,is,{context,browser:b}){
    const mode={v:'ok',age:1},s=await serve(mode),O=await b.page(await context(),s.url);
    await O.open('');await O.run("await navigator.serviceWorker.ready;await till(()=>navigator.serviceWorker.controller)");await O.open('#/me');
    await O.run("$('#me-today').click();await solve(true);await solve(false)");
    /* 다음 날 다시 여는 것처럼, 브라우저가 파일을 보관하는 기간(1초)이 지난 뒤에 열어요 */
    await wait(1200);mode.age=600;mode.v='late';mode.add='\n/*새 버전*/';let t=Date.now();await O.reload();const quick=Date.now()-t;
    is(`느리면 저장한 파일로 먼저 열고(${(quick/1000).toFixed(1)}초), 늦게 온 새 파일도 저장한다`,quick<4500&&await O.run("for(let i=0;i<50;i++){if((await (await caches.match('js/speak.js')).text()).includes('새 버전'))return true;await zz(400)}return false"));
    mode.v='ok';mode.add='\n/*더 새 버전*/';await O.reload();is('인터넷이 되면 보관된 파일이 있어도 새 파일을 받는다',await O.run("return (await (await fetch('js/speak.js')).text()).includes('더 새 버전')"));
    mode.v='slow';t=Date.now();await O.reload();
    is(`답이 없는 인터넷에서 저장한 파일로 열린다 (${((Date.now()-t)/1000).toFixed(1)}초)`,Date.now()-t<9000);
    await s.stop();await O.reload();
    is('인터넷이 끊겨도 풀던 문제가 이어진다',await O.run("return location.hash==='#/quiz'&&$$('.steps i').findIndex(x=>x.className==='now')===2"));
    is('끊긴 채로 끝까지 풀 수 있다',await O.run("while(!$('.result'))await solve(true);return get('days').length===1"));
    await P.cdp('Fetch.enable',{patterns:[{urlPattern:'*fonts.googleapis.com*'}]});t=Date.now();P.cdp('Page.navigate',{url:P.url+'?font'});await P.ready();
    is('글꼴 서버가 답하지 않아도 화면이 나온다',Date.now()-t<5000);
  },
  async '문제가 1,000개로 늘어도'(P,is){
    await P.open();
    const r=await P.run(`const base=G2.questions.slice();for(let i=0;G2.questions.length<1000;i++)G2.questions.push({...base[i%base.length],id:(1e6+i).toString(36),q:'가상 문제 '+i+' '+base[i%base.length].q});
      const time=async f=>{const t=performance.now();await f();document.body.offsetHeight;return Math.round(performance.now()-t)};
      put('me',Object.fromEntries(G2.questions.map((q,i)=>[q.id,{ok:1,no:i%2,last:i%2}])));
      return {me:await time(()=>go('me','#me-topics button')),filter:await time(()=>$('[data-v=int]').click()),today:await time(async()=>{$('#me-today').click();await till('.q-opt')}),count:G2.questions.length}`);
    is(`화면 ${r.me}ms, 과목 바꾸기 ${r.filter}ms, 문제 뽑기 ${r.today}ms`,r.count===1000&&r.me<500&&r.filter<150&&r.today<500);
  }
};

(async()=>{
  const only=process.argv[2],names=Object.keys(TESTS).filter(n=>!only||n.includes(only)),site=await serve(),b=await browser();let pass=0,fail=0;
  const one=async name=>{
    const lines=[],ctx=await b.context(),P=await b.page(ctx,site.url);P.url=site.url;
    const is=(what,ok)=>{ok?pass++:fail++;lines.push(`  ${ok?'통과':'실패'}  ${what}`)};
    /* 처음 온 기기에 뜨는 학년 창은 '학년 고르기'에서 따로 봐요. 나머지는 1·2학년을 고른 기기로 */
    if(name!=='학년 고르기'){await P.open();await P.run("G2.canGrade('all')&&G2.setGrade('all')")}
    try{await TESTS[name](P,is,{browser:b,context:b.context,more:()=>b.page(ctx,site.url)})}catch(e){is('멈춤: '+e.message,false)}
    if(P.log.length)is('콘솔 오류: '+[...new Set(P.log)].join(' / '),false);
    console.log(name+'\n'+lines.join('\n'));
  };
  const queue=[...names];await Promise.all([1,2,3,4].map(async()=>{while(queue.length)await one(queue.shift())}));
  await b.close();await site.stop();
  console.log(`\n통과 ${pass} · 실패 ${fail}`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
