/* =========================================================
   Prodtt Cartt — script.js
   Motor propio de scroll (rAF) + anime.js 3.2.2 opcional.
   Si anime.js no carga, todo funciona con CSS / valores finales.
   ========================================================= */
(function () {
  'use strict';

  /* ---- Único lugar con el número de WhatsApp (con lada país, sin +) ---- */
  const WHATSAPP_NUMBER = '526464700136';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const smooth = t => t * t * (3 - 2 * t);
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const hasAnime = () => typeof window.anime === 'function';
  const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

  /* =========================================================
     WhatsApp
     ========================================================= */
  function waLink(msg) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
  }
  $$('[data-wa]').forEach(a => {
    if (!WHATSAPP_NUMBER) { a.hidden = true; return; }
    a.href = waLink(a.dataset.waMsg || 'Hola, quiero cotizar cartuchos para mi impresora.');
    a.target = '_blank';
    a.rel = 'noopener';
  });
  if (!WHATSAPP_NUMBER) { const f = $('#wa-float'); if (f) f.classList.add('hidden'); }

  /* =========================================================
     Cargador
     ========================================================= */
  const loader = $('#loader');
  const ldn = $('#ld-n');
  let loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    root.classList.remove('loading');
    root.classList.add('hero-ready');
    if (loader) {
      loader.classList.add('out');
      setTimeout(() => loader.classList.add('gone'), 700);
    }
  }
  (function runLoader() {
    if (!loader) { finishLoader(); return; }
    if (hasAnime() && !reduced) {
      try {
        loader.classList.add('anime');
        window.anime({
          targets: '.ld-dot', scale: [0, 1], duration: 900,
          delay: window.anime.stagger(80, { start: 700 }), easing: 'easeOutElastic(1, .6)'
        });
      } catch (e) { loader.classList.remove('anime'); }
    }
    const t0 = performance.now();
    (function tick(now) {
      const t = clamp((now - t0) / 1750, 0, 1);
      if (ldn) ldn.textContent = String(Math.round(t * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(finishLoader, reduced ? 300 : 1900);
    setTimeout(finishLoader, 2300);
  })();

  /* =========================================================
     Revelado (IntersectionObserver + respaldo por geometría)
     ========================================================= */
  const revealEls = $$('[data-reveal]');
  function revealAll() { revealEls.forEach(e => e.classList.add('in')); }
  function geoReveal() {
    const vh = window.innerHeight;
    const atEnd = window.scrollY + vh >= document.documentElement.scrollHeight - 40;
    revealEls.forEach(e => {
      if (e.classList.contains('in')) return;
      if (atEnd || e.getBoundingClientRect().top < vh * 0.92) e.classList.add('in');
    });
  }
  if (reduced || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const rio = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(e => rio.observe(e));
  }
  setTimeout(geoReveal, 2000);
  setTimeout(geoReveal, 4000);

  /* =========================================================
     Motor de scroll
     ========================================================= */
  if (!reduced) root.classList.add('scrub-on');
  const scrubs = $$('[data-scrub]');
  const parallaxEls = $$('[data-parallax]');
  const progressBar = $('.progress');
  const hdr = $('#hdr');
  const sdots = $$('.sdots a');
  const dotTargets = sdots.map(a => $(a.getAttribute('href')));
  const handlers = {};
  let catPinned = false;
  let lastY = window.scrollY;
  let ticking = false;

  function updScrub() {
    if (reduced) return;
    const vh = window.innerHeight;
    scrubs.forEach(el => {
      if (el.id === 'cat-pin' && !catPinned) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
      let p;
      if (el.dataset.scrub === 'free') p = clamp((vh * 0.7 - r.top) / Math.max(1, r.height), 0, 1);
      else p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      el.style.setProperty('--p', p.toFixed(4));
      if (handlers[el.id]) handlers[el.id](el, p, r);
    });
  }

  function frame() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    root.style.setProperty('--page-p', max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0);

    if (hdr) {
      hdr.classList.toggle('scrolled', y > 40);
      if (!root.classList.contains('menu-open')) {
        if (y > 200 && y > lastY + 4) hdr.classList.add('hide');
        else if (y < lastY - 4 || y <= 200) hdr.classList.remove('hide');
      }
    }
    lastY = y;

    updScrub();

    if (!reduced) {
      parallaxEls.forEach(el => {
        const f = parseFloat(el.dataset.parallax) || 0;
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const prev = el._py || 0;
        const center = r.top - prev + r.height / 2;
        const py = clamp((center - vh / 2) * -f, -90, 90);
        el._py = py;
        el.style.setProperty('--py', py.toFixed(1) + 'px');
      });
    }

    let active = 0;
    dotTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= vh * 0.4) active = i; });
    sdots.forEach((a, i) => a.classList.toggle('on', i === active));

    geoReveal();
    countersCheck();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); });

  /* ---- 03 Promesa: palabras que se iluminan ---- */
  const words = $$('.promesa .w');
  handlers['promesa'] = (el, p) => {
    const n = words.length;
    const lit = Math.ceil(p * 1.08 * n);
    words.forEach((w, i) => w.classList.toggle('on', i < lit));
  };

  /* ---- 05 Catálogo: pin horizontal ---- */
  const catalogo = $('#catalogo');
  const catPin = $('#cat-pin');
  const catTrack = $('#cat-track');
  const catCount = $('.cat-count');
  function measureCat() {
    catPinned = isDesktop() && !reduced;
    if (catalogo) catalogo.classList.toggle('pinned', catPinned);
    if (catPinned && catPin && catTrack) {
      const tx = Math.max(0, catTrack.offsetWidth - window.innerWidth);
      catPin.style.setProperty('--tx', tx + 'px');
    } else if (catPin) {
      catPin.style.removeProperty('--tx');
      catPin.style.removeProperty('--p');
    }
  }
  handlers['cat-pin'] = (el, p) => {
    const q = clamp(p * 1.08, 0, 1);
    el.style.setProperty('--p', q.toFixed(4));
    if (catCount) catCount.textContent = '0' + Math.min(5, Math.floor(q * 4.999) + 1) + ' / 05';
  };

  /* ---- 06 Caja 3D ---- */
  const sceneBox = $('#scene-box');
  const stepEls = $$('.step4');
  const stepDots = $$('.s4dots li');
  const rKeys = [0, 0.2, 0.3, 0.45, 0.55, 0.7, 0.8, 1];
  const rYs = [-20, -30, -105, -110, -195, -200, -340, -345];
  function interp(p, ks, vs) {
    for (let i = 1; i < ks.length; i++) {
      if (p <= ks[i]) {
        const t = (p - ks[i - 1]) / (ks[i] - ks[i - 1]);
        return lerp(vs[i - 1], vs[i], smooth(clamp(t, 0, 1)));
      }
    }
    return vs[vs.length - 1];
  }
  handlers['caja'] = (el, p) => {
    if (sceneBox) {
      const lidP = clamp((p - 0.78) / 0.2, 0, 1);
      const ry = interp(p, rKeys, rYs);
      const rx = -16 + Math.sin(p * Math.PI) * 8 - lidP * 10;
      sceneBox.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      sceneBox.style.setProperty('--lid', (ease(lidP) * 115).toFixed(1) + 'deg');
    }
    const idx = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
    stepEls.forEach((s, i) => s.classList.toggle('on', i === idx));
    stepDots.forEach((d, i) => d.classList.toggle('on', i === idx));
  };

  /* ---- 08 Cómo pedir: línea que se dibuja y hoja viajera ---- */
  const comoBody = $('#como-body');
  const pth = $('#pth');
  const pthBase = pth ? $('.pth-base', pth) : null;
  const pthDraw = pth ? $('.pth-draw', pth) : null;
  const traveler = $('#traveler');
  const stps = $$('.stp');
  let pthLen = 0;
  function buildPath() {
    if (!comoBody || !pth || !pthDraw) return;
    const W = comoBody.clientWidth, H = comoBody.clientHeight;
    pth.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    let d;
    if (!isDesktop()) {
      d = 'M20 0V' + H;
    } else {
      const cx = W / 2, a = Math.min(44, W * 0.035);
      const pts = [[cx, 0], [cx + a, H * 0.2], [cx - a, H * 0.5], [cx + a, H * 0.8], [cx, H]];
      d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (let i = 1; i < pts.length; i++) {
        const ym = (pts[i - 1][1] + pts[i][1]) / 2;
        d += ' C' + pts[i - 1][0] + ' ' + ym + ' ' + pts[i][0] + ' ' + ym + ' ' + pts[i][0] + ' ' + pts[i][1];
      }
    }
    pthBase.setAttribute('d', d);
    pthDraw.setAttribute('d', d);
    pthLen = pthDraw.getTotalLength();
    pthDraw.style.strokeDasharray = pthLen;
    pthDraw.style.strokeDashoffset = pthLen;
  }
  handlers['como-body'] = (el, p) => {
    if (!pthLen) return;
    pthDraw.style.strokeDashoffset = (pthLen * (1 - p)).toFixed(1);
    const pt = pthDraw.getPointAtLength(pthLen * p);
    if (traveler) { traveler.style.left = pt.x + 'px'; traveler.style.top = pt.y + 'px'; }
    stps.forEach((s, i) => s.classList.toggle('on', i === 0 || pt.y >= s.offsetTop + 24));
  };

  /* ---- 09 Stock: el marco se abre ---- */
  const stockTxt = $('.stock-txt');
  handlers['stock-scrub'] = (el, p) => {
    const q = ease(clamp(p / 0.6, 0, 1));
    el.style.setProperty('--q', q.toFixed(4));
    if (stockTxt) stockTxt.classList.toggle('show', p > 0.55);
  };

  function measure() { measureCat(); buildPath(); sizeCanvases(); }

  /* =========================================================
     Cabecera, menú móvil
     ========================================================= */
  const burger = $('#burger');
  const menu = $('#menu');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    if (menu) { menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', String(!open)); }
    if (burger) { burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); }
    if (open && hdr) hdr.classList.remove('hide');
  }
  if (burger) burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', () => { if (isDesktop()) setMenu(false); });

  /* =========================================================
     Cursor: halo + empuje de puntos
     ========================================================= */
  const mouse = { x: -9999, y: -9999, hx: 0, hy: 0, has: false };
  const halo = $('.halo');
  if (finePointer) {
    window.addEventListener('pointermove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (!mouse.has) { mouse.has = true; mouse.hx = e.clientX; mouse.hy = e.clientY; if (halo) halo.classList.add('on'); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    if (halo && !reduced) {
      (function haloLoop() {
        mouse.hx = lerp(mouse.hx, mouse.x, 0.12);
        mouse.hy = lerp(mouse.hy, mouse.y, 0.12);
        halo.style.transform = 'translate(' + mouse.hx.toFixed(1) + 'px,' + mouse.hy.toFixed(1) + 'px)';
        requestAnimationFrame(haloLoop);
      })();
    }
  }

  /* =========================================================
     HERO: canvas de medios tonos + partículas + inclinación 3D
     ========================================================= */
  const hero = $('#inicio');
  const hCanvas = $('.hero-canvas');
  const sCanvas = $('.scene-canvas');
  const hCtx = hCanvas ? hCanvas.getContext('2d') : null;
  const sCtx = sCanvas ? sCanvas.getContext('2d') : null;
  const tiltEl = $('.h-scene .box-tilt');
  let hw = 0, hh = 0, sw = 0, sh = 0, step = 26, dpr = 1;
  let parts = [];
  let heroVisible = true;
  let t = 0;
  const tilt = { tx: 0, ty: 0, cx: 0, cy: 0 };

  function sizeCanvases() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (hCanvas && hCtx) {
      hw = hCanvas.clientWidth; hh = hCanvas.clientHeight;
      hCanvas.width = Math.round(hw * dpr); hCanvas.height = Math.round(hh * dpr);
      hCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      step = hw < 700 ? 20 : 26;
    }
    if (sCanvas && sCtx) {
      sw = sCanvas.clientWidth; sh = sCanvas.clientHeight;
      sCanvas.width = Math.round(sw * dpr); sCanvas.height = Math.round(sh * dpr);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!parts.length) {
        const cols = ['30,64,184', '31,157,85', '182,198,58'];
        for (let i = 0; i < 30; i++) {
          parts.push({ x: Math.random(), y: Math.random(), s: 2 + Math.random() * 2, v: 0.02 + Math.random() * 0.05, c: cols[i % 3], ph: Math.random() * 6.28 });
        }
      }
    }
    if (reduced) drawHero(0);
  }

  function drawHero(time) {
    if (hCtx) {
      hCtx.clearRect(0, 0, hw, hh);
      const rect = hCanvas.getBoundingClientRect();
      const mx = mouse.x - rect.left, my = mouse.y - rect.top;
      for (let y = step / 2; y < hh; y += step) {
        for (let x = step / 2; x < hw; x += step) {
          const v = Math.sin(x * 0.012 + time * 0.9) + Math.sin(y * 0.015 - time * 0.7);
          const k = (v + 2) / 4;
          let r = step * (0.1 + 0.22 * k);
          const dx = x - mx, dy = y - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < 25600) r *= 1 + (1 - Math.sqrt(d2) / 160) * 1.3;
          const f = (x / hw) * 0.65 + (y / hh) * 0.35;
          const c = f < 0.4 ? '30,64,184' : f < 0.7 ? '31,157,85' : '182,198,58';
          hCtx.fillStyle = 'rgba(' + c + ',' + (0.35 + 0.2 * k).toFixed(2) + ')';
          hCtx.beginPath(); hCtx.arc(x, y, r, 0, 6.2832); hCtx.fill();
        }
      }
    }
    if (sCtx) {
      sCtx.clearRect(0, 0, sw, sh);
      parts.forEach(p => {
        p.y -= p.v * 0.016;
        if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        const x = (p.x + Math.sin(time * 0.6 + p.ph) * 0.02) * sw;
        const y = p.y * sh;
        const a = 0.25 + 0.5 * Math.sin(p.y * 3.1416);
        sCtx.fillStyle = 'rgba(' + p.c + ',' + clamp(a, 0, 0.8).toFixed(2) + ')';
        sCtx.beginPath(); sCtx.arc(x, y, p.s, 0, 6.2832); sCtx.fill();
      });
    }
  }

  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  }
  if (finePointer && tiltEl && !reduced) {
    window.addEventListener('pointermove', e => {
      tilt.tx = (e.clientX / window.innerWidth - 0.5) * 16;
      tilt.ty = (e.clientY / window.innerHeight - 0.5) * -16;
    }, { passive: true });
  }
  let lastT = performance.now();
  function heroLoop(now) {
    requestAnimationFrame(heroLoop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (document.hidden || !heroVisible) return;
    t += dt;
    drawHero(t);
    if (tiltEl) {
      tilt.cx = lerp(tilt.cx, tilt.tx, 0.06);
      tilt.cy = lerp(tilt.cy, tilt.ty, 0.06);
      tiltEl.style.setProperty('--tx', tilt.cx.toFixed(2) + 'deg');
      tiltEl.style.setProperty('--ty', tilt.cy.toFixed(2) + 'deg');
    }
  }
  if (!reduced) requestAnimationFrame(heroLoop);

  /* Chips orbitales con anime.js (respaldo: keyframes CSS) */
  if (hasAnime() && !reduced) {
    try {
      $$('.orb').forEach((el, i) => {
        const o = { a: i * 2.1 };
        const rx = window.innerWidth < 700 ? 16 : 30, ry = window.innerWidth < 700 ? 12 : 22;
        el.classList.add('anime-on');
        window.anime({
          targets: o, a: o.a + Math.PI * 2, duration: 13000 + i * 3500, easing: 'linear', loop: true,
          update: () => { el.style.transform = 'translate(' + (Math.cos(o.a) * rx).toFixed(1) + 'px,' + (Math.sin(o.a) * ry).toFixed(1) + 'px)'; }
        });
      });
    } catch (e) { $$('.orb').forEach(el => el.classList.remove('anime-on')); }
  }

  /* =========================================================
     Botones magnéticos
     ========================================================= */
  if (finePointer && !reduced) {
    $$('.btn-mag, .center-cta .btn, .cta-row .btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 10;
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 10;
        b.style.setProperty('--mx', dx.toFixed(1) + 'px');
        b.style.setProperty('--my', dy.toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* =========================================================
     Tarjetas con inclinación 3D
     ========================================================= */
  if (finePointer && !reduced) {
    $$('.tilt').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }

  /* =========================================================
     Comparador de hojas (con demo automática)
     ========================================================= */
  const cmp = $('#cmp');
  if (cmp) {
    const range = $('input[type="range"]', cmp);
    let userTouched = false, cmpVisible = false;
    const setPos = v => cmp.style.setProperty('--pos', v + '%');
    if (range) {
      range.addEventListener('input', () => { userTouched = true; setPos(range.value); });
      ['pointerdown', 'keydown', 'touchstart'].forEach(ev => cmp.addEventListener(ev, () => { userTouched = true; }, { passive: true }));
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { cmpVisible = es[0].isIntersecting; }, { threshold: 0.2 }).observe(cmp);
    } else cmpVisible = true;
    if (!reduced) {
      const t0 = performance.now();
      (function demo(now) {
        if (userTouched) return;
        if (cmpVisible && !document.hidden) {
          const v = 50 + 36 * Math.sin(((now - t0) / 5000) * 6.2832);
          setPos(v.toFixed(1));
          if (range) range.value = v.toFixed(1);
        }
        requestAnimationFrame(demo);
      })(t0);
    }
  }

  /* =========================================================
     Contadores
     ========================================================= */
  const countersWrap = $('.counters');
  let counted = false;
  function countersCheck() {
    if (counted || !countersWrap) return;
    if (countersWrap.getBoundingClientRect().top > window.innerHeight * 0.85) return;
    counted = true;
    if (reduced) return;
    $$('[data-count]', countersWrap).forEach(el => {
      const target = parseInt(el.dataset.count, 10);
      const obj = { v: 0 };
      el.textContent = '0';
      if (hasAnime()) {
        window.anime({ targets: obj, v: target, round: 1, duration: 1600, easing: 'easeOutExpo', update: () => { el.textContent = obj.v; }, complete: () => { el.textContent = target; } });
      } else {
        const t0 = performance.now();
        (function step2(now) {
          const k = clamp((now - t0) / 1400, 0, 1);
          el.textContent = Math.round(target * ease(k));
          if (k < 1) requestAnimationFrame(step2);
        })(t0);
      }
    });
    setTimeout(() => { $$('[data-count]', countersWrap).forEach(el => { el.textContent = el.dataset.count; }); }, 2200);
  }

  /* =========================================================
     FAQ (acordeón accesible)
     ========================================================= */
  $$('.item button').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.item');
      const open = !item.classList.contains('open');
      $$('.item.open').forEach(i => {
        if (i !== item) { i.classList.remove('open'); $('button', i).setAttribute('aria-expanded', 'false'); }
      });
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* =========================================================
     Formulario → WhatsApp
     ========================================================= */
  const form = $('#form');
  if (form) {
    const note = $('#f-note');
    const send = $('#f-send');
    if (!WHATSAPP_NUMBER) {
      if (send) send.disabled = true;
      if (note) note.textContent = 'Por ahora escríbenos a joetcar@hotmail.com y te respondemos pronto.';
    }
    const need = (id, msg) => {
      const input = $(id, form);
      const fld = input.closest('.fld');
      const err = $('.err', fld);
      const bad = !input.value.trim();
      fld.classList.toggle('bad', bad);
      if (err) err.textContent = bad ? msg : '';
      return !bad;
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ok1 = need('#f-nombre', 'Dinos tu nombre para saludarte.');
      const ok2 = need('#f-modelo', 'Escribe el modelo de tu impresora.');
      if (!ok1 || !ok2) { (ok1 ? $('#f-modelo') : $('#f-nombre')).focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      const nombre = $('#f-nombre').value.trim();
      const modelo = $('#f-modelo').value.trim();
      const tipo = $('#f-tipo').value;
      const cant = $('#f-cant').value.trim();
      const extra = $('#f-msg').value.trim();
      let msg = 'Hola, soy ' + nombre + '. Quiero cotizar ' + tipo.toLowerCase() + ' para mi impresora ' + modelo + '.';
      if (cant) msg += ' Cantidad: ' + cant + '.';
      if (extra) msg += ' ' + extra;
      if (note) note.textContent = 'Abriendo WhatsApp…';
      window.open(waLink(msg), '_blank', 'noopener');
    });
    $$('input[required]', form).forEach(i => i.addEventListener('input', () => {
      const fld = i.closest('.fld'); fld.classList.remove('bad'); const er = $('.err', fld); if (er) er.textContent = '';
    }));
  }

  /* =========================================================
     Burbuja del WhatsApp flotante
     ========================================================= */
  const bubble = $('#wa-bubble');
  const bClose = $('#wa-close');
  if (bubble && WHATSAPP_NUMBER) {
    const tm = setTimeout(() => bubble.classList.add('show'), 6000);
    if (bClose) bClose.addEventListener('click', () => { clearTimeout(tm); bubble.classList.remove('show'); });
  }

  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* =========================================================
     Arranque
     ========================================================= */
  measure();
  frame();
  window.addEventListener('load', () => { measure(); onScroll(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); onScroll(); });
})();
