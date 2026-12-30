/* ==========================================================================
   RESEARCH PAGE — Deep motion & interaction (2026-12-30)
   ========================================================================== */
(function () {
  'use strict';
  if (!document.body.classList.contains('page-research')) return;

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Hero golden dust canvas ---------- */
  function dust() {
    const canvas = $('.research-dust');
    if (!canvas || reduce) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, motes = [], raf = null, visible = true;

    function size() {
      const r = canvas.getBoundingClientRect();
      w = canvas.width = Math.max(1, Math.floor(r.width));
      h = canvas.height = Math.max(1, Math.floor(r.height));
      const count = Math.min(70, Math.floor(w / 18));
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.5 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.08 - Math.random() * 0.22,
        a: 0.12 + Math.random() * 0.45,
        p: Math.random() * Math.PI * 2
      }));
    }
    function frame(t) {
      if (!visible) { raf = null; return; }
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx; m.y += m.vy;
        if (m.y < -6) { m.y = h + 6; m.x = Math.random() * w; }
        if (m.x < -6) m.x = w + 6; else if (m.x > w + 6) m.x = -6;
        const tw = 0.65 + 0.35 * Math.sin(t * 0.0012 + m.p);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239,215,154,' + (m.a * tw).toFixed(3) + ')';
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', size, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      }, { threshold: 0 }).observe(canvas);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 2. Hero Tibetan glyph parallax ---------- */
  function heroParallax() {
    const g = $('.research-hero__glyph');
    if (!g || reduce) return;
    let raf = null;
    window.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.4) {
          g.style.transform = 'translate3d(0,' + (y * 0.14).toFixed(1) + 'px,0) rotate(' + (y * 0.008).toFixed(2) + 'deg)';
        }
        raf = null;
      });
    }, { passive: true });
  }

  /* ---------- 3. Sticky chapter bar ---------- */
  function chapterBar() {
    const bar = $('.chapter-bar');
    if (!bar) return;
    const links = $$('.chapter-bar__link', bar);
    const fill = $('.chapter-bar__progress', bar);
    const sections = links.map((l) => document.getElementById(l.dataset.for)).filter(Boolean);
    if (!sections.length) return;

    function setActive(id) {
      links.forEach((l) => l.classList.toggle('is-active', l.dataset.for === id));
      const link = links.find((l) => l.dataset.for === id);
      if (link && bar.scrollWidth > bar.clientWidth) {
        const left = link.offsetLeft - bar.clientWidth / 2 + link.offsetWidth / 2;
        bar.querySelector('.chapter-bar__inner').scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    function progress() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (fill) fill.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
      let cur = sections[0].id;
      const probe = window.innerHeight * 0.32;
      for (const s of sections) { if (s.getBoundingClientRect().top <= probe) cur = s.id; }
      setActive(cur);
    }
    let raf = null;
    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(() => { progress(); raf = null; });
    }, { passive: true });
    progress();
    links.forEach((l) => l.addEventListener('click', (e) => {
      const target = document.getElementById(l.dataset.for);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }));
  }

  /* ---------- 4. Catalogue: distribution chart + filters + live sum ---------- */
  function catalogue() {
    const rows = $$('.ledger__row:not(.ledger__row--total)');
    const total = $('.ledger__row--total .ledger__count');
    const chart = $('.cat-chart');
    const filters = $$('.cat-filters__btn');
    const sumEl = $('.ledger__sum-num');
    if (!rows.length) return;

    const data = rows.map((r) => ({
      el: r,
      count: parseInt(r.querySelector('.ledger__count').textContent, 10) || 0,
      cat: r.dataset.cat || 'other',
      label: r.querySelector('.ledger__cn').textContent.trim()
    }));
    const max = Math.max.apply(null, data.map((d) => d.count));
    data.forEach((d) => d.el.style.setProperty('--pct', ((d.count / max) * 100).toFixed(1) + '%'));

    // Build distribution chart
    let chartLaunched = false;
    if (chart && !reduce) {
      const holder = $('.cat-chart__bars');
      if (holder) {
        data.forEach((d, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cat-chart__col';
          btn.dataset.idx = i;
          btn.setAttribute('aria-label', d.label + ': ' + d.count + ' works');
          btn.style.setProperty('--h', ((d.count / max) * 92).toFixed(1) + '%');
          btn.style.transitionDelay = (i * 0.045).toFixed(2) + 's';
          btn.innerHTML = '<span class="cat-chart__val">' + d.count + '</span><span class="cat-chart__bar" style="transition-delay:' + (i * 0.045).toFixed(2) + 's"></span><span class="cat-chart__lbl">' + d.label + '</span>';
          btn.addEventListener('mouseenter', () => { d.el.classList.add('is-highlight'); btn.classList.add('is-active'); });
          btn.addEventListener('mouseleave', () => { d.el.classList.remove('is-highlight'); btn.classList.remove('is-active'); });
          btn.addEventListener('click', () => {
            setFilter('all');
            d.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
            d.el.classList.add('is-highlight');
            setTimeout(() => d.el.classList.remove('is-highlight'), 1800);
          });
          holder.appendChild(btn);
        });
        if ('IntersectionObserver' in window) {
          new IntersectionObserver((es) => {
            if (es[0].isIntersecting && !chartLaunched) { chart.classList.add('is-in'); chartLaunched = true; }
          }, { threshold: 0.25 }).observe(chart);
        } else chart.classList.add('is-in');
      }
    }

    function setFilter(cat) {
      filters.forEach((b) => {
        const on = b.dataset.cat === cat;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      let sum = 0;
      data.forEach((d) => {
        const show = cat === 'all' || d.cat === cat;
        d.el.classList.toggle('is-filtered-out', !show);
        if (show) sum += d.count;
      });
      if (sumEl) sumEl.textContent = sum.toLocaleString();
      if (total) total.textContent = sum.toLocaleString();
    }
    filters.forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.cat)));
    setFilter('all');
    window.__researchSetFilter = setFilter;
  }

  /* ---------- 5. Family cards: tilt + jump-to-catalogue ---------- */
  function tilt(selector) {
    if (reduce || window.matchMedia('(hover: none)').matches) return;
    $$(selector).forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', (-ny * 5).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (nx * 5).toFixed(2) + 'deg');
        el.style.setProperty('--mx', ((nx + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((ny + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--gx', (nx * 14).toFixed(1) + 'px');
        el.style.setProperty('--gy', (ny * 10).toFixed(1) + 'px');
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--gx', '0px'); el.style.setProperty('--gy', '0px');
      });
    });
    $$('.family').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      }, { passive: true });
    });
  }

  function familyJump() {
    $$('.family__jump').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        if (window.__researchSetFilter) window.__researchSetFilter(cat);
        const target = $('#catalogue');
        if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- 6. 17-stage narrative arc player (authentic Hua'er verses) ---------- */
  const STAGES = [
    ['赞美','Praise','远看黄河是一条线，近看黄河是海沿；\n远看尕妹是黄金莲，近看尕妹是牡丹。',"Distant, the Yellow River is a thread; up close, a sea's edge — so the beloved grows more radiant the nearer one comes."],
    ['爱慕','Admiration','圆不过月亮方不过斗，十三省好不过肃州；\n麻不过花椒辣不过酒，甜不过尕妹的舌头。',"Parallel comparisons build desire: nothing is sweeter than the beloved's words."],
    ['试探','Testing','十丛牡丹九丛开，这一丛阿们者不开；\n心肠又好嘴又乖，我跟前阿们者不来。',"Nine of ten peonies bloom — why not this one? A playful test of affection."],
    ['追求','Pursuit','南山寺哈谁修了，众百姓求了个雨了；\n娘老子哈都丢了，到如今丢不哈你了。',"Everything else may be given up, but not you — the pledge of pursuit."],
    ['抒怨','Complaint','进了园子拔白菜，心昏者拔了个刺杆；\n不吃炒面背皮袋，空名声背了个落怜。',"A mistaken harvest and an empty reputation: the voice of frustrated longing."],
    ['热恋','Ardour','麦穗儿黄了是手不要逗，手逗是麦穗儿淌哩；\n娘家里接来的你不要走，你走是阿哥们想哩。',"Do not touch the ripening wheat; do not leave — the lover will pine."],
    ['约会','Tryst','尕脸脑想成个黄钱马，尕身子想成个泪蜡；\n言下的日子说下的话，尕心里牢牢的记下。',"The appointed day and the words spoken are held fast in the heart."],
    ['欢会','Reunion','白马上骑的是薛仁贵，箭射了张口的雁了；\n头枕上胳膊者嘴对嘴，阳世上错事干哈了。',"A historical allusion gives way to the intimacy of union."],
    ['盟誓','Vow','兰州城里的九街道，沿街的空处里过来；\n刀子拿来者心豁开，维人的真心哈看来。',"Open the heart with a blade so the sincerity of love may be seen."],
    ['别情','Parting','千层牡丹的石榴花，刺梅花把我的手扎；\n千恩万思的丢不下，昧上个黑心了走里。',"The thorn wounds the hand; a thousand memories will not let go."],
    ['离愁','Sorrow','白马上驮的是柏刺香，黑马上驮的是麝香；\n尕妹哈丢的者家里想，阿哥在千里的路上。',"She is left at home thinking; he is a thousand li on the road."],
    ['等苦','Waiting','高高山上的牡丹花，黑头发变成了白头发；\n人家阿哥们两三遍，你阿们者不看个我。',"Black hair turns white on the high mountain while the beloved does not come."],
    ['疑忌','Doubt','兰州城上来的操练兵，不知道骑兵嘛步兵；\n尕妹子揣的是五花心，不知道假心嘛真心。',"Cavalry or infantry? False heart or true? The uncertainty of doubt."],
    ['情变','Change','称下的羊毛捻下的线，一条吧一条的断了；\n维下的朋友是三天半，一天吧一天的淡了。',"The spun thread snaps strand by strand; affection thins day by day."],
    ['背弃','Betrayal','上山者打了个白额虎，下山者打青狼哩；\n说下的好听闪下的苦，死了时告阴状哩。',"Sweet promises, bitter abandonment — a complaint carried even beyond death."],
    ['劝慰','Consolation','清茶哈嫑喝了奶茶哈喝，渴死是凉水哈嫑喝；\n有什么冤枉了阿哥哈说，亏死是旁人哈嫑说。',"Drink milk tea, not cold water; tell your grief to the one who loves you."],
    ['感悟','Reflection','大河滩里的白杨树，顶天吧立地的柱子；\n长下的大者没媳妇，枉吃了几年的肚子。',"The tall poplar stands unpaired — a wry, philosophical closing reflection."]
  ];

  function arc() {
    const items = $$('.arc__item');
    const play = $('.arc-play');
    const fill = $('.arc-progress__fill');
    const numEl = $('.arc-stage__num');
    const nameEl = $('.arc-stage__name');
    const enEl = $('.arc-stage__en');
    const verseEl = $('.arc-stage__verse');
    const glossEl = $('.arc-stage__gloss');
    if (!items.length || !verseEl) return;

    let idx = 0, timer = null;
    function render(i) {
      idx = (i + STAGES.length) % STAGES.length;
      const [cn, en, verse, gloss] = STAGES[idx];
      items.forEach((it, k) => {
        it.classList.toggle('is-active', k === idx);
        it.classList.toggle('is-done', k < idx);
        it.setAttribute('aria-pressed', String(k === idx));
      });
      if (fill) fill.style.width = (((idx + 1) / STAGES.length) * 100).toFixed(1) + '%';
      const swap = () => {
        if (numEl) numEl.textContent = String(idx + 1).padStart(2, '0');
        if (nameEl) nameEl.textContent = cn;
        if (enEl) enEl.textContent = en;
        verseEl.textContent = verse;
        if (glossEl) glossEl.textContent = gloss;
        verseEl.classList.remove('is-swap');
      };
      if (reduce) { swap(); return; }
      verseEl.classList.add('is-swap');
      setTimeout(swap, 170);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (play) { play.classList.remove('is-playing'); play.querySelector('.arc-play__ico').textContent = '▶'; }
    }
    function start() {
      stop();
      if (play) { play.classList.add('is-playing'); play.querySelector('.arc-play__ico').textContent = '❚❚'; }
      render(idx === STAGES.length - 1 ? 0 : idx);
      timer = setInterval(() => {
        if (idx >= STAGES.length - 1) { stop(); return; }
        render(idx + 1);
      }, 2600);
    }
    items.forEach((it, k) => it.addEventListener('click', () => { stop(); render(k); }));
    if (play) play.addEventListener('click', () => timer ? stop() : start());
    render(0);
  }

  /* ---------- 7. Comparative study tabs ---------- */
  function compareTabs() {
    const btns = $$('.cmp-tabs__btn');
    const panels = $$('.cmp-panel');
    if (!btns.length || !panels.length) return;
    function activate(key) {
      btns.forEach((b) => {
        const on = b.dataset.tab === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.tab === key));
    }
    btns.forEach((b) => b.addEventListener('click', () => activate(b.dataset.tab)));
    activate(btns[0].dataset.tab);
  }

  /* ---------- 8. Section rules reveal ---------- */
  function rules() {
    const els = $$('.section-rule');
    if (!els.length || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.3 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Boot ---------- */
  function boot() {
    dust();
    heroParallax();
    chapterBar();
    catalogue();
    tilt('.family, .doc');
    familyJump();
    arc();
    compareTabs();
    rules();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
