// js/kid-core.js — 놀이학습 공용 엔진
// 포인트/기록/오답 저장(기존 quiz.js·report·goal·notes와 같은 형식), 연속 출석, 스티커,
// 효과음, 음성(TTS), 폭죽 연출을 제공합니다.  window.Kid 로 노출.
(function () {
  'use strict';

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  const user = () => localStorage.getItem('currentUser') || 'soi';
  const displayName = () => (user() === 'soi' ? '소이' : user());

  function dateStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ---------- 포인트 ----------
  function points() { return Number(localStorage.getItem('soi:points') || 0); }
  function addPoints(n) {
    if (window.soi_pointsAdd) return window.soi_pointsAdd(n);
    const v = points() + n;
    localStorage.setItem('soi:points', String(v));
    window.dispatchEvent(new Event('points:changed'));
    return v;
  }

  // ---------- 학습 데이터 (quiz.js와 동일 구조) ----------
  function studyData() {
    const sd = LS.get('studyData', {}) || {};
    const u = user();
    if (!sd[u]) sd[u] = { incorrect: [], records: [] };
    if (!Array.isArray(sd[u].records)) sd[u].records = [];
    if (!Array.isArray(sd[u].incorrect)) sd[u].incorrect = [];
    return sd;
  }
  function records() { return studyData()[user()].records; }

  function saveSession({ subject, correct, total, wrongs }) {
    const sd = studyData();
    const u = user();
    sd[u].records.push({ date: dateStr(), grade: '초2', subject, score: `${correct}/${total}`, kind: 'play' });
    if (wrongs && wrongs.length) {
      // 시계·도형처럼 질문 문장은 같고 그림만 다른 문제가 있어 그림까지 묶어서 구분
      const key = (p) => `${p.질문}|${p.이미지 || ''}`;
      const map = new Map(sd[u].incorrect.map((p) => [key(p), p]));
      wrongs.forEach((p) => map.set(key(p), p));
      sd[u].incorrect = Array.from(map.values()).slice(-200);
    }
    LS.set('studyData', sd);
    try { window.API && window.API.saveUserData && window.API.saveUserData(u, sd[u]); } catch {}
  }

  // ---------- 오늘 / 연속 출석 ----------
  function today() {
    const t = dateStr();
    const recs = records().filter((r) => r.date === t);
    let correct = 0, total = 0, games = 0, dictation = 0;
    recs.forEach((r) => {
      const m = String(r.score || '').match(/(\d+)\s*\/\s*(\d+)/);
      if (m) { correct += +m[1]; total += +m[2]; }
      games++;
      if (String(r.subject).includes('받아쓰기')) dictation++;
    });
    return { correct, total, games, dictation };
  }

  function streak() {
    const days = new Set(records().map((r) => r.date));
    let n = 0;
    const d = new Date();
    if (!days.has(dateStr(d))) d.setDate(d.getDate() - 1); // 오늘 아직 안 했으면 어제부터 셈
    while (days.has(dateStr(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- 오늘의 미션 ----------
  const MISSIONS = [
    { id: 'games', icon: '🎮', text: '놀이 3판 하기', goal: 3, get: (t) => t.games },
    { id: 'correct', icon: '✅', text: '정답 20개 맞히기', goal: 20, get: (t) => t.correct },
    { id: 'dictation', icon: '✏️', text: '받아쓰기 1판', goal: 1, get: (t) => t.dictation },
  ];
  const MISSION_BONUS = 5;

  function missions() {
    const t = today();
    const list = MISSIONS.map((m) => ({ ...m, now: Math.min(m.goal, m.get(t)), done: m.get(t) >= m.goal }));
    const claimed = !!LS.get(`soi:mission:${dateStr()}`, false);
    return { list, allDone: list.every((m) => m.done), claimed };
  }
  function claimMission() {
    const m = missions();
    if (!m.allDone || m.claimed) return false;
    LS.set(`soi:mission:${dateStr()}`, true);
    const c = LS.get('soi:mission:count', 0) + 1;
    LS.set('soi:mission:count', c);
    addPoints(MISSION_BONUS);
    return true;
  }

  // ---------- 게임별 최고 별 ----------
  function bestStars(id) { return (LS.get('soi:play:best', {}) || {})[id] || 0; }
  function setBestStars(id, stars) {
    const b = LS.get('soi:play:best', {}) || {};
    if (!b[id] || stars > b[id]) { b[id] = stars; LS.set('soi:play:best', b); }
  }

  // ---------- 스티커 도감 ----------
  const STICKERS = [
    { id: 'first', emoji: '🐣', name: '첫 걸음', desc: '놀이를 처음 끝냈어요', test: (s) => s.games >= 1 },
    { id: 'perfect', emoji: '💯', name: '만점왕', desc: '한 판을 모두 맞혔어요', test: (s) => s.perfects >= 1 },
    { id: 'combo5', emoji: '🔥', name: '불꽃 콤보', desc: '5문제 연속 정답', test: (s) => s.maxCombo >= 5 },
    { id: 'streak3', emoji: '🌈', name: '3일 연속', desc: '3일 연속 공부했어요', test: (s) => s.streak >= 3 },
    { id: 'streak7', emoji: '🏆', name: '일주일 챔피언', desc: '7일 연속 공부했어요', test: (s) => s.streak >= 7 },
    { id: 'c100', emoji: '🍀', name: '정답 100개', desc: '모두 합쳐 100개 맞혔어요', test: (s) => s.totalCorrect >= 100 },
    { id: 'c500', emoji: '👑', name: '정답 500개', desc: '모두 합쳐 500개 맞혔어요', test: (s) => s.totalCorrect >= 500 },
    { id: 'g10', emoji: '🚀', name: '열 판 도전', desc: '놀이를 10판 했어요', test: (s) => s.games >= 10 },
    { id: 'mission', emoji: '🎁', name: '미션 성공', desc: '오늘의 미션을 처음 완료했어요', test: (s) => s.missions >= 1 },
    { id: 'gugudan', emoji: '🧮', name: '구구단 박사', desc: '구구단 별 3개', test: (s) => s.best.gugudan >= 3 },
    { id: 'clock', emoji: '⏰', name: '시계 박사', desc: '시계 보기 별 3개', test: (s) => s.best.clock >= 3 },
    { id: 'spell', emoji: '📝', name: '받아쓰기 왕', desc: '받아쓰기 별 3개', test: (s) => s.best.dictation >= 3 },
    { id: 'english', emoji: '🌍', name: '영어 탐험가', desc: '영어 단어 별 3개', test: (s) => s.best.english >= 3 },
    { id: 'shape', emoji: '🔷', name: '도형 탐정', desc: '도형 별 3개', test: (s) => s.best.shape >= 3 },
    { id: 'math', emoji: '➕', name: '계산 달인', desc: '덧셈·뺄셈 별 3개', test: (s) => s.best.calc >= 3 },
    { id: 'all', emoji: '🦄', name: '전설의 소이', desc: '모든 놀이에서 별 3개', test: (s) => ['gugudan', 'calc', 'number', 'clock', 'shape', 'dictation', 'english'].every((k) => s.best[k] >= 3) },
  ];

  function statsForStickers(extra = {}) {
    const recs = records().filter((r) => r.kind === 'play');
    let totalCorrect = 0;
    recs.forEach((r) => { const m = String(r.score).match(/(\d+)\s*\/\s*(\d+)/); if (m) totalCorrect += +m[1]; });
    const meta = LS.get('soi:play:meta', { perfects: 0, maxCombo: 0 }) || {};
    return {
      games: recs.length,
      totalCorrect,
      perfects: meta.perfects || 0,
      maxCombo: meta.maxCombo || 0,
      streak: streak(),
      missions: LS.get('soi:mission:count', 0),
      best: new Proxy(LS.get('soi:play:best', {}) || {}, { get: (o, k) => o[k] || 0 }),
      ...extra,
    };
  }

  function noteMeta({ perfect, maxCombo }) {
    const meta = LS.get('soi:play:meta', { perfects: 0, maxCombo: 0 }) || {};
    if (perfect) meta.perfects = (meta.perfects || 0) + 1;
    if (maxCombo > (meta.maxCombo || 0)) meta.maxCombo = maxCombo;
    LS.set('soi:play:meta', meta);
  }

  function stickers() {
    const got = LS.get('soi:stickers', {}) || {};
    return STICKERS.map((s) => ({ ...s, got: !!got[s.id], date: got[s.id] }));
  }

  // 새로 얻은 스티커 목록 반환
  function checkStickers() {
    const got = LS.get('soi:stickers', {}) || {};
    const s = statsForStickers();
    const fresh = [];
    STICKERS.forEach((st) => {
      if (!got[st.id] && st.test(s)) { got[st.id] = dateStr(); fresh.push(st); }
    });
    if (fresh.length) LS.set('soi:stickers', got);
    return fresh;
  }

  // ---------- 효과음 ----------
  let muted = LS.get('soi:muted', false);
  let actx;
  function tone(freqs, dur = 0.12, type = 'sine', vol = 0.18) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = type;
        o.frequency.value = f;
        const t0 = actx.currentTime + i * dur;
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 1.6);
        o.connect(g).connect(actx.destination);
        o.start(t0);
        o.stop(t0 + dur * 1.7);
      });
    } catch {}
  }
  const sfx = {
    correct: () => tone([660, 880], 0.1, 'triangle'),
    wrong: () => tone([220, 180], 0.14, 'square', 0.08),
    combo: () => tone([660, 880, 1100], 0.08, 'triangle'),
    win: () => tone([523, 659, 784, 1047], 0.13, 'triangle'),
    tap: () => tone([520], 0.05, 'sine', 0.08),
  };
  function setMuted(v) { muted = !!v; LS.set('soi:muted', muted); }
  function isMuted() { return muted; }

  // ---------- 음성 (받아쓰기 / 영어) ----------
  function speak(text, lang = 'ko-KR', rate = 0.85) {
    if (!('speechSynthesis' in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = rate;
      const v = window.speechSynthesis.getVoices().find((x) => x.lang && x.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  }
  if ('speechSynthesis' in window) { try { window.speechSynthesis.getVoices(); } catch {} }

  // ---------- 폭죽 ----------
  function confetti(n = 80) {
    const colors = ['#ff85a2', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#ff922b'];
    const box = document.createElement('div');
    box.className = 'kid-confetti';
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.4 + 's';
      p.style.animationDuration = 1.6 + Math.random() * 1.4 + 's';
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3500);
  }

  // ---------- 스티커 획득 팝업 ----------
  function showStickerPopup(list) {
    if (!list.length) return;
    const st = list[0];
    const el = document.createElement('div');
    el.className = 'sticker-pop';
    el.innerHTML = `<div class="sticker-pop-card">
        <div class="sp-label">새 스티커를 얻었어요!</div>
        <div class="sp-emoji">${st.emoji}</div>
        <div class="sp-name">${st.name}</div>
        <div class="sp-desc">${st.desc}</div>
        <button class="kbtn kbtn-primary">좋아요!</button>
      </div>`;
    document.body.appendChild(el);
    sfx.win();
    confetti(60);
    el.querySelector('button').addEventListener('click', () => {
      el.remove();
      showStickerPopup(list.slice(1));
    });
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return '좋은 아침이야';
    if (h < 17) return '반가워';
    if (h < 21) return '오늘 하루 수고했어';
    return '자기 전에 조금만 해볼까';
  }

  const CHEERS = ['멋져! 🌟', '최고야! 🎉', '천재인데? 🤩', '잘했어! 👏', '대단해! 💪', '정답! 🍭', '우와! ✨'];
  const COMFORT = ['괜찮아, 다음엔 맞힐 거야!', '아깝다! 한 번 더 보자', '틀려도 괜찮아, 배우는 중이야', '천천히 다시 생각해 보자'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  window.Kid = {
    LS, user, displayName, dateStr, points, addPoints, records, saveSession, today, streak,
    missions, claimMission, MISSION_BONUS, bestStars, setBestStars, stickers, checkStickers, noteMeta,
    sfx, setMuted, isMuted, speak, confetti, showStickerPopup, greeting, cheer: () => pick(CHEERS), comfort: () => pick(COMFORT), pick,
  };
})();
