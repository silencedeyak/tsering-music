/* ==========================================================================
   MUSIC — Traditional Repertoire interactions (page-scoped)
   ========================================================================== */
(function () {
  'use strict';
  if (!document.body.classList.contains('page-music')) return;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const grid = $('.rep-grid');
  const cards = $$('.rep-card');
  const catBtns = $$('.rep-cat');
  const banner = $('.rep-banner');
  const player = $('.player');
  const audio = new Audio();
  audio.preload = 'metadata';

  const elPlay = $('.player__btn--main');
  const elPrev = $('.player__btn--prev');
  const elNext = $('.player__btn--next');
  const elClose = $('.player__close');
  const elTib = $('.player__tib');
  const elSub = $('.player__sub');
  const elTime = $('.player__time');
  const elProgress = $('.player__progress');

  const ICON_PLAY = '<svg viewBox="0 0 12 14"><path d="M1 1l10 6-10 6z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 12 14"><rect x="1" y="1" width="3.5" height="12"/><rect x="7.5" y="1" width="3.5" height="12"/></svg>';
  const ICON_PREV = '<svg viewBox="0 0 12 14"><path d="M1 1h2v12H1zM11 1v12L3 7z"/></svg>';
  const ICON_NEXT = '<svg viewBox="0 0 12 14"><path d="M9 1h2v12H9zM1 1l8 6-8 6z"/></svg>';
  if (elPrev) elPrev.innerHTML = ICON_PREV;
  if (elNext) elNext.innerHTML = ICON_NEXT;

  let active = null;          // currently selected .rep-card
  let filter = 'all';
  let visible = cards.slice();

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function updateTime() {
    const cur = fmt(audio.currentTime);
    const dur = fmt(audio.duration || Number(active && active.dataset.dur) || 0);
    if (elTime) elTime.textContent = cur + ' / ' + dur;
    if (elProgress) {
      const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      elProgress.style.width = pct + '%';
    }
  }

  function setState(playing) {
    cards.forEach((c) => c.classList.toggle('is-playing', Boolean(playing && c === active)));
    if (elPlay) elPlay.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
  }

  function select(card, autoplay) {
    if (card.classList.contains('is-archive')) return;
    const src = card.dataset.src;
    if (!src) return;
    const same = active === card;
    active = card;
    cards.forEach((c) => c.classList.toggle('is-current', c === card));
    if (player) player.classList.add('is-open');
    document.body.classList.add('player-open');
    if (elTib) elTib.textContent = card.dataset.tib || '';
    if (elSub) elSub.textContent = (card.dataset.roman || '') + (card.dataset.cat ? ' · ' + card.dataset.cat : '');
    if (elProgress) elProgress.style.width = '0%';

    if (!same || !audio.src || audio.src.indexOf(src) === -1) {
      audio.src = src;
      audio.load();
    }
    updateTime();
    if (autoplay !== false) {
      const p = audio.play();
      if (p && p.catch) p.catch(() => setState(false));
    }
  }

  function step(dir) {
    if (!visible.length) return;
    let i = active ? visible.indexOf(active) : -1;
    for (let k = 1; k <= visible.length; k++) {
      const cand = visible[(i + dir * k + visible.length * 2) % visible.length];
      if (!cand.classList.contains('is-archive')) { select(cand, true); return; }
    }
  }

  // Card click
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      if (card.classList.contains('is-archive')) return;
      select(card, true);
    });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  });

  // Audio events
  audio.addEventListener('play', () => setState(true));
  audio.addEventListener('pause', () => setState(false));
  audio.addEventListener('ended', () => { setState(false); step(1); });
  audio.addEventListener('timeupdate', updateTime);
  audio.addEventListener('loadedmetadata', () => {
    updateTime();
    if (active) {
      const dur = $('.rep-card__dur', active);
      if (dur && isFinite(audio.duration)) dur.textContent = fmt(audio.duration);
    }
  });

  // Controls
  if (elPlay) elPlay.addEventListener('click', () => {
    if (!active) return;
    if (audio.paused) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
    else audio.pause();
  });
  if (elPrev) elPrev.addEventListener('click', () => step(-1));
  if (elNext) elNext.addEventListener('click', () => step(1));
  if (elClose) elClose.addEventListener('click', () => {
    audio.pause();
    if (player) player.classList.remove('is-open');
    document.body.classList.remove('player-open');
    cards.forEach((c) => c.classList.remove('is-current', 'is-playing'));
    active = null;
  });
  if (elProgress) elProgress.addEventListener('click', (e) => {
    if (!audio.duration) return;
    const r = elProgress.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
  });

  // Keyboard: space to toggle when player open
  document.addEventListener('keydown', (e) => {
    if (!player || !player.classList.contains('is-open')) return;
    if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) {
      e.preventDefault();
      elPlay.click();
    }
  });

  // Category filtering + banner
  const CATS = {
    all: null,
    baxie: { cn: '巴谐', en: 'Baxie · Dance of Batang in the Kham Region', desc: '康区巴塘的舞蹈 — Traditional circle dances from Batang in the Kham region, pairing graceful footwork with sung refrain.', glyph: 'བ་ཤེད།' },
    le: { cn: '勒', en: 'Le · Songs of the Amdo Tibetan Region', desc: '安多藏区的歌 — Lyric songs of the Amdo grasslands, long-breathed melodies shaped by pastoral life.', glyph: 'གླུ།' },
    layi: { cn: '拉伊', en: 'Layi · Love Songs of the Tibetan Regions', desc: '藏区的情歌 — Pastoral love songs sung across open valleys, noted for their vivid imagery and ornamented phrasing.', glyph: 'ལ་གཞས།' },
    zairuo: { cn: '再柔', en: 'Zairuo · Sung Performance Pieces', desc: '表演唱 — Narrative performance songs combining singing, gesture and theatrical expression.', glyph: 'ཞབས་བྲོ།' },
    duixie: { cn: '堆谐', en: 'Duixie · Dranyen Dance of the Tibetan Regions', desc: '藏地区的扎年舞蹈 — Lively dance accompaniment built on the Tibetan dranyen lute, with rhythmic stepping.', glyph: 'སྟོད་གཞས།' },
    nangma: { cn: '囊吗', en: 'Nangma · Lhasa Banquet Music', desc: '拉萨的宴席曲 — Refined ensemble music for Lhasa banquets and festivals, featuring polished instrumental interludes.', glyph: 'ནང་མ་།' },
    gongbuxie: { cn: '贡布谐', en: 'Gongbu Xie · Dance of the Gongbu Region', desc: '贡布地区的舞蹈 — Distinctive regional dances of Gongbu (Nyingchi), marked by bold rhythms and communal dancing.', glyph: 'ཀོང་པོ།' },
    donglan: { cn: '东兰', en: 'Donglan · Amdo Dranyen Sung Accompaniment', desc: '安多扎年弹唱 — Amdo ballad singing accompanied on the dranyen, weaving spoken narrative into song.', glyph: 'རྡུང་ལེན།' },
    rexxie: { cn: '热谐', en: 'Rexie · Dance of the Reba People', desc: '热巴人跳的舞蹈 — Energetic dances of the travelling Reba performers, famed for acrobatic vigour and drum-driven rhythm.', glyph: 'རེ་བ།' }
  };

  function renderBanner(key) {
    if (!banner) return;
    const c = CATS[key];
    if (!c) {
      banner.innerHTML = '<span class="rep-banner__glyph tibetan">གཞས།</span>' +
        '<div><div class="rep-banner__name">The Traditional Repertoire <span class="rep-banner__cn hanzi">藏族传统民间歌舞</span></div>' +
        '<p class="rep-banner__desc">Fifteen field recordings from Tsering’s documentation of Tibetan song and dance, arranged by the nine traditional categories in his catalogue. Select any piece to listen.</p></div>';
      return;
    }
    banner.innerHTML = '<span class="rep-banner__glyph tibetan">' + c.glyph + '</span>' +
      '<div><div class="rep-banner__name">' + c.en + ' <span class="rep-banner__cn hanzi">' + c.cn + '</span></div>' +
      '<p class="rep-banner__desc">' + c.desc + '</p></div>';
  }

  function setFilter(key) {
    filter = key;
    catBtns.forEach((b) => {
      const on = b.dataset.cat === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    visible = [];
    cards.forEach((c) => {
      const show = key === 'all' || c.dataset.group === key;
      c.classList.toggle('is-hidden', !show);
      if (show) visible.push(c);
    });
    renderBanner(key);
  }

  catBtns.forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.cat)));
  renderBanner('all');
})();
