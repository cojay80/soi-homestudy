// js/home.js — 아이용 홈 (인사/미션/놀이 타일/문제집/스티커 도감)
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const K = () => window.Kid;

  function showMessage(text, type = 'info') {
    const el = $('home-msg');
    if (!el) return;
    el.textContent = text;
    el.className = `kmsg ${type}`;
    setTimeout(() => { if (el.textContent === text) { el.textContent = ''; el.className = 'kmsg'; } }, 3000);
  }

  // ---------- 인사 / 요약 ----------
  function renderHero() {
    const k = K();
    $('user-display-name').textContent = k.displayName();
    $('hero-greet').textContent = `${k.greeting()} 👋`;
    $('streak').textContent = k.streak();
    $('total-points').textContent = k.points().toLocaleString();
    $('today-correct').textContent = k.today().correct;
    const s = k.streak();
    const lines = s >= 3 ? [`${s}일 연속이야! 대단해 🔥`, '오늘도 불꽃 이어가자!'] : ['오늘 미션 같이 하자!', '구구단 한 판 어때?', '받아쓰기 들어볼래? 🔊', '스티커 모으러 가자!'];
    $('hero-bubble').textContent = k.pick(lines);
  }

  // ---------- 미션 ----------
  function renderMissions() {
    const k = K();
    const m = k.missions();
    $('mission-bonus').textContent = k.MISSION_BONUS;
    $('mission-list').innerHTML = m.list.map((x) => `
      <li class="${x.done ? 'done' : ''}">
        <span class="m-icon">${x.done ? '✔️' : x.icon}</span>
        <span class="m-text">${x.text}</span>
        <span class="m-bar"><i style="width:${(x.now / x.goal) * 100}%"></i></span>
        <span class="m-count">${x.now}/${x.goal}</span>
      </li>`).join('');
    $('mission-claim').hidden = !(m.allDone && !m.claimed);
    $('mission-done').hidden = !m.claimed;
  }

  function initMissionClaim() {
    $('mission-claim').addEventListener('click', () => {
      const k = K();
      if (k.claimMission()) {
        k.sfx.win();
        k.confetti(100);
        renderMissions();
        renderHero();
        setTimeout(() => k.showStickerPopup(k.checkStickers()), 900);
      }
    });
  }

  // ---------- 놀이 타일 ----------
  function renderGames() {
    const k = K();
    $('home-games').innerHTML = window.GAME_ORDER.map((id) => {
      const g = window.GAMES[id];
      const s = k.bestStars(id);
      return `<a class="game-tile" style="--c:${g.color}" href="play.html?game=${id}">
        <span class="gt-icon">${g.icon}</span>
        <span class="gt-title">${g.title}</span>
        <span class="gt-desc">${g.desc}</span>
        <span class="stars sm">${[1, 2, 3].map((i) => `<i class="${i <= s ? 'on' : ''}">★</i>`).join('')}</span>
      </a>`;
    }).join('');
  }

  // ---------- 스티커 도감 ----------
  function renderStickers() {
    const list = K().stickers();
    $('sticker-count').textContent = list.filter((s) => s.got).length;
    $('sticker-total').textContent = list.length;
    $('sticker-grid').innerHTML = list.map((s) => `
      <div class="sticker ${s.got ? 'got' : ''}" title="${s.desc}">
        <span class="st-emoji">${s.got ? s.emoji : '?'}</span>
        <span class="st-name">${s.got ? s.name : '???'}</span>
        <span class="st-desc">${s.desc}</span>
      </div>`).join('');
  }

  // ---------- 문제집(구글시트) 빠른 시작 ----------
  async function initQuickStart() {
    const gSel = $('sel-grade');
    const sSel = $('sel-subject');
    try {
      const text = await window.API.problems();
      const lines = String(text).replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim());
      if (lines.length) {
        const head = lines[0];
        const delim = (head.match(/\t/g) || []).length >= (head.match(/,/g) || []).length ? '\t' : ',';
        const H = head.split(delim).map((h) => h.trim().toLowerCase());
        const gi = H.findIndex((h) => ['학년', 'grade'].includes(h));
        const si = H.findIndex((h) => ['과목', 'subject'].includes(h));
        if (gi >= 0 && si >= 0) {
          const byGrade = new Map();
          lines.slice(1).forEach((l) => {
            const c = l.split(delim);
            const g = (c[gi] || '').trim(), s = (c[si] || '').trim();
            if (!g || !s) return;
            if (!byGrade.has(g)) byGrade.set(g, new Set());
            byGrade.get(g).add(s);
          });
          const grades = [...byGrade.keys()].sort((a, b) => a.localeCompare(b, 'ko'));
          gSel.innerHTML = '<option value="">학년 선택</option>' + grades.map((g) => `<option>${g}</option>`).join('');
          const fill = (g) => {
            const subs = [...(byGrade.get(g) || [])].sort((a, b) => a.localeCompare(b, 'ko'));
            sSel.innerHTML = '<option value="">과목 선택</option>' + subs.map((s) => `<option>${s}</option>`).join('');
          };
          gSel.addEventListener('change', () => { fill(gSel.value); localStorage.setItem('selectedGrade', gSel.value); localStorage.setItem('selectedSubject', ''); });
          sSel.addEventListener('change', () => localStorage.setItem('selectedSubject', sSel.value));
          const pg = localStorage.getItem('selectedGrade') || (grades.includes('초2') ? '초2' : '');
          if (pg && grades.includes(pg)) {
            gSel.value = pg; fill(pg);
            const ps = localStorage.getItem('selectedSubject');
            if (ps) sSel.value = ps;
          }
        }
      }
    } catch (e) {
      console.error('[home] 문제집 불러오기 실패:', e);
      showMessage('문제집을 불러오지 못했어요. 놀이학습은 바로 할 수 있어요!', 'error');
    }

    $('btn-start').addEventListener('click', () => {
      if (!gSel.value || !sSel.value) return showMessage('학년과 과목을 골라 주세요.', 'warning');
      localStorage.setItem('selectedGrade', gSel.value);
      localStorage.setItem('selectedSubject', sSel.value);
      localStorage.setItem('selectedCount', '10');
      localStorage.setItem('selectedTimer', '0');
      localStorage.removeItem('isReviewMode');
      location.href = 'quiz.html';
    });

    $('btn-review').addEventListener('click', () => {
      const u = localStorage.getItem('currentUser') || 'soi';
      let sd = {};
      try { sd = JSON.parse(localStorage.getItem('studyData') || '{}'); } catch {}
      const wrongs = (sd[u] && sd[u].incorrect) || [];
      if (!wrongs.length) return showMessage('복습할 오답이 없어요. 최고야! 🎉', 'info');
      localStorage.setItem('isReviewMode', 'true');
      localStorage.setItem('reviewProblems', JSON.stringify(wrongs));
      location.href = 'quiz.html';
    });
  }

  function renderAll() {
    renderHero();
    renderMissions();
    renderGames();
    renderStickers();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderAll();
    initMissionClaim();
    initQuickStart();
    window.addEventListener('points:changed', renderHero);
    // 놀이 후 뒤로가기(bfcache)로 돌아와도 최신 상태로
    window.addEventListener('pageshow', (e) => { if (e.persisted) renderAll(); });
  });
})();
