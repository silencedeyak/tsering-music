/* ==========================================================================
   TSERING MUSIC — Interaction layer (optimized 2026)
   ========================================================================== */
(function () {
  'use strict';

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Split heading into words (keeps inline tags like <em> intact) ---------- */
  function splitWords() {
    let n = 0;
    function wrapText(node, parent) {
      const parts = node.nodeValue.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach((p) => {
        if (p === '') return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        const w = document.createElement('span');
        w.className = 'word';
        w.style.transitionDelay = (n * 0.055).toFixed(3) + 's';
        const inner = document.createElement('span');
        inner.textContent = p;
        w.appendChild(inner);
        frag.appendChild(w);
        n++;
      });
      parent.replaceChild(frag, node);
    }
    function walk(node) {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) { if (child.nodeValue.trim()) wrapText(child, node); }
        else if (child.nodeType === 1) { walk(child); }
      });
    }
    $$('.js-split').forEach((el) => { n = 0; walk(el); });
  }

  /* ---------- Scroll progress + sticky nav + back-to-top ---------- */
  function scrollFx() {
    const bar = $('.progress__bar');
    const nav = $('.nav');
    const top = $('.to-top');
    let raf = null;

    function update() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      if (nav) nav.classList.toggle('is-stuck', y > 60);
      if (top) top.classList.toggle('is-shown', y > 520);
      raf = null;
    }
    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    if (top) top.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    update();
  }

  /* ---------- Reveal on scroll ---------- */
  function reveals() {
    const items = $$('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const d = parseFloat(e.target.dataset.delay || 0);
          setTimeout(() => e.target.classList.add('is-in'), reduce ? 0 : d);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    items.forEach((i) => io.observe(i));
  }

  /* ---------- Cursor spotlight on cards ---------- */
  function spotlight() {
    if (reduce || window.matchMedia('(hover: none)').matches) return;
    $$('.card, .pillar').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
      }, { passive: true });
    });
  }

  /* ---------- Hero parallax ---------- */
  function parallax() {
    const bg = $('.hero__bg');
    if (!bg || reduce) return;
    let raf = null;
    window.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.4) {
          bg.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(2) + 'px,0) scale(' + (1 + y * 0.00016).toFixed(4) + ')';
        }
        raf = null;
      });
    }, { passive: true });
  }

  /* ---------- Counters ---------- */
  function counters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      if (reduce) { el.textContent = Math.round(target).toLocaleString(); return; }
      const dur = 1600;
      const t0 = performance.now();
      function step(t) {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.5 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Mobile drawer (keyboard-safe, inert when closed) ---------- */
  function drawer() {
    const btn = $('.burger');
    const panel = $('.drawer');
    if (!btn || !panel) return;

    function setOpen(open) {
      panel.classList.toggle('is-open', open);
      btn.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.setAttribute('aria-hidden', String(!open));
      if (open) panel.removeAttribute('inert');
      else panel.setAttribute('inert', '');
      if (open) {
        const first = panel.querySelector('a');
        if (first) first.focus();
      } else {
        btn.focus();
      }
    }

    btn.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
    panel.addEventListener('click', (e) => {
      if (e.target.closest('a') && panel.classList.contains('is-open')) setOpen(false);
    });
    window.addEventListener('keydown', (e) => {
      if (!panel.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key === 'Tab') {
        const links = $$('a', panel);
        if (!links.length) return;
        const first = links[0], last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Discography filters ---------- */
  function filters() {
    const btns = $$('.filter');
    if (!btns.length) return;
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        btns.forEach((x) => { x.classList.remove('is-active'); x.removeAttribute('aria-pressed'); });
        b.classList.add('is-active');
        b.setAttribute('aria-pressed', 'true');
        const f = b.dataset.filter;
        $$('.track').forEach((t) => t.classList.toggle('is-hidden', !(f === 'all' || t.dataset.cat === f)));
      });
    });
    btns.forEach((b, i) => { if (i === 0) b.setAttribute('aria-pressed', 'true'); else b.setAttribute('aria-pressed', 'false'); });
  }

  /* ---------- Lightbox (focus trap, prev/next, keyboard) ---------- */
  function lightbox() {
    const box = $('.lightbox');
    if (!box) return;
    const img = box.querySelector('img');
    const cap = box.querySelector('.lightbox__cap');
    const close = box.querySelector('.lightbox__close');
    const prev = box.querySelector('.lightbox__nav--prev');
    const next = box.querySelector('.lightbox__nav--next');
    const shots = $$('.shot');
    let idx = 0;
    let lastFocus = null;

    function show(i) {
      idx = (i + shots.length) % shots.length;
      const s = shots[idx];
      const source = s.dataset.full || (s.querySelector('img') || {}).src;
      img.src = source;
      img.alt = (s.querySelector('img') || {}).alt || '';
      cap.textContent = s.dataset.caption || '';
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      box.classList.add('is-open');
      box.removeAttribute('aria-hidden');
      document.body.style.overflow = 'hidden';
      close.focus();
    }
    function shut() {
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    shots.forEach((s, i) => s.addEventListener('click', () => open(i)));
    close.addEventListener('click', shut);
    if (prev) prev.addEventListener('click', () => show(idx - 1));
    if (next) next.addEventListener('click', () => show(idx + 1));
    box.addEventListener('click', (e) => { if (e.target === box) shut(); });
    window.addEventListener('keydown', (e) => {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') shut();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') {
        const focusables = $$('button', box);
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Contact form: validation + real delivery ---------- */
  function form() {
    const f = $('.js-form');
    if (!f) return;

    // Set FORM_ENDPOINT (e.g. https://formspree.io/f/XXXXXXXX) for server-side delivery.
    // Without an endpoint the form opens the visitor's mail client with a pre-filled message.
    const FORM_ENDPOINT = '';
    const CONTACT_EMAIL = 'contact@tseringmusic.eu';
    const status = $('#form-status') || $('.form__ok');

    function setError(name, msg) {
      const input = f.elements[name];
      const err = $('#err-' + name);
      if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
      return !msg;
    }

    f.addEventListener('input', (e) => {
      if (e.target.name && e.target.getAttribute('aria-invalid') === 'true') setError(e.target.name, '');
    });

    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (status) { status.classList.remove('is-shown'); status.textContent = ''; }

      const name = (f.elements.name.value || '').trim();
      const email = (f.elements.email.value || '').trim();
      const phone = (f.elements.phone ? f.elements.phone.value : '').trim();
      const message = (f.elements.message.value || '').trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      let ok = true;
      ok = setError('name', name ? '' : 'Please enter your name.') && ok;
      ok = setError('email', emailOk ? '' : 'Please enter a valid email address.') && ok;
      ok = setError('message', message.length >= 10 ? '' : 'Please write at least 10 characters.') && ok;
      if (!ok) {
        const firstBad = f.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        return;
      }

      const submitBtn = f.querySelector('button[type="submit"]');
      const label = submitBtn && submitBtn.querySelector('.btn__label');
      const original = label ? label.textContent : '';
      if (label) label.textContent = 'Sending…';
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (FORM_ENDPOINT) {
          const res = await fetch(FORM_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ name, email, phone, message, _subject: 'Tsering Music — Website enquiry' })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          f.reset();
          if (status) { status.textContent = 'Thank you — your message has been received. We will be in touch soon.'; status.classList.add('is-shown'); }
        } else {
          const subject = encodeURIComponent('Tsering Music — enquiry from ' + name);
          const body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + (phone ? '\nPhone: ' + phone : '') + '\n\n' + message);
          f.reset();
          if (status) { status.textContent = 'Your email app is opening with your message ready to send to ' + CONTACT_EMAIL + '.'; status.classList.add('is-shown'); }
          window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;
        }
      } catch (err) {
        if (status) { status.textContent = 'Sorry, sending failed. Please try again or write directly to ' + CONTACT_EMAIL + '.'; status.classList.add('is-shown'); }
      } finally {
        if (label) label.textContent = original;
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  /* ---------- Equalizer bars ---------- */
  function eq() {
    $$('.eq').forEach((el) => {
      const n = parseInt(el.dataset.bars || 5, 10);
      let html = '';
      for (let i = 0; i < n; i++) {
        html += '<i style="animation-delay:' + (i * 0.13).toFixed(2) + 's;animation-duration:' + (0.9 + (i % 3) * 0.22).toFixed(2) + 's"></i>';
      }
      el.innerHTML = html;
    });
  }

  /* ---------- Track click: honest jump to enquiries (no fake audio) ---------- */
  function tracks() {
    const target = $('#listen') || $('a[href="contact.html"]');
    $$('.track').forEach((t) => {
      t.setAttribute('tabindex', '0');
      t.setAttribute('role', 'link');
      t.setAttribute('aria-label', (t.querySelector('.track__title') || {}).textContent + ' — enquire about recordings');
      const go = () => {
        if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      };
      t.addEventListener('click', go);
      t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* ---------- Drag / keyboard horizontal timeline ---------- */
  function timelineDrag() {
    const el = $('.timeline');
    if (!el) return;
    let down = false, startX = 0, startLeft = 0, moved = false;
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // native touch scrolling is better
      down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft;
      el.style.cursor = 'grabbing';
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      el.scrollLeft = startLeft - dx;
    });
    const stop = () => { down = false; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', 'Musical milestones timeline — scroll horizontally');
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); el.scrollBy({ left: 260, behavior: 'smooth' }); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); el.scrollBy({ left: -260, behavior: 'smooth' }); }
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    splitWords();
    eq();
    // No artificial preloader — mark ready immediately so animations play and content is never blocked.
    requestAnimationFrame(() => document.documentElement.classList.add('is-loaded', 'is-ready'));
    scrollFx();
    drawer();
    reveals();
    spotlight();
    parallax();
    counters();
    filters();
    lightbox();
    form();
    tracks();
    timelineDrag();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
