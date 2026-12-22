/* 그림 퀴즈 카드. word 는 정답, note 는 정답을 눌렀을 때 나오는 설명이에요.
   word 에 " · "가 있으면 힌트 칸은 앞부분 글자 수만큼 나와요. */
(()=>{
  const clue=(icon,word,sub='')=>`<div class="clue"><span class="ic">${icon}</span><span class="wd">${word}</span>${sub?`<span class="sm">${sub}</span>`:''}</div>`;
  const clues=(...items)=>`<div class="clues n${items.length}">${items.join('')}</div>`;
  const places=[['1','천'],['5','백'],['3','십'],['6','일']].map(([n,l])=>`<div class="nc"><b>${n}</b><span>${l}의 자리</span></div>`).join('');
  G2.cards=[
    {subj:'math',sem:'1·2학기',word:'곱셈 · 곱셈구구',note:'4씩 3묶음은 4의 3배! 4 × 3 = 12',pic:G2.pic.apples},
    {subj:'math',sem:'2학기',word:'시각과 시간',note:'짧은바늘은 2와 3 사이, 긴바늘은 7을 가리켜요. 2시 35분이에요.',pic:G2.pic.clock},
    {subj:'math',sem:'1·2학기',word:'길이 재기',note:'연필 끝을 눈금 0에 맞추면 8 cm예요. 2학기에는 1 m = 100 cm도 배웠어요.',pic:G2.pic.ruler},
    {subj:'math',sem:'2학기',word:'네 자리 수',note:'1000이 1개, 100이 5개, 10이 3개, 1이 6개이면 1536(천오백삼십육)이에요.',pic:`<div class="numcards">${places}</div>`},
    {subj:'math',sem:'1학기',word:'여러 가지 도형',note:'삼각형, 사각형, 원을 찾아봤어요.',pic:G2.pic.shapes},
    {subj:'math',sem:'2학기',word:'규칙 찾기',note:'○ △ ○ △ ○ 다음에는 △!',pic:G2.pic.pattern},
    {subj:'math',sem:'2학기',word:'표와 그래프',note:'가장 많은 것은 공기놀이, 가장 적은 것은 제기차기예요. 그래프를 보면 한눈에 알 수 있어요.',pic:G2.pic.graph},
    {subj:'math',sem:'1학기',word:'덧셈과 뺄셈',note:'54 − 26 = 28. 펭이 마을 펭귄이 28마리 더 많아요.',pic:G2.pic.penguins},
    {subj:'kor',sem:'1학기',word:'겹받침',note:'흙[흑], 값[갑], 앉다[안따], 없다[업따]처럼 서로 다른 받침 두 개가 함께 있어요.',
      pic:clues(clue('🪴','흐<em>ㄺ</em> → 흙','[흑]'),clue('💰','가<em>ㅄ</em> → 값','[갑]'),clue('🪑','아<em>ㄵ</em>다 → 앉다','[안따]'),clue('🙅','어<em>ㅄ</em>다 → 없다','[업따]'))},
    {subj:'kor',sem:'2학기',word:'문장의 종류',note:'묻는 문장은 물음표(?), 감탄하는 문장은 느낌표(!), 설명하는 문장은 마침표(.)로 끝나요.',
      pic:'<div class="bubbles"><div class="bub">밥 먹었니?</div><div class="bub">와, 맛있다!</div><div class="bub">나는 밥을 먹었다.</div></div>'},
    {subj:'kor',sem:'1학기',word:'꾸며 주는 말',note:'‘노란’, ‘예쁜’은 뒤에 오는 ‘우산’을 자세하게 꾸며 줘요.',pic:G2.pic.umbrellas},
    {subj:'kor',sem:'2학기',word:'바른 말',note:'손가락으로 달을 ‘가리켜요’. 선생님이 글자를 ‘가르쳐요’.',pic:G2.pic.pointTeach},
    {subj:'kor',sem:'1학기',word:'말놀이',note:'앞말을 이어서 새로운 말을 만드는 꼬리따기 말놀이예요.',
      pic:clues(clue('🍎','사과는 <em>빨개</em>'),clue('🍓','<em>빨간 것</em>은 딸기'),clue('🤏','딸기는 <em>작아</em>'),clue('❔','<em>작은 것</em>은?'))},
    {subj:'kor',sem:'2학기',word:'매체',note:'책, 텔레비전, 누리집처럼 생각과 소식을 전해 주는 것을 매체라고 해요.',
      pic:clues(clue('📖','책'),clue('📺','공익 광고'),clue('💻','누리집'),clue('💬','만화'))},
    {subj:'kor',sem:'1학기',word:'고운 말',note:'고맙고 미안한 마음을 고운 말로 전하면 서로 기분이 좋아요.',
      pic:'<div class="bubbles"><div class="bub">고마워, 네 덕분이야.</div><div class="bub">미안해, 많이 아프지?</div><div class="bub">괜찮아, 같이 해 보자!</div></div>'},
    {subj:'int',sem:'1학기',word:'나',note:'내가 자라 온 모습, 내 몸과 마음, 소중한 나의 꿈을 알아봤어요.',
      pic:clues(clue('👶 🧒','이렇게 자랐어요'),clue('🧼 🪥','깨끗한 몸'),clue('😊 😢 😡','표정으로 말해요'),clue('🌟','소중한 꿈'))},
    {subj:'int',sem:'1학기',word:'자연',note:'흰동가리와 말미잘, 꿀벌과 해바라기는 서로 돕는 최고의 짝꿍이에요.',pic:G2.pic.buddies},
    {subj:'int',sem:'1학기',word:'마을',note:'우리 동네를 탐험하고 마을 사람들이 하는 일을 알아봤어요.',pic:G2.pic.village},
    {subj:'int',sem:'1학기',word:'세계',note:'봉주르(프랑스), 오하요(일본)! 세계의 인사와 음식을 알아봤어요.',pic:G2.pic.world},
    {subj:'int',sem:'2학기',word:'계절',note:'낮이 가장 긴 날은 하지, 밤이 가장 긴 날은 동지예요.',pic:G2.pic.seasons},
    {subj:'int',sem:'2학기',word:'인물',note:'세종대왕은 한글(훈민정음)을 만들었어요. 장영실과는 시계를, 박연과는 우리 음악을 정리했어요.',
      pic:clues(clue('👑','한글','세종대왕'),clue('🕰️','해시계','세종대왕과 장영실'),clue('🔔','편경','세종대왕과 박연'))},
    {subj:'int',sem:'2학기',word:'물건',note:'더하기, 재료 바꾸기, 모양 바꾸기! 발명 방법으로 불편함을 해결했어요.',
      pic:clues(clue('🩹','테이프 + 붕대','더해요'),clue('👖','튼튼한 천막 천으로','재료를 바꿔요'),clue('🧤','오돌토돌 고무장갑','모양을 바꿔요'))}
  ];
})();
