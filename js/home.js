/* 첫 화면 */
"use strict";
G2.cells=t=>`<span class="cells" aria-hidden="true">${[...t].map(c=>c===' '?'<i class="gap"></i>':`<i>${c}</i>`).join('')}</span>`;
/* 태블릿으로 찍을 QR. text가 없으면 주소를 보여 줘요 */
G2.showQr=(hash,title,text='')=>{
  const url=location.href.split('#')[0]+'#/'+hash,web=/^https?:$/.test(location.protocol);
  const box=G2.openModal(web
    ?`<h2>${title}</h2>${G2.qrSvg(url)}<p class="url">${G2.esc(text||url)}</p><div class="row"><button class="btn mark" id="m-close">닫기</button></div>`
    :`<h2>아직 QR을 만들 수 없어요</h2><p>지금은 이 컴퓨터에 있는 파일을 열었어요. 앱을 인터넷 주소로 올린 뒤 그 주소에서 열면 QR이 나와요.</p><div class="row"><button class="btn mark" id="m-close">닫기</button></div>`,'center');
  G2.$('#m-close',box).onclick=G2.closeModal;
};
G2.sendTopic=id=>G2.showQr('topic/'+id,'태블릿으로 찍어요',`‘${G2.topic(id).name}’ 문제를 풀어요`);
function guide(){
  const box=G2.openModal(G2.keep(`<h2>사용 방법</h2><ol class="how">
    <li><b>학년</b> 첫 화면에서 학년을 골라요. 고른 학년은 이 기기에 기억돼요.</li>
    <li><b>다 함께</b> 전자칠판에서 활동을 하나 골라요.</li>
    <li><b>나 혼자</b> ‘학생 접속 QR’을 태블릿으로 찍고 ‘오늘의 문제’를 풀어요. 1학년은 5문제, 2학년은 10문제예요.</li>
    <li><b>손으로 해 보기</b> 1학년을 고르면 ‘글자 만들기’와 ‘수 가르기와 모으기’도 나와요. ‘태블릿으로 보내기’ QR로 학생도 함께 해요.</li>
    <li><b>다시 풀기</b> 빙고에서 틀린 문제나 배움 지도의 주제를 QR로 태블릿에 보내요.</li></ol>
    <h3>40분 수업에 쓴다면</h3><ul class="plan"><li><b>도입 5분</b>그림 퀴즈 3~4장</li><li><b>시범 5분</b>배움 지도에서 한 주제 함께 풀기</li><li><b>활동 25분</b>빙고 땅따먹기 (수업 시간 20분)</li><li><b>정리 5분</b>틀린 문제 QR로 혼자 풀기</li></ul>
    <h3>기록은 어디에 남나요?</h3><p>푼 기록과 도장은 그 기기의 브라우저에만 남아요. 다른 기기에서는 보이지 않고, 이름은 묻지 않아요. 태블릿을 함께 쓰면 ‘다음 친구에게’를 눌러 기록을 지우고 넘겨요.</p>
    <div class="row"><button class="btn mark" id="m-close">닫기</button></div>`));
  G2.$('#m-close',box).onclick=G2.closeModal;
}
G2.screens['']={
  cls:'home',graded:true,
  render(el){
    el.innerHTML=`
      <div class="ys-top"><button type="button" class="btn small" id="guide">사용 방법</button><button type="button" class="btn small" data-ys-install>📲 <span class="ys-wide">앱 </span>설치</button><button type="button" class="btn small" data-qr aria-label="QR 코드로 접속">📱 QR</button></div>
      <div class="hello">
        <div class="owl">${G2.pic.owl}</div>
        <div><h1 aria-label="${G2.NAME}">${G2.cells(G2.NAME)}</h1><div class="grade" id="grade">${G2.gradeSeg()}<p>${G2.canGrade('1')?'배운 국어, 수학, 통합을 다시 만나 봐요.':'1학년은 준비하고 있어요.'}</p></div></div>
      </div>
      <div class="ways">
        <section class="way together">
          <div class="way-head"><h2>다 함께 <small>전자칠판</small></h2>${G2.fullBtn()}</div>
          <div class="acts">
            <button class="act" data-go="cards"><span class="act-pic">🖼️</span><b>그림 퀴즈</b><span>그림을 보고 배운 것을 떠올려요</span></button>
            <button class="act" data-go="map"><span class="act-pic">🗺️</span><b>배움 지도</b><span><span id="n-topics"></span>가지 배움을 하나씩 열어요</span></button>
            <button class="act" data-go="bingo"><span class="act-pic">🚩</span><b>빙고 땅따먹기</b><span>모둠끼리 문제를 풀고 땅을 차지해요</span></button>
          </div>
          <div class="plays" id="plays">${G2.playBtns()}</div>
        </section>
        <section class="way alone">
          <h2>나 혼자 <small>내 태블릿</small></h2>
          <button class="act" data-go="me"><span class="act-pic">✏️</span><b>혼자 복습하기</b><span>오늘의 <span id="n-daily"></span>문제, 틀린 문제 다시 풀기</span></button>
          <button class="btn" id="show-qr">학생 접속 QR 보기</button>
        </section>
      </div>
      <footer class="ys-foot"><p>© 2026 엽쌤 <span class="ys-dot" aria-hidden="true">·</span> <span class="ys-with">김성환 선생님과 함께 제작</span></p><a href="https://gmlduqzhd123-lab.github.io/YScode/">엽쌤의 다른 앱 <span aria-hidden="true">→</span></a></footer>`;
    const draw=()=>{G2.pressed('#grade',{grade:G2.grade});G2.$('#n-topics').textContent=G2.myTopics().length;G2.$('#n-daily').textContent=G2.daily();G2.$('#plays').hidden=!G2.canPlay()};draw();
    G2.$('#grade').onclick=e=>{const b=e.target.closest('[data-k]');if(b){G2.sfx('click');G2.setGrade(b.dataset.v);draw()}};
    G2.$('#guide').onclick=guide;
    /* 학생 태블릿도 같은 학년으로 열려요 */
    G2.$('#show-qr').onclick=()=>G2.showQr(G2.gradeName()?'me/'+G2.grade:'me','태블릿으로 찍어요');
  }
};
