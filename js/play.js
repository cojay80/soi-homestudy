// js/play.js — 놀이학습 화면 (게임 선택 → 난이도 → 10문제 → 결과)
(function () {
  'use strict';

  const ROUND = 10;
  const PERFECT_BONUS = 3;
  const $ = (s) => document.querySelector(s);
  const app = () => $('#play-app');
  const K = window.Kid;
  const G = window.GAMES;

  const params = new URLSearchParams(location.search);
  let game = G[params.get('game')] || null;

  function starsHTML(n, size = '') {
    return `<span class="stars ${size}">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
  }

  // ---------- 1) 게임 고르기 ----------
  function renderHub() {
    history.replaceState(null, '', 'play.html');
    app().innerHTML = `
      <section class="play-hub">
        <div class="hub-head">
          <img src="assets/toca/hero.png" alt="" class="hub-mascot">
          <div class="bubble">어떤 놀이를 해볼까? 🎈</div>
        </div>
        <div class="game-grid">
          ${window.GAME_ORDER.map((id) => {
            const g = G[id];
            return `<button class="game-tile" style="--c:${g.color}" data-game="${id}">
              <span class="gt-icon">${g.icon}</span>
              <span class="gt-title">${g.title}</span>
              <span class="gt-desc">${g.desc}</span>
              ${starsHTML(K.bestStars(id), 'sm')}
            </button>`;
          }).join('')}
        </div>
      </section>`;
    app().querySelectorAll('[data-game]').forEach((b) => b.addEventListener('click', () => {
      K.sfx.tap();
      game = G[b.dataset.game];
      renderLevels();
    }));
  }

  // ---------- 2) 난이도 ----------
  function renderLevels() {
    history.replaceState(null, '', `play.html?game=${game.id}`);
    const saved = localStorage.getItem(`soi:play:level:${game.id}`) || game.levels[0].id;
    app().innerHTML = `
      <section class="level-screen" style="--c:${game.color}">
        <button class="back-link" id="to-hub">← 다른 놀이</button>
        <div class="level-card">
          <div class="lv-icon">${game.icon}</div>
          <h1 class="jua">${game.title}</h1>
          <p class="lv-desc">${game.desc} · ${ROUND}문제</p>
          ${starsHTML(K.bestStars(game.id))}
          ${game.levels.length > 1 ? `<div class="chips">${game.levels.map((l) =>
            `<button class="chip ${l.id === saved ? 'on' : ''}" data-lv="${l.id}">${l.label}</button>`).join('')}</div>` : ''}
          <button class="kbtn kbtn-primary kbtn-xl" id="go">시작! 🚀</button>
          ${['dictation', 'english'].includes(game.id) ? '<p class="lv-tip">🔊 소리를 켜고 들어보세요</p>' : ''}
        </div>
      </section>`;
    let level = game.levels.some((l) => l.id === saved) ? saved : game.levels[0].id;
    app().querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
      K.sfx.tap();
      level = b.dataset.lv;
      app().querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#to-hub').addEventListener('click', renderHub);
    $('#go').addEventListener('click', () => {
      localStorage.setItem(`soi:play:level:${game.id}`, level);
      startRound(level);
    });
  }

  // ---------- 3) 문제 풀기 ----------
  function startRound(level) {
    const seen = new Set();
    const qs = [];
    let guard = 0;
    while (qs.length < ROUND && guard++ < 200) {
      const q = game.make(level);
      const key = q.noteQ + q.answer;
      if (seen.has(key) && guard < 150) continue;
      seen.add(key);
      qs.push(q);
    }
    const st = { i: 0, correct: 0, combo: 0, maxCombo: 0, wrongs: [], level, qs, locked: false };
    renderQuestion(st);
  }

  function renderQuestion(st) {
    const q = st.qs[st.i];
    const dots = st.qs.map((_, i) => `<i class="${i < st.i ? (st.qs[i]._ok ? 'ok' : 'no') : i === st.i ? 'now' : ''}"></i>`).join('');
    app().innerHTML = `
      <section class="quiz-screen" style="--c:${game.color}">
        <div class="q-top">
          <button class="icon-btn" id="quit" aria-label="그만하기">✕</button>
          <div class="dots">${dots}</div>
          <div class="combo ${st.combo >= 2 ? 'show' : ''}">🔥 ${st.combo}</div>
        </div>
        <div class="q-card">
          <div class="q-num">${st.i + 1} / ${ROUND}</div>
          ${q.speak && !q.speak.onAnswer ? '<button class="speak-btn" id="speak" aria-label="다시 듣기">🔊</button>' : ''}
          <div class="q-prompt">${q.prompt}</div>
          ${q.visual ? `<div class="q-visual">${q.visual}</div>` : ''}
        </div>
        <div class="choices ${q.big ? 'big' : ''} n${q.choices.length}">
          ${q.choices.map((c) => `<button class="choice" data-v="${String(c).replace(/"/g, '&quot;')}">${c}</button>`).join('')}
        </div>
        <div class="q-mascot">
          <img src="assets/toca/hero.png" alt="">
          <div class="bubble" id="say">${st.i === 0 ? '할 수 있어! 💪' : '다음 문제!'}</div>
        </div>
      </section>`;

    const say = (t) => { const el = $('#say'); if (el) { el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } };
    if (q.speak && !q.speak.onAnswer) {
      setTimeout(() => K.speak(q.speak.text, q.speak.lang), 250);
      $('#speak').addEventListener('click', () => K.speak(q.speak.text, q.speak.lang, 0.7));
    }
    $('#quit').addEventListener('click', () => { if (confirm('그만할까요? 지금까지 푼 건 저장되지 않아요.')) renderLevels(); });

    app().querySelectorAll('.choice').forEach((btn) => btn.addEventListener('click', () => {
      if (st.locked) return;
      st.locked = true;
      const ok = btn.dataset.v === q.answer;
      q._ok = ok;
      if (ok) {
        st.correct++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo);
        btn.classList.add('right');
        (st.combo >= 3 ? K.sfx.combo : K.sfx.correct)();
        say(st.combo >= 3 ? `${st.combo}연속! 불꽃이야 🔥` : K.cheer());
      } else {
        st.combo = 0;
        btn.classList.add('wrong');
        app().querySelectorAll('.choice').forEach((b) => { if (b.dataset.v === q.answer) b.classList.add('right'); });
        K.sfx.wrong();
        say(K.comfort());
        const ch = q.choices.map(String);
        st.wrongs.push({ 학년: '초2', 과목: game.subject, 질문: q.noteQ, 보기1: ch[0] || '', 보기2: ch[1] || '', 보기3: ch[2] || '', 보기4: ch[3] || '', 정답: q.answer, 이미지: q.noteImg || '' });
      }
      if (q.speak && q.speak.onAnswer) K.speak(q.speak.text, q.speak.lang);
      setTimeout(() => {
        st.i++;
        st.locked = false;
        if (st.i >= ROUND) finish(st); else renderQuestion(st);
      }, ok ? 1000 : 1900);
    }));
  }

  // ---------- 4) 결과 ----------
  function finish(st) {
    const stars = st.correct === ROUND ? 3 : st.correct >= 8 ? 2 : st.correct >= 5 ? 1 : 0;
    const perfect = st.correct === ROUND;
    const earned = st.correct + (perfect ? PERFECT_BONUS : 0);
    const prevBest = K.bestStars(game.id);

    K.saveSession({ subject: game.subject, correct: st.correct, total: ROUND, wrongs: st.wrongs });
    K.addPoints(earned);
    K.setBestStars(game.id, stars);
    K.noteMeta({ perfect, maxCombo: st.maxCombo });
    const fresh = K.checkStickers();

    const msg = stars === 3 ? '완벽해! 별 3개 획득! 🎉' : stars === 2 ? '정말 잘했어! 👏' : stars === 1 ? '좋아, 조금만 더 해보자! 💪' : '괜찮아, 다시 하면 더 잘할 거야! 🌱';
    app().innerHTML = `
      <section class="result-screen" style="--c:${game.color}">
        <div class="result-card">
          <img src="assets/toca/hero.png" alt="" class="res-mascot">
          <div class="res-stars">${[1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</i>`).join('')}</div>
          <h1 class="jua">${msg}</h1>
          <div class="res-stats">
            <div><b>${st.correct}</b><span>/ ${ROUND} 정답</span></div>
            <div><b>+${earned}</b><span>포인트${perfect ? ' (만점 보너스!)' : ''}</span></div>
            <div><b>${st.maxCombo}</b><span>최고 콤보</span></div>
          </div>
          ${stars > prevBest ? '<div class="res-new">🏅 새 최고 기록!</div>' : ''}
          ${st.wrongs.length ? `<p class="res-note">틀린 ${st.wrongs.length}문제는 <a href="notes.html">오답노트</a>에 저장했어요</p>` : ''}
          <div class="res-btns">
            <button class="kbtn kbtn-primary" id="again">한 번 더! 🔁</button>
            <button class="kbtn" id="other">다른 놀이</button>
            <a class="kbtn" href="index.html">홈으로</a>
          </div>
        </div>
      </section>`;
    if (stars >= 2) { K.sfx.win(); K.confetti(stars === 3 ? 120 : 60); }
    $('#again').addEventListener('click', () => startRound(st.level));
    $('#other').addEventListener('click', renderHub);
    setTimeout(() => K.showStickerPopup(fresh), stars >= 2 ? 1400 : 600);
  }

  // ---------- 소리 켜기/끄기 ----------
  function initMute() {
    const b = $('#mute');
    if (!b) return;
    const paint = () => { b.textContent = K.isMuted() ? '🔇' : '🔈'; };
    paint();
    b.addEventListener('click', () => { K.setMuted(!K.isMuted()); paint(); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMute();
    if (game) renderLevels(); else renderHub();
  });
})();
