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
G2.screens['']={
  cls:'home',
  render(el){
    el.innerHTML=`
      <div class="ys-top"><button type="button" class="btn small" data-ys-install>📲 <span class="ys-wide">앱 </span>설치</button><button type="button" class="btn small" data-qr aria-label="QR 코드로 접속">📱 QR</button></div>
      <div class="hello">
        <div class="owl">${G2.pic.owl}</div>
        <div><h1 aria-label="2학년 복습">${G2.cells('2학년 복습')}</h1><p>일 년 동안 배운 국어, 수학, 통합을 다시 만나 봐요.</p></div>
      </div>
      <div class="ways">
        <section class="way together">
          <div class="way-head"><h2>다 함께 <small>전자칠판</small></h2>${G2.fullBtn()}</div>
          <div class="acts">
            <button class="act" data-go="cards"><span class="act-pic">🖼️</span><b>그림 퀴즈</b><span>그림을 보고 배운 것을 떠올려요</span></button>
            <button class="act" data-go="map"><span class="act-pic">🗺️</span><b>배움 지도</b><span>36가지 배움을 하나씩 열어요</span></button>
            <button class="act" data-go="bingo"><span class="act-pic">🚩</span><b>빙고 땅따먹기</b><span>모둠끼리 문제를 풀고 땅을 차지해요</span></button>
          </div>
        </section>
        <section class="way alone">
          <h2>나 혼자 <small>내 태블릿</small></h2>
          <button class="act" data-go="me"><span class="act-pic">✏️</span><b>혼자 복습하기</b><span>오늘의 10문제, 틀린 문제 다시 풀기</span></button>
          <button class="btn" id="show-qr">학생 접속 QR 보기</button>
        </section>
      </div>
      <p class="ys-foot">© 2026 엽쌤. All rights reserved. · <a href="https://gmlduqzhd123-lab.github.io/YScode/">엽쌤의 다른 앱 보기 →</a></p>`;
    G2.$('#show-qr').onclick=()=>G2.showQr('me','태블릿으로 찍어요');
  }
};
