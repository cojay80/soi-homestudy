// js/games.js — 초등 2학년 놀이학습 문제 생성기 (window.GAMES)
// 각 게임의 make(level)은 문제 1개를 만듭니다:
//   { prompt, visual?, speak?:{text,lang}, choices:[...], answer, big?, noteQ, noteImg? }
(function () {
  'use strict';

  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // 정답 + 그럴듯한 오답 3개로 보기 만들기
  function numChoices(ans, candidates, min = 0) {
    const set = new Set([ans]);
    shuffle(candidates).forEach((c) => { if (set.size < 4 && c >= min && c !== ans) set.add(c); });
    let k = 1;
    while (set.size < 4) { const c = ans + (k % 2 ? k : -k); if (c >= min) set.add(c); k++; }
    return shuffle([...set]).map(String);
  }
  const svgURI = (svg) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);

  // ========== 구구단 ==========
  const gugudan = {
    id: 'gugudan', title: '구구단 챌린지', icon: '🧮', color: '#ff85a2', subject: '수학·구구단',
    desc: '2단부터 9단까지!',
    levels: [
      { id: 'mix', label: '섞어서' }, { id: '2', label: '2단' }, { id: '3', label: '3단' }, { id: '4', label: '4단' },
      { id: '5', label: '5단' }, { id: '6', label: '6단' }, { id: '7', label: '7단' }, { id: '8', label: '8단' }, { id: '9', label: '9단' },
    ],
    make(level) {
      const a = level === 'mix' ? rand(2, 9) : Number(level);
      const b = rand(1, 9);
      const ans = a * b;
      if (Math.random() < 0.25) {
        // 빈칸 채우기형: a × ? = ans
        return {
          prompt: `<span class="eq">${a} × <span class="blank">?</span> = ${ans}</span>`,
          choices: numChoices(b, [b - 1, b + 1, b + 2, b - 2, a], 1),
          answer: String(b),
          noteQ: `${a} × □ = ${ans} 에서 □에 알맞은 수는?`,
        };
      }
      return {
        prompt: `<span class="eq">${a} × ${b} = <span class="blank">?</span></span>`,
        choices: numChoices(ans, [ans + a, ans - a, ans + 1, ans - 1, (a + 1) * b, a * (b + 1), a + b]),
        answer: String(ans),
        noteQ: `${a} × ${b} = ?`,
      };
    },
  };

  // ========== 덧셈·뺄셈 ==========
  const calc = {
    id: 'calc', title: '덧셈 뺄셈', icon: '➕', color: '#ffa94d', subject: '수학·덧셈뺄셈',
    desc: '받아올림, 받아내림도 척척',
    levels: [{ id: 'easy', label: '쉬움' }, { id: 'mid', label: '보통' }, { id: 'hard', label: '어려움' }],
    make(level) {
      let a, b, op = Math.random() < 0.5 ? '+' : '-';
      if (level === 'easy') { a = rand(2, 9); b = rand(2, 9); if (op === '-') { a = rand(11, 18); b = rand(a - 9, 9); } }
      else if (level === 'mid') { a = rand(12, 89); b = rand(2, 9); if (op === '+' && a + b > 99) a -= 10; }
      else { a = rand(15, 79); b = rand(12, 49); if (op === '+' && a + b > 99) b = 99 - a - rand(0, 5); }
      if (op === '-' && b > a) [a, b] = [b, a];
      const ans = op === '+' ? a + b : a - b;
      return {
        prompt: `<span class="eq">${a} ${op} ${b} = <span class="blank">?</span></span>`,
        choices: numChoices(ans, [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2], 0),
        answer: String(ans),
        noteQ: `${a} ${op} ${b} = ?`,
      };
    },
  };

  // ========== 세 자리 수 ==========
  const number = {
    id: 'number', title: '세 자리 수', icon: '💯', color: '#ffd43b', subject: '수학·세자리수',
    desc: '백, 십, 일의 자리',
    levels: [{ id: 'all', label: '도전!' }],
    make() {
      const h = rand(1, 9), t = rand(0, 9), o = rand(0, 9);
      const n = h * 100 + t * 10 + o;
      const type = rand(0, 2);
      if (type === 0) {
        const blocks = `<div class="blocks">${'<b class="hund">100</b>'.repeat(h)}${'<b class="ten">10</b>'.repeat(t)}${'<b class="one">1</b>'.repeat(o)}</div>`;
        return {
          prompt: '모두 얼마일까요?', visual: blocks,
          choices: numChoices(n, [t * 100 + h * 10 + o, n + 10, n - 10, n + 100, n - 100, h * 100 + o * 10 + t], 100),
          answer: String(n),
          noteQ: `100이 ${h}개, 10이 ${t}개, 1이 ${o}개인 수는?`,
        };
      }
      if (type === 1) {
        const digits = [h, t, o];
        let pos = rand(0, 2);
        if (digits[pos] === 0) pos = 0;
        const d = digits[pos];
        const val = d * [100, 10, 1][pos];
        const s = String(n).split('').map((c, i) => (i === pos ? `<u>${c}</u>` : c)).join('');
        return {
          prompt: `<span class="eq">${s}</span><div class="sub">밑줄 친 숫자 <b>${d}</b>${'은은는은는는은은은는'[d]} 얼마를 나타낼까요?</div>`,
          choices: shuffle([...new Set([val, d, d * 10, d * 100, d * 1000])].slice(0, 4)).map(String),
          answer: String(val),
          noteQ: `${n}에서 ${['백', '십', '일'][pos]}의 자리 숫자 ${d}${'이이가이가가이이이가'[d]} 나타내는 값은?`,
        };
      }
      const m = rand(100, 989);
      const k = pick([1, 10, 100]);
      const ans = m + k > 999 ? m - k : m + k;
      const dir = ans > m ? '큰' : '작은';
      return {
        prompt: `<span class="eq">${m}</span><div class="sub">보다 <b>${k}</b> ${dir} 수는?</div>`,
        choices: numChoices(ans, [m + 1, m - 1, m + 10, m - 10, m + 100, m - 100].filter((x) => x !== ans && x > 0 && x < 1000), 1),
        answer: String(ans),
        noteQ: `${m}보다 ${k} ${dir} 수는?`,
      };
    },
  };

  // ========== 시계 보기 ==========
  function clockSVG(h, m) {
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30 - 90) * Math.PI / 180;
      const x = 100 + Math.cos(a) * 74, y = 100 + Math.sin(a) * 74 + 7;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="19" font-weight="800" fill="#2d3436" font-family="sans-serif">${i === 0 ? 12 : i}</text>`;
    }).join('');
    const mins = Array.from({ length: 60 }, (_, i) => {
      const a = (i * 6) * Math.PI / 180, r1 = i % 5 ? 88 : 84;
      return `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * 92}" y2="${100 - Math.cos(a) * 92}" stroke="#2d3436" stroke-width="${i % 5 ? 1.5 : 3}"/>`;
    }).join('');
    const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
    const hand = (deg, len, w, c) => `<line x1="100" y1="100" x2="${100 + Math.sin(deg * Math.PI / 180) * len}" y2="${100 - Math.cos(deg * Math.PI / 180) * len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <circle cx="100" cy="100" r="96" fill="#fff" stroke="#2d3436" stroke-width="6"/>${mins}${ticks}
      ${hand(ha, 48, 8, '#ff6b8a')}${hand(ma, 72, 5, '#339af0')}
      <circle cx="100" cy="100" r="7" fill="#2d3436"/></svg>`;
  }
  const fmtTime = (h, m) => (m === 0 ? `${h}시` : `${h}시 ${m}분`);
  const clock = {
    id: 'clock', title: '시계 보기', icon: '⏰', color: '#4dabf7', subject: '수학·시계',
    desc: '몇 시 몇 분일까?',
    levels: [{ id: 'hour', label: '몇 시·반' }, { id: 'five', label: '5분 단위' }, { id: 'one', label: '1분 단위' }],
    make(level) {
      const h = rand(1, 12);
      const m = level === 'hour' ? pick([0, 30]) : level === 'five' ? rand(0, 11) * 5 : rand(0, 59);
      const ans = fmtTime(h, m);
      const wrap = (x) => ((x - 1 + 12) % 12) + 1;
      const opts = new Set([ans]);
      const cands = [
        fmtTime(wrap(h + 1), m), fmtTime(wrap(h - 1), m),
        fmtTime(h, (m + 5) % 60), fmtTime(h, (m + 55) % 60),
        m % 5 === 0 && m / 5 >= 1 && m / 5 <= 12 ? fmtTime(m / 5, h * 5 % 60) : fmtTime(h, (m + 30) % 60),
        fmtTime(h, (m + 30) % 60), fmtTime(wrap(h + 2), m),
      ];
      shuffle(cands).forEach((c) => { if (opts.size < 4) opts.add(c); });
      const svg = clockSVG(h, m);
      return {
        prompt: '시계가 가리키는 시각은?', visual: `<div class="clock">${svg}</div>`,
        choices: shuffle([...opts]), answer: ans,
        noteQ: '시계가 가리키는 시각은? (짧은바늘=시, 긴바늘=분)', noteImg: svgURI(svg),
      };
    },
  };

  // ========== 도형 ==========
  function polySVG(n, color) {
    if (n === 0) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160"><circle cx="80" cy="80" r="64" fill="${color}" stroke="#2d3436" stroke-width="5"/></svg>`;
    const rot = rand(0, 40);
    const pts = Array.from({ length: n }, (_, i) => {
      const a = ((360 / n) * i - 90 + rot) * Math.PI / 180;
      const r = n === 4 ? 66 : 64;
      return `${(80 + Math.cos(a) * r).toFixed(1)},${(80 + Math.sin(a) * r).toFixed(1)}`;
    }).join(' ');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160"><polygon points="${pts}" fill="${color}" stroke="#2d3436" stroke-width="5" stroke-linejoin="round"/></svg>`;
  }
  const SHAPES = [
    { n: 0, name: '원' }, { n: 3, name: '삼각형' }, { n: 4, name: '사각형' }, { n: 5, name: '오각형' }, { n: 6, name: '육각형' },
  ];
  const shape = {
    id: 'shape', title: '도형 탐정', icon: '🔷', color: '#b197fc', subject: '수학·도형',
    desc: '이름, 변, 꼭짓점',
    levels: [{ id: 'all', label: '도전!' }],
    make() {
      const s = pick(SHAPES);
      const svg = polySVG(s.n, pick(['#ffd8e1', '#d0ebff', '#d3f9d8', '#fff3bf', '#e5dbff']));
      const visual = `<div class="shape">${svg}</div>`;
      const type = s.n === 0 ? 0 : rand(0, 2);
      if (type === 0) {
        const others = shuffle(SHAPES.filter((x) => x.name !== s.name)).slice(0, 3).map((x) => x.name);
        return { prompt: '이 도형의 이름은?', visual, choices: shuffle([s.name, ...others]), answer: s.name, noteQ: '그림의 도형 이름은?', noteImg: svgURI(svg) };
      }
      const what = type === 1 ? '변' : '꼭짓점';
      return {
        prompt: `이 도형의 <b>${what}</b>은 몇 개일까요?`, visual,
        choices: numChoices(s.n, [s.n - 1, s.n + 1, s.n + 2, 0], 0).map((x) => x + '개'),
        answer: s.n + '개', noteQ: `그림 도형의 ${what}은 몇 개?`, noteImg: svgURI(svg),
      };
    },
  };

  // ========== 받아쓰기 (맞춤법) ==========
  const DICT = [
    ['친구와 ___ 놀았어요.', '같이', '가치', '갇이'],
    ['손을 ___ 씻어요.', '깨끗이', '깨끗히', '깨끄시'],
    ['오늘이 ___이에요?', '며칠', '몇일', '몇칠'],
    ['숙제를 먼저 ___.', '할게요', '할께요', '할개요'],
    ['이거 먹어도 ___?', '돼요', '되요', '되여'],
    ['나는 숙제를 ___ 했어요.', '안', '않', '앉'],
    ['___ 그런 게 아니에요.', '일부러', '일부로', '일브러'],
    ['아이스크림이 ___ 녹았어요.', '금세', '금새', '금쎄'],
    ['___에 할머니를 만났어요.', '오랜만', '오랫만', '오렌만'],
    ['우산이 없는데 ___?', '어떡해', '어떻해', '어떠케'],
    ['감기가 다 ___.', '나았어요', '낳았어요', '낫았어요'],
    ['엄마를 도와 ___를 했어요.', '설거지', '설겆이', '설거찌'],
    ['___ 기분이 좋아요.', '왠지', '웬지', '왼지'],
    ['___로 일찍 일어났니?', '웬일', '왠일', '웬닐'],
    ['새해 첫날 ___를 봤어요.', '해돋이', '해도지', '해돋치'],
    ['넘어져서 ___이 아파요.', '무릎', '무릅', '무릇'],
    ['마당에 ___이 있어요.', '닭', '닥', '닯'],
    ['의자에 ___.', '앉아요', '안자요', '앉자요'],
    ['동화책을 ___.', '읽어요', '익어요', '일거요'],
    ['운동장이 아주 ___.', '넓어요', '널버요', '넙어요'],
    ['연필이 너무 ___.', '짧아요', '짤바요', '짭아요'],
    ['사탕이 정말 ___.', '많아요', '만아요', '만하요'],
    ['나는 당근이 ___.', '싫어요', '시러요', '실어요'],
    ['___, 다시 하면 돼!', '괜찮아', '괜찬아', '갠찮아'],
    ['바람에 ___이 떨어져요.', '꽃잎', '꼰닙', '꽃입'],
    ['___으로 밥을 먹어요.', '숟가락', '숫가락', '숟까락'],
    ['___으로 반찬을 집어요.', '젓가락', '젇가락', '저까락'],
    ['오늘은 ___ 시험을 봐요.', '받아쓰기', '바다쓰기', '받아스기'],
    ['점심에 ___를 먹었어요.', '떡볶이', '떡볶기', '떡뽀끼'],
    ['김치 중에 ___가 제일 좋아.', '깍두기', '깍뚜기', '깎두기'],
    ['내 ___은 우주비행사가 되는 거야.', '바람', '바램', '바렘'],
    ['라면을 냄비에 ___.', '끓여요', '끌여요', '끓어요'],
    ['밥을 맛있게 ___.', '먹었어요', '머겄어요', '먹얼어요'],
    ['___ 구름이 떠 있어요.', '하얀', '하얐', '하앤'],
    ['동생이 ___ 울어요.', '엉엉', '엉헝', '응응'],
    ['선생님께 ___ 인사해요.', '공손히', '공손이', '공손니'],
    ['내일 ___ 갈 거예요.', '소풍', '소퐁', '쏘풍'],
    ['___이 활짝 피었어요.', '꽃', '꼿', '꽂'],
    ['배가 고파서 ___ 먹었어요.', '빵을', '빵를', '빵울'],
    ['밤하늘에 별이 ___.', '반짝반짝', '반작반작', '반짝반작'],
  ];
  const dictation = {
    id: 'dictation', title: '받아쓰기', icon: '✏️', color: '#69db7c', subject: '국어·받아쓰기',
    desc: '듣고 바르게 고르기',
    levels: [{ id: 'all', label: '도전!' }],
    make() {
      const [sent, ok, w1, w2] = pick(DICT);
      const full = sent.replace('___', ok);
      return {
        prompt: `<div class="sent">${sent.replace('___', '<span class="blank wide">?</span>')}</div><div class="sub">🔊 듣고 바르게 쓴 말을 골라요</div>`,
        speak: { text: full, lang: 'ko-KR' },
        choices: shuffle([ok, w1, w2]), answer: ok,
        noteQ: `받아쓰기: "${sent.replace('___', '(   )')}" 빈칸에 바르게 쓴 말은?`,
      };
    },
  };

  // ========== 영어 단어 ==========
  const WORDS = [
    ['apple', '🍎', '사과'], ['banana', '🍌', '바나나'], ['grape', '🍇', '포도'], ['strawberry', '🍓', '딸기'], ['cake', '🍰', '케이크'],
    ['bread', '🍞', '빵'], ['milk', '🥛', '우유'], ['egg', '🥚', '달걀'], ['pizza', '🍕', '피자'], ['ice cream', '🍦', '아이스크림'],
    ['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['rabbit', '🐰', '토끼'], ['bear', '🐻', '곰'], ['lion', '🦁', '사자'],
    ['pig', '🐷', '돼지'], ['cow', '🐮', '소'], ['duck', '🦆', '오리'], ['frog', '🐸', '개구리'], ['fish', '🐟', '물고기'],
    ['bird', '🐦', '새'], ['monkey', '🐵', '원숭이'], ['sun', '☀️', '해'], ['moon', '🌙', '달'], ['star', '⭐', '별'],
    ['tree', '🌳', '나무'], ['flower', '🌸', '꽃'], ['rain', '🌧️', '비'], ['snow', '❄️', '눈'], ['car', '🚗', '자동차'],
    ['bus', '🚌', '버스'], ['bike', '🚲', '자전거'], ['boat', '⛵', '배'], ['rocket', '🚀', '로켓'], ['book', '📖', '책'],
    ['pencil', '✏️', '연필'], ['bag', '🎒', '가방'], ['ball', '⚽', '공'], ['hat', '🎩', '모자'], ['shoe', '👟', '신발'],
    ['house', '🏠', '집'], ['chair', '🪑', '의자'], ['robot', '🤖', '로봇'], ['hand', '✋', '손'], ['eye', '👁️', '눈'],
  ];
  const english = {
    id: 'english', title: '영어 단어', icon: '🌍', color: '#38d9a9', subject: '영어·단어',
    desc: '듣고 그림 찾기',
    levels: [{ id: 'listen', label: '듣고 그림' }, { id: 'read', label: '그림 보고 단어' }, { id: 'mix', label: '섞어서' }],
    make(level) {
      const pool = shuffle(WORDS).slice(0, 4);
      const [w, e, ko] = pool[0];
      const mode = level === 'mix' ? pick(['listen', 'read']) : level;
      if (mode === 'listen') {
        return {
          prompt: `<div class="sub">🔊 잘 듣고 알맞은 그림을 골라요</div>`,
          speak: { text: w, lang: 'en-US' },
          choices: shuffle(pool.map((p) => p[1])), answer: e, big: true,
          noteQ: `영어 "${w}"의 뜻은? (${ko})`,
        };
      }
      return {
        prompt: `<div class="emoji-big">${e}</div><div class="sub">영어로 무엇일까요?</div>`,
        speak: { text: w, lang: 'en-US', onAnswer: true },
        choices: shuffle(pool.map((p) => p[0])), answer: w,
        noteQ: `${ko}(${e})를 영어로 하면?`,
      };
    },
  };

  // ========== 깜짝 도전 (전 과목 섞기) ==========
  const BASE = { gugudan, calc, number, clock, shape, dictation, english };
  const MIX_LEVEL = { gugudan: 'mix', calc: 'mid', number: 'all', clock: 'five', shape: 'all', dictation: 'all', english: 'mix' };
  const surprise = {
    id: 'surprise', title: '깜짝 도전', icon: '🎲', color: '#ff8787', subject: '종합·깜짝도전',
    desc: '모든 과목이 섞여 나와요',
    levels: [{ id: 'all', label: '도전!' }],
    make() {
      const id = pick(Object.keys(BASE));
      return BASE[id].make(MIX_LEVEL[id]);
    },
  };

  window.GAMES = { ...BASE, surprise };
  window.GAME_ORDER = ['gugudan', 'calc', 'number', 'clock', 'shape', 'dictation', 'english', 'surprise'];
})();
