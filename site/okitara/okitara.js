/* 起きたら0円 の紹介ページの動き。外の部品は使わない。画面の外では止める。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), two = n => String(n).padStart(2, '0'), comma = n => n.toLocaleString('en-US');
  const css = getComputedStyle(document.documentElement);
  const SOFT = css.getPropertyValue('--soft').trim(), OUT = 'cubic-bezier(.16,1,.3,1)';
  const move = (el, frames, o) => { if (calm || !el.animate) return null; try { return el.animate(frames, o); } catch { return el.animate(frames, { ...o, easing: OUT }); } };
  const seen = (el, fn, o) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), o).observe(el);
  /* 見えている間だけ、毎コマ呼ぶ */
  const whileSeen = (el, fn) => { let id = 0, last = 0; const f = t => { fn(t, Math.min(50, t - (last || t))); last = t; id = requestAnimationFrame(f); }; seen(el, on => { cancelAnimationFrame(id); last = 0; if (on && !calm) id = requestAnimationFrame(f); }); };

  /* ---- 使った人の声。本物が集まったら { text, name, about } を入れる。空の間は出ない ---- */
  const VOICES = [];
  if (VOICES.length) {
    $('#voices').hidden = false;
    for (const v of VOICES) {
      const f = document.createElement('figure'), q = document.createElement('blockquote'), c = document.createElement('figcaption');
      q.textContent = v.text; c.textContent = [v.name, v.about].filter(Boolean).join(' / '); f.append(q, c); $('.vlist').append(f);
    }
  }

  /* ---- くるくる回る数字（3,000まで） ---- */
  class Roll {
    constructor(el) {
      this.el = el; const v = el.textContent; el.textContent = ''; el.setAttribute('aria-hidden', 'true');
      this.sr = document.createElement('span'); this.sr.className = 'sr'; el.before(this.sr);
      this.cols = [0, 1, 2, 3, 4].map(k => {
        const c = document.createElement('span'); c.className = 'c off' + (k === 1 ? ' m' : '');
        if (k === 1) c.textContent = ','; else { c.innerHTML = '<span class="s">' + Array.from({ length: 30 }, (_, i) => `<i>${i % 10}</i>`).join('') + '</span>'; c.style.setProperty('--w', (4 - k) * .07 + 's'); }
        el.append(c); return c;
      });
      this.at = [0, 0, 0, 0, 0]; this.set(v, false);
    }
    put(k, i) { this.at[k] = i; this.cols[k].style.setProperty('--i', i); }
    set(v, spin = true) {
      const s = String(v).padStart(5, ' '), turn = [];
      this.cols.forEach((c, k) => {
        const ch = s[k] || ' '; c.classList.toggle('off', ch === ' '); if (k === 1) return;
        const d = ch === ' ' ? 0 : +ch;
        if (spin && !calm) { turn.push([k, d]); } else this.put(k, 10 + d);
      });
      if (turn.length) {
        this.el.classList.add('jump'); for (const [k] of turn) this.put(k, this.at[k] % 10); this.el.offsetWidth; this.el.classList.remove('jump');
        for (const [k, d] of turn) this.put(k, 20 + d);
      }
      this.sr.textContent = String(v).trim();
    }
  }

  /* ---- 回るドラム ---- */
  class Drum {
    constructor(el, values, start, onpick) {
      this.el = el; this.values = values; this.onpick = onpick; this.pos = this.goal = start; this.v = 0; this.id = 0; this.sel = start;
      el.textContent = ''; this.items = values.map(t => { const s = document.createElement('span'); s.textContent = t; el.append(s); return s; }); this.draw();
      if (onpick) this.hand();
    }
    draw() {
      const h = this.R || (this.R = parseFloat(getComputedStyle(this.el).fontSize) * 2.75);
      this.items.forEach((s, i) => { const d = i - this.pos, a = Math.abs(d); if (a > 3.2) { if (s.style.visibility !== 'hidden') s.style.visibility = 'hidden'; return; } s.style.visibility = ''; s.style.opacity = a < .5 ? 1 : clamp(.62 - a * .12, .12, 1); s.style.transform = `translateZ(${-h}px) rotateX(${-d * 25}deg) translateZ(${h}px)`; });
    }
    to(i, now) { this.goal = clamp(i, 0, this.values.length - 1); if (now || calm) { this.pos = this.goal; this.v = 0; this.draw(); this.tell(); } else this.run(); }
    tell() { const i = clamp(Math.round(this.pos), 0, this.values.length - 1); if (i !== this.sel) { this.sel = i; if (this.onpick) this.onpick(i); } }
    run() {
      if (this.id) return; let last = performance.now();
      const f = t => { const dt = Math.min(.03, (t - last) / 1000); last = t; if (!this.held) { this.v += (150 * (this.goal - this.pos) - 17 * this.v) * dt; this.pos += this.v * dt; } this.draw(); this.tell(); if (!this.held && Math.abs(this.v) < .02 && Math.abs(this.goal - this.pos) < .002) { this.pos = this.goal; this.draw(); this.id = 0; } else this.id = requestAnimationFrame(f); };
      this.id = requestAnimationFrame(f);
    }
    hand() {
      const el = this.el; let y0, p0, ly, lt, vy, far;
      el.addEventListener('pointerdown', e => { this.held = true; y0 = ly = e.clientY; p0 = this.pos; lt = e.timeStamp; vy = far = 0; el.setPointerCapture(e.pointerId); this.run(); });
      el.addEventListener('pointermove', e => { if (!this.held) return; const step = this.R * .43, n = this.values.length - 1; let p = p0 - (e.clientY - y0) / step; if (p < 0) p *= .3; if (p > n) p = n + (p - n) * .3; this.pos = p; vy = .6 * vy + .4 * (e.clientY - ly) / Math.max(1, e.timeStamp - lt); ly = e.clientY; lt = e.timeStamp; far = Math.max(far, Math.abs(ly - y0)); });
      const up = e => { if (!this.held) return; this.held = false; const step = this.R * .43;
        if (far < 6) { const r = el.getBoundingClientRect(); this.to(Math.round(this.pos) + clamp(Math.round((e.clientY - r.top - r.height / 2) / step), -1, 1)); }
        else { this.v = -vy * 1000 / step; this.to(Math.round(this.pos + this.v * .13)); } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('keydown', e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); this.to(Math.round(this.goal) + k); } });
    }
  }

  /* ---- 題が立ち上がる ---- */
  const h1yen = new Roll($('#h1yen')); let order = 0;
  $$('h1 .ln').forEach((ln, l) => {
    if (calm) return;
    for (const n of [...ln.childNodes]) {
      if (n.nodeType !== 3) { if (n.classList.contains('roll')) rise(n, l); continue; }
      const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = n.data; n.before(sr);
      for (const ch of n.data) { const s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; n.before(s); rise(s, l); }
      n.remove();
    }
  });
  function rise(s, l) { move(s, [{ transform: 'translateY(105%) rotate(9deg)', filter: 'blur(5px)' }, { transform: 'none', filter: 'blur(0)' }], { duration: 760, delay: 160 + l * 90 + order++ * 34, easing: OUT, fill: 'backwards' }); }
  $$('.lead,.cta,.soon').forEach((el, i) => move(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 620 + i * 110, easing: OUT, fill: 'backwards' }));
  $('.store').addEventListener('click', () => { const s = $('#soon'); s.classList.remove('hey'); s.offsetWidth; s.classList.add('hey'); });

  /* ---- 表紙の物。はずむ、引っぱれる、ぶつかる ---- */
  const rim = $('.rim'); for (let i = 0; i < 9; i++) { const e = document.createElement('i'); e.style.transform = `translateZ(calc(var(--d)*${(i / 8 - .5) * .96}))`; rim.append(e); }
  const box = $('#toys'), coin = $('.coin'), pupil = $('.fc.b .pupil');
  const toys = $$('.toy').map((el, i) => ({ el, bd: $('.bd', el), sh: $('.sh', el), rr: +el.dataset.r, x: 0, y: 0, a: 0, s: 1, vx: 0, vy: 0, va: 0, vs: 0, tx: 0, ty: 0, wait: calm ? 0 : 120 + [0, 330, 160, 440, 260][i], kind: el.classList[1].slice(2) }));
  /* 硬貨の額。押すたびに変わり、題も下の説明もそろう */
  const YENS = [500, 1000, 3000, 100, 300], front = $('.fc.a'), DIGIT = { 1: 'M28 38L56 18V119', 3: 'M22 28C32 16 50 14 61 21C76 31 73 52 54 59C48 61 42 62 38 62C62 60 82 72 78 95C73 119 40 124 18 106', 5: 'M78 18H32L27 64C36 56 45 54 53 54C71 54 83 67 83 87C83 107 69 119 51 119C37 119 27 113 20 103' };
  const mint = v => { const t = String(v), n = t.length, k = n === 4 ? .385 : .5, w = 97 * (n - 1) + 86, zero = i => 55 + 97 * i, d = DIGIT[t[0]], body = `<path d="${d}" stroke-linecap="round"/>` + [...t].slice(1).map((_, i) => `<ellipse cx="${zero(i + 1)}" cy="68" rx="34" ry="50"/>`).join(''), eyes = [...t].slice(1).map((_, i) => `M${zero(i + 1) - 12} 66q12 14 24 0`).join('');
    front.innerHTML = `<use href="#s-blank"/><g transform="translate(${100 - (w / 2 + 8) * k} ${94 - 68 * k}) scale(${k})" fill="none" stroke-linejoin="round"><g stroke="#FFF6C9" stroke-width="27" transform="translate(4 5)">${body}</g><g stroke="#8F4E00" stroke-width="27">${body}</g><path stroke="#8F4E00" stroke-width="9" stroke-linecap="round" d="${eyes}"/></g>`; };
  front.setAttribute('viewBox', '0 0 200 200'); let pick = 0, faceUp = true;
  const face = { y: -20, vy: 0, goal: -20 }; let raf = 0, lastT = 0, hold = null, mouse = null, heroOn = true, touched = 0;
  const size = () => { const b = box.getBoundingClientRect(); for (const t of toys) { const w = t.el.offsetWidth, h = t.el.offsetHeight; t.cx = t.el.offsetLeft + w / 2; t.cy = t.el.offsetTop + h / 2; t.r = Math.min(w, h) * t.rr; t.w = w; } size.b = b; };
  const paint = () => {
    for (const t of toys) { t.bd.style.transform = `translate3d(${t.x.toFixed(2)}px,${t.y.toFixed(2)}px,0) rotate(${t.a.toFixed(2)}deg) scale(${(2 - t.s).toFixed(3)},${t.s.toFixed(3)})`; const up = clamp(-t.y / t.w, 0, 1.4); t.sh.style.transform = `translate3d(${t.x.toFixed(1)}px,0,0) scale(${(1 - up * .42).toFixed(3)})`; if (t.kind !== 'sun') t.sh.style.opacity = (1 - up * .62).toFixed(2); }
    coin.style.transform = `rotateX(8deg) rotateY(${face.y.toFixed(2)}deg)`;
  };
  const loop = now => {
    const dt = Math.min(.032, (now - (lastT || now)) / 1000) || .016; lastT = now; let busy = !!hold;
    for (const t of toys) { t.tx = t.ty = t.ta = 0; }
    if (mouse && !hold) for (const t of toys) { const dx = t.cx - mouse.x, dy = t.cy - mouse.y, d = Math.hypot(dx, dy) || 1, k = clamp(1 - d / (t.r * 3.2), 0, 1); t.tx = dx / d * k * t.r * .22; t.ty = dy / d * k * t.r * .2 - k * 8; t.ta = clamp(dx / t.r, -1, 1) * k * 9; }
    if (hold) for (const t of toys) if (t !== hold.t) { const dx = t.cx - hold.t.cx - hold.t.x, dy = t.cy - hold.t.cy - hold.t.y, d = Math.hypot(dx, dy) || 1, gap = (t.r + hold.t.r) * .95 - d; const base = (t.r + hold.t.r) * .95 - Math.hypot(t.cx - hold.t.cx, t.cy - hold.t.cy); const g = gap - Math.max(0, base); if (g > 0) { t.tx = dx / d * g; t.ty = dy / d * g; t.ta = dx / d * g * .22; } }
    for (const t of toys) { const k = t.r * 1.1, d = Math.hypot(t.tx, t.ty); if (d > k) { t.tx *= k / d; t.ty *= k / d; } }
    for (const t of toys) {
      if (t.wait > 0) { t.wait -= dt * 1000; busy = true; if (t.wait <= 0) { t.shown = 1; t.bd.style.opacity = 1; t.sh.style.visibility = ''; } continue; }
      if (hold && hold.t === t) { t.vx = (hold.x - t.x) * 24; t.vy = (hold.y - t.y) * 24; t.x += t.vx * dt; t.y += t.vy * dt; const lean = clamp(t.vx * .018, -26, 26); t.va += (160 * (lean - t.a) - 15 * t.va) * dt; t.a += t.va * dt; const st = 1 + clamp(Math.abs(t.vy) - Math.abs(t.vx), -900, 900) * .00009; t.vs += (260 * (st + .04 - t.s) - 16 * t.vs) * dt; t.s += t.vs * dt; continue; }
      t.vx += (150 * (t.tx - t.x) - 11 * t.vx) * dt; t.vy += (150 * (t.ty - t.y) - 11 * t.vy) * dt; t.va += (130 * (t.ta - t.a) - 8 * t.va) * dt; t.vs += (320 * (1 - t.s) - 13 * t.vs) * dt;
      t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.va * dt; t.s = clamp(t.s + t.vs * dt, .74, 1.26);
      if (t.kind !== 'sun' && t.y > 9 && t.vy > 0) { t.vs -= t.vy * .009; t.y = 9; t.vy *= -.32; }  /* 台に着地して、つぶれる */
      if (Math.abs(t.vx) + Math.abs(t.vy) + Math.abs(t.va) + Math.abs(t.x - t.tx) + Math.abs(t.y - t.ty) > .25 || Math.abs(t.vs) > .004) busy = true;
    }
    face.vy += (70 * (face.goal - face.y) - 9.5 * face.vy) * dt; face.y += face.vy * dt; if (Math.abs(face.vy) > .3 || Math.abs(face.goal - face.y) > .2) busy = true;
    paint(); if (busy && heroOn) raf = requestAnimationFrame(loop); else { raf = 0; lastT = 0; }
  };
  const wake = () => { if (!raf && heroOn && !calm) raf = requestAnimationFrame(loop); };
  const flip = () => { face.goal += 180; faceUp = !faceUp; if (faceUp) { pick = (pick + 1) % YENS.length; mint(YENS[pick]); if (!mine) { yen = YENS[pick]; allYen(); } } wake(); };
  const poke = t => {
    if (calm) { if (t.kind === 'coin') { flip(); face.y = face.goal; paint(); } return; }
    t.vy = -t.w * 3.4; t.vs = 1.6; t.va = (Math.random() < .5 ? -1 : 1) * 170; if (t.kind === 'coin') { t.va *= .3; flip(); } if (t.kind === 'sun') t.va *= 2.4;
    if (t.kind === 'clock') move($('svg', t.bd), Array.from({ length: 13 }, (_, i) => ({ transform: `rotate(${i === 0 || i === 12 ? 0 : i % 2 ? 7 : -7}deg)` })), { duration: 620 });
    if (t.kind === 'foot') $$('svg', t.bd).forEach((s, i) => move(s, [{ translate: '0 0' }, { translate: '0 -34%', offset: .45 }, { translate: '0 0' }], { duration: 420, delay: i * 210, iterations: 2, easing: 'ease-in-out' }));
    wake();
  };
  let yen = 500, mine = false, allYen = () => {}; mint(500);
  size(); addEventListener('resize', size); addEventListener('load', size);
  if (!calm) { for (const t of toys) { t.y = -Math.max(260, t.cy + t.w); t.a = (t.cx % 40) - 20; t.vy = 200; t.bd.style.opacity = 0; t.sh.style.visibility = 'hidden'; } }
  paint(); wake();
  for (const t of toys) {
    let sx, sy, far;
    t.el.addEventListener('pointerdown', e => { size(); sx = e.clientX; sy = e.clientY; far = 0; touched = performance.now(); hold = calm ? null : { t, id: e.pointerId, x: t.x, y: t.y, ox: t.x, oy: t.y }; t.el.setPointerCapture(e.pointerId); t.el.style.zIndex = 9; t.vs = -1.1; wake(); });
    t.el.addEventListener('pointermove', e => { if (!hold || hold.t !== t) return; const dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy), lim = Math.min(420, innerWidth * .5), k = lim * (1 - Math.exp(-d / lim)) / (d || 1); far = Math.max(far, d); hold.x = hold.ox + dx * k; hold.y = hold.oy + dy * k; });
    const up = e => { if (hold && hold.t === t) hold = null; else if (!calm) return; setTimeout(() => t.el.style.zIndex = '', 350); if (far < 7 && e.type === 'pointerup') poke(t); wake(); };
    t.el.addEventListener('pointerup', up); t.el.addEventListener('pointercancel', up);
  }
  const hero = $('.hero'), ring0 = $('#ring2');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm) return; const p = clamp(e.clientX / innerWidth * 2 - 1, -1, 1), q = clamp(e.clientY / innerHeight * 2 - 1, -1, 1);
    if (heroOn) { pupil.style.transform = `translate(${p * 12}px,${q * 20}px)`; const b = box.getBoundingClientRect(); mouse = e.clientY < b.bottom + 60 ? { x: e.clientX - b.left, y: e.clientY - b.top } : null; wake(); }
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { mouse = null; wake(); });
  let toysOn = true; seen(hero, on => { heroOn = on; if (on) wake(); }); seen(box, on => toysOn = on, { rootMargin: '-90px 0px 0px 0px', threshold: .4 });
  if (!calm) { const turn = () => { if (toysOn && !document.hidden && !hold && performance.now() - touched > 6000) poke(toys.find(t => t.kind === 'coin')); setTimeout(turn, 3400); }; setTimeout(turn, 2300); }

  /* ---- 見出しと台が出てくる ---- */
  if (!calm) {
    $$('main h2').forEach(h => {
      h.classList.add('w'); let n = 0; const walk = node => { for (const c of [...node.childNodes]) if (c.nodeType === 3 && c.data.trim()) { const s = document.createElement('span'); s.className = 'wd'; s.style.setProperty('--n', n++); s.textContent = c.data; c.replaceWith(s); } }; walk(h);
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { h.classList.add('in'); io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' }); io.observe(h);
    });
    $$('.stage,.jar svg').forEach(s => { s.classList.add('g0'); const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { s.classList.add('in'); io.disconnect(); } }, { rootMargin: '0px 0px 4% 0px' }); io.observe(s.closest('.jar') || s); });
  }

  /* ---- 見本：夜に決める → 鳴る → 30歩 → 0円 ---- */
  const demo = $('#demo'), lis = $$('.steps li'), tap = $('.tap'), DUR = [5200, 3900, 4900, 4700];
  const dh = new Drum($('#dh'), ['4', '5', '6', '7', '8', '9', '10'], 2), dm = new Drum($('#dm'), ['00', '10', '20', '30', '40', '50'], 3), flip3 = $('#flip3'), halo = $('.halo'), more = $('#more'), leftRing = $('#left'), rest2 = $('#rest2');
  const cnt = $('#cnt'), fg = $('#fg'), feet2 = $$('.walk svg'), rest = $('#rest'), v0 = $('.v0'), v1 = $('.v1'), dl = $('#dl');
  let bag = [], live = false, cur = 0; const at = (ms, fn) => bag.push(setTimeout(fn, ms));
  const finger = (keys, ms) => move(tap, keys.map(([x, y, o, s = 1, offset]) => ({ left: x + '%', top: y + '%', opacity: o, transform: `scale(${s})`, ...(offset != null && { offset }) })), { duration: ms, easing: 'ease-in-out' });
  const steps = n => { ring0.style.setProperty('--g', (n / 30).toFixed(2)); cnt.textContent = n; more.textContent = n === 0 ? 'スマホを持って歩く' : n < 30 ? `あと${30 - n}歩` : '証明できました'; fg.style.strokeDashoffset = 540.4 * (1 - n / 30); };
  const play = p => {
    bag.forEach(clearTimeout); bag = []; cur = p; demo.dataset.p = p; demo.style.setProperty('--dur', DUR[p] + 'ms');
    lis.forEach((li, i) => { li.classList.remove('on'); li.classList.toggle('past', i < p); }); lis[p].offsetWidth; lis[p].classList.add('on'); $$('button', demo).forEach((b, i) => b.setAttribute('aria-pressed', i === p));
    v0.classList.remove('booked', 'press'); v1.classList.remove('press'); feet2.forEach(f => f.classList.remove('on'));
    if (calm) { dh.to(3, 1); dm.to(0, 1); if (p === 0) v0.classList.add('booked'); steps(30); halo.style.opacity = 1; return; }
    if (p === 0) {
      dh.to(2, 1); dm.to(3, 1); dl.textContent = '6:45';
      at(500, () => finger([[34, 36, 0], [34, 36, 1, .85, .2], [34, 27, 1, .85, .75], [34, 26, 0, 1.1, 1]], 1000)); at(800, () => dh.to(3)); at(1150, () => dl.textContent = '7:45');
      at(1650, () => finger([[66, 27, 0], [66, 27, 1, .85, .2], [66, 39, 1, .85, .75], [66, 41, 0, 1.1, 1]], 1000)); at(1950, () => dm.to(0)); at(2350, () => dl.textContent = '7:15');
      at(2950, () => finger([[50, 74, 0, 1.2], [50, 70, 1, 1, .5], [50, 70, 1, .72, .75], [50, 70, 0, 1.4, 1]], 800)); at(3480, () => v0.classList.add('press')); at(3620, () => { v0.classList.remove('press'); v0.classList.add('booked'); });
    }
    if (p === 1) { let s = 899; rest.textContent = '14:59'; leftRing.style.strokeDashoffset = 1; const tick = () => { s--; leftRing.style.strokeDashoffset = 540.4 * (1 - s / 900); rest.textContent = `${s / 60 | 0}:${two(s % 60)}`; at(1000, tick); }; at(1000, tick);
      at(2700, () => finger([[50, 96, 0, 1.2], [50, 90, 1, 1, .5], [50, 90, 1, .72, .75], [50, 90, 0, 1.4, 1]], 850)); at(3300, () => v1.classList.add('press')); at(3460, () => v1.classList.remove('press')); }
    if (p === 2) { steps(0); let s = 752; const tick = () => { s--; rest2.textContent = `${s / 60 | 0}:${two(s % 60)}`; at(1000, tick); }; tick(); for (let i = 1; i <= 30; i++) at(450 + i * 112 - Math.sin(i / 30 * Math.PI) * 160, () => { steps(i); feet2[i % 2].classList.add('on'); feet2[(i + 1) % 2].classList.remove('on'); cnt.classList.remove('bump'); cnt.offsetWidth; cnt.classList.add('bump'); }); }
    if (p === 3) {
      /* 硬貨 → 縮んでためる → 半回転して 0 の輪 → 朝日になる */
      const za = $('.za', flip3); za.setAttribute('viewBox', '0 0 200 200'); mint(yen); za.innerHTML = front.innerHTML;
      move(flip3, [{ transform: 'rotateY(0) scale(1)', easing: OUT }, { transform: 'rotateY(0) scale(1)', offset: .26, easing: 'cubic-bezier(.6,0,.1,1)' }, { transform: 'rotateY(0) scale(.86)', offset: .36, easing: 'cubic-bezier(.6,0,.1,1)' }, { transform: 'rotateY(180deg) scale(1.13)', offset: .6, easing: OUT }, { transform: 'rotateY(180deg) scale(1)', offset: .7 }, { transform: 'rotateY(180deg) scale(1)' }], { duration: 2000, fill: 'both' });
      move($('.z3'), [{ transform: 'translateY(46px)' }, { transform: 'translateY(46px)' }, { transform: 'none' }], { duration: 2300, delay: 300, easing: 'cubic-bezier(.6,0,.1,1)', fill: 'both' });
      move($('.en'), [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 1230, easing: OUT, fill: 'both' });
      move($('.kira'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1450, easing: OUT, fill: 'both' });
      move(halo, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 1400, delay: 1250, easing: OUT, fill: 'both' });
      $$('.got,.v3 .sm').forEach((e, i) => move(e, [{ opacity: 0, transform: 'translateY(24px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 560, delay: 1300 + i * 67, easing: OUT, fill: 'both' }));
    }
    if (live) at(DUR[p], () => play((p + 1) % 4));
  };
  $$('.steps button').forEach((b, i) => b.addEventListener('click', () => play(i)));
  play(0); seen(demo, on => { live = on && !calm; demo.classList.toggle('live', live); if (live) play(cur); else if (!calm) { bag.forEach(clearTimeout); bag = []; lis.forEach(l => l.classList.remove('on')); lis[cur].classList.add('on'); } }, { threshold: .3 });

  /* ---- 明朝の1文。読み進むほど濃くなる ---- */
  const say = $('#say');
  if (!calm) {
    const list = []; $$('.mincho .sw').forEach(sw => { const t = sw.textContent, em = $('em', sw); const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = t; const put = document.createElement('span'); put.setAttribute('aria-hidden', 'true');
      for (const n of [...sw.childNodes]) { if (n === em) { put.append(em); list.push(em); } else for (const ch of n.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; put.append(s); list.push(s); } } sw.textContent = ''; sw.append(sr, put); });
    let q = 0, shown = 0; const run = () => { q = 0; const r = say.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, 1), lead = clamp((innerHeight - r.top) / innerHeight, 0, 1); const n = Math.round(clamp((p + (lead - .6) * .12) / .74, 0, 1) * (list.length + .4)); if (n !== shown) { shown = n; list.forEach((s, i) => s.classList.toggle('on', i < n)); } };
    addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(run); }, { passive: true }); addEventListener('resize', run); run();
  }

  /* ---- いつ・いくら。さわると、下の説明も変わる ---- */
  let up = { h: 7, m: 0 }; const big = new Roll($('#big')), huge = $('#huge'), why = $('#why'), amt = $('#amt');
  const put = (el, t) => { if (el.textContent === t) return; el.textContent = t; if (!calm) { el.classList.remove('flip'); el.offsetWidth; el.classList.add('flip'); } };
  const clock = m => { m = (m + 1440) % 1440; return `${m / 60 | 0}:${two(m % 60)}`; };
  const show = spin => { big.set(comma(yen), spin); huge.classList.toggle('l4', yen >= 1000); why.textContent = `${clock(up.h * 60 + up.m + 15)}までに、証明できなかったら`; };
  const tell = () => { const t = up.h * 60 + up.m, c = t - 420, T = k => $(`.line [data-t=${k}]`); put(T('up'), clock(t)); put(T('dl'), clock(t + 15)); put(T('cx'), (c < 0 ? '前の日 ' : '夜 ') + clock(c)); $$('[data-t=yen]').forEach(e => put(e, comma(yen) + '円')); h1yen.set(comma(yen)); document.documentElement.dataset.yen = yen; mh.el.setAttribute('aria-valuenow', up.h); mm.el.setAttribute('aria-valuenow', up.m); };
  const mh = new Drum($('#mh'), ['4', '5', '6', '7', '8', '9', '10', '11'], 3, i => { up.h = i + 4; mine = true; tell(); show(false); count(); });
  const mm = new Drum($('#mm'), Array.from({ length: 12 }, (_, i) => two(i * 5)), 0, i => { up.m = i * 5; mine = true; tell(); show(false); count(); });
  const pile = $('#pile'), NS = 'http://www.w3.org/2000/svg';
  const coins = Array.from({ length: 30 }, (_, i) => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'), k = i / 10 | 0, n = i % 10; u.setAttribute('href', '#s-disc'); s.append(u); s.setAttribute('viewBox', '0 0 100 44'); s.style.left = [1, 36.500, 72][k] + (((i * 7) % 5) - 2) * .5 + '%'; s.style.bottom = n * 8.6 + '%'; pile.append(s); return s; });
  let ready = calm; const money = () => { yen = +amt.value; coins.forEach((c, i) => { const on = ready && i < yen / 100; if (on !== c.classList.contains('on')) { c.style.transitionDelay = calm ? '' : Math.min(i % 10, 9) * 22 + 'ms'; c.classList.toggle('on', on); } }); const f = (yen - 100) / 2900; amt.style.setProperty('--v', `calc(22px + (100% - 44px)*${f})`); amt.setAttribute('aria-valuetext', comma(yen) + '円'); };
  amt.addEventListener('input', () => { mine = true; money(); show(false); tell(); });
  allYen = () => { amt.value = yen; money(); show(false); tell(); };
  show(false); if (calm) money(); else { let first = true; seen(pile, on => { if (on && first) { first = false; ready = true; money(); } }); }

  /* ---- 夜が明ける場面。表紙の動きが終わってから読む ---- */
  const night = $('#dawn-scene'), top = $('.bar'); let nq = 0;
  const over = () => { nq = 0; const b = night.getBoundingClientRect(), h = innerHeight; top.classList.toggle('over', b.top < -h * .42 && b.bottom > h * 1.02); top.classList.toggle('day', night.classList.contains('dawn-day')); };
  addEventListener('scroll', () => { if (!nq) nq = requestAnimationFrame(over); }, { passive: true }); new MutationObserver(over).observe(night, { attributes: true, attributeFilter: ['class'] });
  /* 動きを減らす設定では読まず、止まった2枚の絵のままにする */
  if (!calm) setTimeout(() => { const j = document.createElement('script'); j.src = '/okitara/dawn/dawn.js?v=3'; j.onerror = () => night.classList.add('dawn-off'); document.head.append(j); }, 1500);

  /* ---- 30歩の輪。押すと1歩 ---- */
  const ringEl = $('#feet'), c30 = $('#c30'), c30s = $('#c30s'), cc = $('.cc'), marks = [];
  for (let i = 0; i < 30; i++) { const g = document.createElementNS(NS, 'g'), u = document.createElementNS(NS, 'use'), side = i % 2 ? 1 : -1, a = i * 12; g.setAttribute('transform', `rotate(${a} 200 200) translate(${200} ${30 + side * 13}) rotate(90) scale(${side} 1) translate(-13 -25)`); u.setAttribute('href', '#s-step'); u.setAttribute('width', 26); u.setAttribute('height', 50); g.append(u); ringEl.append(g); marks.push(g); }
  let walked = 0, own = false, resting = 0;
  const step = () => { if (resting) return; walked++; marks[walked - 1].classList.add('on'); c30.textContent = walked; if (!calm) { c30.classList.remove('bump'); c30.offsetWidth; c30.classList.add('bump'); } if (walked === 30) { resting = 1; setTimeout(() => { c30.textContent = '0円'; c30s.textContent = '証明できた'; cc.classList.add('done'); }, 420); setTimeout(() => { cc.classList.remove('done'); marks.forEach((m, i) => setTimeout(() => m.classList.remove('on'), calm ? 0 : i * 14)); walked = 0; c30.textContent = '0'; c30s.textContent = '押すと1歩'; resting = 0; }, 3400); } };
  $('#circle').addEventListener('click', () => { own = true; step(); }); let beat; seen($('#circle'), on => { clearInterval(beat); if (on && !calm) beat = setInterval(() => own || step(), 330); }, { threshold: .3 });

  /* ---- バーコード。指を動かすと、棒がのびる ---- */
  const code = $('.code'), bars = $('#bars'), laser = $('.laser'), W = [3, 1, 2, 4, 1, 3, 1, 1, 5, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 5, 1, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 5, 1, 2, 3];
  const bs = W.map(w => { const b = document.createElement('i'); b.style.width = w * 3.6 + 'px'; bars.append(b); return b; }); let px = null, xs = [], amp = 0, was = 0;
  code.addEventListener('pointermove', e => { px = e.clientX - code.getBoundingClientRect().left; }); code.addEventListener('pointerleave', () => px = null);
  const sizeBars = () => { xs = bs.map(b => b.offsetLeft + bars.offsetLeft); sizeBars.h = bars.offsetHeight; }; sizeBars(); addEventListener('resize', sizeBars); addEventListener('load', sizeBars); const hs = W.map(() => 1);
  whileSeen(code, t => { const c = t % 4200 / 4200, w = code.offsetWidth, sweep = c < .5 ? c * 2 : null; const x = px != null ? px : sweep != null ? sweep * (w + 160) - 80 : null; bs.forEach((b, i) => { const g = x == null ? 0 : Math.exp(-Math.pow((xs[i] - x) / 46, 2)); hs[i] += (1 - g * .34 - hs[i]) * .22; b.style.transform = `scaleY(${hs[i].toFixed(3)})`; }); laser.style.transform = `translateY(${(sizeBars.h * (.42 + .3 * Math.sin(t / 420))).toFixed(1)}px)`; const read = c > .46 && c < .92; if (read !== was) code.classList.toggle('read', was = read); });
  if (calm) code.classList.add('read');

  /* ---- 布団から洗面所まで ---- */
  const me = $('.me'), m100 = $('#m100'), man = $('.me svg'), legs = $$('.leg'), tag = $('.me b'); let popped = false;
  whileSeen($('#far'), t => { const c = t % 9000 / 9000, g = clamp(c / .74, 0, 1), wide = innerWidth >= 900, e = g, from = wide ? 27 : 27, to = wide ? 76 : 62, X = c > .96 ? from : from + (to - from) * e; me.style.transform = `translate3d(${X}%,0,0)`; me.style.opacity = c > .93 ? 0 : c < .02 ? c / .02 : 1; const n = g === 1 ? '0円' : Math.round(g * 30) + '歩'; if (m100.textContent !== n) m100.textContent = n; const s = Math.sin(t / 95); man.style.transform = g < 1 ? `translateY(${(-Math.abs(s) * 6).toFixed(1)}px) rotate(3deg)` : ''; legs.forEach((l, i) => l.style.transform = `rotate(${g < 1 ? (Math.cos(t / 95) * (i ? -26 : 26)).toFixed(1) : 0}deg)`); const done = g === 1 && c < .93; if (done !== popped) { popped = done; tag.style.background = done ? '#07804A' : ''; if (done) move(tag, [{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 800, easing: SOFT }); } });
  seen($('.end'), on => $('.end').classList.toggle('live2', on), { threshold: .35 });

  /* ---- 紹介動画。押したら読み込む。音は、押したら出る ---- */
  const box2 = $('#filmbox'), vid = $('video', box2), vol = $('.vol', box2), open = $('#film');
  if (box2.showModal) {
    open.addEventListener('click', e => { e.preventDefault(); if (!vid.src) vid.src = open.href; const b = open.getBoundingClientRect(); box2.showModal(); const v = box2.getBoundingClientRect(); move(box2, [{ transform: `translate(${b.left + b.width / 2 - v.left - v.width / 2}px,${b.top + b.height / 2 - v.top - v.height / 2}px) scale(.12)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: OUT }); vid.currentTime = 0; vid.play().catch(() => {}); });
    const mute = m => { vid.muted = m; vol.textContent = m ? '音を出す' : '音を消す'; vol.setAttribute('aria-pressed', !m); };
    vol.addEventListener('click', () => { mute(!vid.muted); vid.play().catch(() => {}); });
    $('.x', box2).addEventListener('click', () => box2.close()); box2.addEventListener('click', e => { if (e.target === box2) box2.close(); });
    vid.addEventListener('click', () => vid.paused ? vid.play() : vid.pause()); box2.addEventListener('close', () => { vid.pause(); mute(true); });
  }

  /* ---- 下の帯。あなたの時計で、起きる時刻まで ---- */
  const bar = $('#count'), cd = $('#cd'), ctx = $('#ctx'); bar.hidden = false;
  const cells = []; '00:00:00'.split('').forEach(ch => { if (ch === ':') { const s = document.createElement('s'); s.textContent = ':'; cd.append(s); } else { const u = document.createElement('u'), s = document.createElement('span'); s.textContent = '-'; u.append(s); cd.append(u); cells.push({ u, s, v: '-' }); } });
  const roll = (c, v, d) => { if (c.v === v) return; c.v = v; const old = c.s, s = document.createElement('span'); s.textContent = v; c.u.append(s); c.s = s; if (calm || document.hidden) return old.remove(); const o = { duration: 560, delay: d, easing: SOFT, fill: 'both' }; move(old, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], o).onfinish = () => old.remove(); move(s, [{ transform: 'translateY(100%)' }, { transform: 'none' }], o); };
  function count() { const now = new Date(), to = new Date(now); to.setHours(up.h, up.m, 0, 0); const tomorrow = to <= now; if (tomorrow) to.setDate(to.getDate() + 1); ctx.textContent = `${tomorrow ? 'あした' : 'きょう'}の${up.h}:${two(up.m)}まで`; const s = Math.max(0, Math.ceil((to - now) / 1000)); [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(two).join('').split('').forEach((v, i) => roll(cells[i], v, (5 - i) * 28)); }
  /* 帯は、表紙・明朝の1文・夜の場面では全部、ほかでは小さく。字やボタンに重なる所では、よける */
  const roomy = [hero, say, night], words = $$('h1,.lead,.cta,.soon,main h2,main h3,.steps,.phone .btn,.wip,.hd p,.lb,.huge,.why,.then,.mm,#amt,#line li,.txt p,.cc,.note,.study p,summary,details p,.end p,.end .pill,.foot p,.mincho,.dawn-cap,.dawn-sub,.dawn-num,.sink'); let tq = 0, back = 0;
  const tidy = () => {
    tq = 0; const H = innerHeight, W = innerWidth, wide = W >= 900, mid = H * .72, full = roomy.some(e => { const b = e.getBoundingClientRect(); return b.top < mid && b.bottom > mid; }); bar.classList.toggle('mini', !full);
    const w = full ? 262 : 138, x0 = full && !wide ? (W - w) / 2 : W - w - (wide ? 28 : 12), x1 = x0 + w, y0 = H - (wide ? 92 : 78), y1 = H - (wide ? 16 : 6);
    const hit = words.some(e => { const b = e.getBoundingClientRect(); return b.width && b.bottom > y0 && b.top < y1 && b.right > x0 && b.left < x1; });
    clearTimeout(back); if (hit) bar.classList.add('away'); else back = setTimeout(() => bar.classList.remove('away'), 160);
  };
  addEventListener('scroll', () => { if (!tq) tq = requestAnimationFrame(tidy); }, { passive: true }); addEventListener('resize', tidy); tidy();
  count(); const again = () => { count(); setTimeout(again, 1000 - Date.now() % 1000 + 4); }; setTimeout(again, 1000 - Date.now() % 1000 + 4);
})();
