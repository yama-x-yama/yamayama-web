/* Tactics Board pages: the board in the hero that goes through the eight
   sports, the little boards in the steps, the field explorer, and quiet
   scroll reveals. Every field, colour, name and arrangement comes from
   fields.js, exported from the app itself, so each line and each player is
   where the app puts it. */
(function () {
  'use strict';
  var F = window.TACTICS_FIELDS;
  var JA = (document.documentElement.lang || '').indexOf('ja') === 0;
  var LANG = JA ? 'ja' : 'en';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var FONT = "Inter,'Noto Sans JP',system-ui,sans-serif";
  var UI = { bg: '#0F1114', bar: '#181B20', border: '#2C313A', text: '#F2F3F5', muted: '#A1A7B3', accent: '#FFC53D', onAccent: '#241A00', rec: '#E5484D' };

  /* ---------- header + reveal ---------- */
  var top = document.querySelector('.top');
  if (top) {
    var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(function (n) { io.observe(n); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
  }
  if (!F) return;
  var IDS = Object.keys(F);

  /* ---------- drawing, as the app draws (board/FieldLayer, PieceShape) ---------- */
  function el(tag, attrs, html) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (html) n.innerHTML = html;
    return n;
  }
  function fieldMarkup(f) {
    return f.layers.map(function (l) {
      var color = f.palette[l[1]];
      if (!color) return '';
      if (!l[2]) return '<path d="' + l[0] + '" fill="' + color + '"/>';
      var cap = l[2] === 'boundary' ? 'square' : l[2] === 'posts' ? 'round' : 'butt';
      return '<path d="' + l[0] + '" fill="none" stroke="' + color + '" stroke-width="' + f.stroke[l[2]] + '" stroke-linecap="' + cap + '"/>';
    }).join('');
  }
  /* Outline and label colour that stays readable on the piece (the app's pieceInk). */
  function ink(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#16181D' : '#FFFFFF';
  }
  function labelSize(f, label) {
    var size = 1.9 * f.scale * f.grow, max = 3.0 * f.scale * f.grow, w = 0;
    for (var i = 0; i < label.length; i++) w += /[WM]/.test(label[i]) ? 0.9 : /[I1]/.test(label[i]) ? 0.42 : 0.68;
    return Math.min(size, max / w);
  }
  function pieceInner(f, p) {
    var out = 0.22 * f.scale;
    if (p.kind === 'ball') {
      var r = f.scale;
      return '<path d="' + f.ball.body + '" transform="scale(' + r + ')" fill="' + f.ball.color + '" stroke="' + f.ball.outline + '" stroke-width="0.176"/>' +
        '<path d="' + f.ball.seam + '" transform="scale(' + r + ')" fill="none" stroke="' + f.ball.outline + '" stroke-width="0.13"/>';
    }
    var R = 1.8 * f.scale * f.grow, fill = f.teams[p.team === 'b' ? 1 : 0], on = ink(fill);
    var s = '<circle r="' + R.toFixed(3) + '" fill="' + fill + '"/><circle r="' + (R - out / 2).toFixed(3) + '" fill="none" stroke="' + on + '" stroke-width="' + out.toFixed(3) + '"/>';
    if (p.label) {
      var z = labelSize(f, p.label);
      s += '<text y="' + (z * 0.36).toFixed(3) + '" text-anchor="middle" font-size="' + z.toFixed(3) + '" font-weight="700" fill="' + on + '" style="font-family:' + FONT + '">' + p.label + '</text>';
    }
    return s;
  }
  function pieces(list) {
    return list.map(function (p) { return { id: p[0], kind: p[1], team: p[2], label: p[3], x: p[4], y: p[5], on: p[6] }; });
  }
  function firstField(id) { return Object.keys(F[id].fields)[0]; }
  function arrangement(f, id) {
    if (id === f.startId) return pieces(f.start);
    var found = f.presets.filter(function (p) { return p[0] === id; })[0];
    return pieces(found[2]);
  }
  /* Puts pieces on a layer; the next call moves them, as tapping a preset does in the app. */
  function Board(layer, f) {
    this.layer = layer; this.f = f; this.nodes = {};
  }
  Board.prototype.show = function (list) {
    var seen = {}, self = this;
    list.forEach(function (p) {
      var n = self.nodes[p.id];
      seen[p.id] = true;
      if (!n) {
        n = self.nodes[p.id] = el('g', { 'class': 'piece' }, pieceInner(self.f, p));
        self.layer.appendChild(n);
      }
      n.style.opacity = '1';
      n.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    });
    // The ball is always on top.
    if (this.nodes.ball) this.layer.appendChild(this.nodes.ball);
    for (var id in this.nodes) if (!seen[id]) this.nodes[id].style.opacity = '0';
  };
  var clipN = 0;
  function boardSvg(f, view, label, slice) {
    var id = 'tbc' + (clipN++), v = view || f.view;
    var svg = el('svg', { viewBox: v.x + ' ' + v.y + ' ' + v.width + ' ' + v.height, preserveAspectRatio: 'xMidYMid ' + (slice ? 'slice' : 'meet'), role: 'img', 'aria-label': label });
    svg.innerHTML = '<clipPath id="' + id + '"><rect x="' + (f.view.x - 1) + '" y="' + (f.view.y - 1) + '" width="' + (f.view.width + 2) + '" height="' + (f.view.height + 2) + '"/></clipPath>' +
      '<g clip-path="url(#' + id + ')">' + fieldMarkup(f) + '</g><g class="ln"></g><g class="pcs"></g>';
    return svg;
  }

  /* ---------- hero: one board, eight sports ---------- */
  /* The arrangements each sport goes through after the one a new board opens on. */
  var TOUR = {
    netball: ['circleFeed', 'zone'], handball: ['attack33', 'defence51'], fieldhockey: ['penaltyCorner', 'fullPress'],
    waterpolo: ['powerPlay', 'zoneDrop'], ultimate: ['verticalStack', 'cup'], gaelic: ['kickOut', 'arcAttack'],
    floorball: ['freeHit', 'powerPlay'], aussierules: ['kickIn', 'zoneDefence']
  };
  var hero = document.getElementById('hero-board');
  if (hero) buildHero(hero);

  function buildHero(host) {
    var T = JA ? ['動かす', '描く', '消す', '駒', 'プリセット'] : ['Move', 'Draw', 'Erase', 'Pieces', 'Presets'];
    var txt = function (x, y, size, weight, fill, s, extra) {
      return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" ' + (extra || '') + ' style="font-family:' + FONT + '">' + s + '</text>';
    };
    var svg = el('svg', { viewBox: '0 0 390 844', role: 'img', 'aria-label': JA ? '競技を切り替えると、フィールドと選手の配置が変わるアプリの画面' : 'The app: switching sport changes the field and the players on it' });
    var icons = [
      '<path d="M0-7v14M-7 0h14M0-7l-2.5 2.5M0-7l2.5 2.5M0 7l-2.5-2.5M0 7l2.5-2.5M-7 0l2.5-2.5M-7 0l2.5 2.5M7 0l-2.5-2.5M7 0l-2.5 2.5"/>',
      '<path d="M-6 6l2-6 8-8 4 4-8 8z"/>',
      '<path d="M-7 4l7-9 6 5-6 7h-5zM-1 7h8"/>',
      '<circle cx="-3" cy="-2" r="3.2"/><circle cx="4" cy="3" r="3.2"/>',
      '<circle cx="-5" cy="-5" r="1.9"/><circle cx="5" cy="-5" r="1.9"/><circle cx="0" cy="0" r="1.9"/><circle cx="-5" cy="5" r="1.9"/><circle cx="5" cy="5" r="1.9"/>'
    ];
    var tools = T.map(function (name, i) {
      var x = 36 + i * 58, on = i === 4;
      return (on ? '<rect x="' + (x - 21) + '" y="786" width="42" height="26" rx="13" fill="' + UI.accent + '"/>' : '') +
        '<g transform="translate(' + x + ',799)" fill="none" stroke="' + (on ? UI.onAccent : UI.text) + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + icons[i] + '</g>' +
        txt(x, 827, 9.5, on ? 700 : 500, on ? UI.text : UI.muted, name, 'text-anchor="middle"');
    }).join('');
    svg.innerHTML =
      '<rect width="390" height="844" fill="' + UI.bg + '"/>' +
      txt(40, 35, 16, 600, '#fff', '9:41') +
      '<g fill="#fff"><rect x="300" y="25" width="3.5" height="6" rx="1"/><rect x="306" y="22.5" width="3.5" height="8.5" rx="1"/><rect x="312" y="20" width="3.5" height="11" rx="1"/><rect x="318" y="17.5" width="3.5" height="13.5" rx="1"/><rect x="330" y="18" width="24" height="12" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".5"/><rect x="332" y="20" width="18" height="8" rx="2"/></g>' +
      '<rect x="12" y="54" width="176" height="44" rx="12" fill="' + UI.bar + '" stroke="' + UI.border + '"/>' +
      '<text id="tb-sport" x="24" y="73" font-size="14" font-weight="700" fill="' + UI.text + '" style="font-family:' + FONT + '"></text>' +
      '<text id="tb-field" x="24" y="89" font-size="11" fill="' + UI.muted + '" style="font-family:' + FONT + '"></text>' +
      '<path d="M168 73l5 5 5-5" fill="none" stroke="' + UI.muted + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="' + UI.text + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M252 66l-5 5 5 5M247 71h11a6 6 0 0 1 0 12h-4"/><path d="M292 66l5 5-5 5M297 71h-11a6 6 0 0 0 0 12h4" stroke-opacity=".35"/><path d="M322 69h16M322 76h16M322 83h16"/><path d="M358 70h16M358 82h16"/><circle cx="363" cy="70" r="2.6" fill="' + UI.bg + '"/><circle cx="369" cy="82" r="2.6" fill="' + UI.bg + '"/></g>' +
      '<g id="tb-area"></g>' +
      '<g id="tb-cap"><rect id="tb-capbg" y="718" height="34" rx="17" fill="' + UI.bg + '" fill-opacity=".86" stroke="' + UI.border + '"/><text id="tb-captext" x="195" y="740" text-anchor="middle" font-size="14" font-weight="700" fill="' + UI.text + '" style="font-family:' + FONT + '"></text></g>' +
      '<rect y="774" width="390" height="70" fill="' + UI.bar + '"/>' + tools +
      '<circle cx="352" cy="806" r="19" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="352" cy="806" r="14.5" fill="' + UI.rec + '"/>';
    host.appendChild(svg);
    var q = function (id) { return svg.querySelector('#' + id); };
    var area = q('tb-area'), AY = 106, AH = 668;
    var buttons = [].slice.call(document.querySelectorAll('.sport-pick [data-sport]'));
    var pauseBtn = document.querySelector('.hero-pause');
    var sport, board, step, timer = 0, visible = true, stopped = reduce, chosen = false;

    function caption(name) {
      var t = q('tb-captext');
      t.textContent = name;
      var w = Math.min(340, (t.getComputedTextLength ? t.getComputedTextLength() : name.length * 9) + 34);
      q('tb-capbg').setAttribute('x', String(195 - w / 2));
      q('tb-capbg').setAttribute('width', String(w));
    }
    function setSport(id) {
      sport = id; step = 0;
      var f = F[id].fields[firstField(id)], v = f.view, names = F[id].names[LANG];
      var S = Math.min(390 / v.width, AH / v.height);
      var g = el('g', { 'class': 'fade' });
      var inner = el('g', { transform: 'translate(' + (195 - (v.x + v.width / 2) * S) + ',' + (AY + AH / 2 - (v.y + v.height / 2) * S) + ') scale(' + S + ')' }, fieldMarkup(f) + '<g class="pcs"></g>');
      g.innerHTML = '<clipPath id="tb-clip"><rect y="' + AY + '" width="390" height="' + AH + '"/></clipPath><rect y="' + AY + '" width="390" height="' + AH + '" fill="' + f.palette.surround + '"/>';
      var clip = el('g', { 'clip-path': 'url(#tb-clip)' });
      clip.appendChild(inner); g.appendChild(clip);
      area.innerHTML = ''; area.appendChild(g);
      board = new Board(inner.querySelector('.pcs'), f);
      board.show(arrangement(f, f.startId));
      q('tb-sport').textContent = names.name;
      // A long name shrinks to fit the button, as in the app.
      var n = q('tb-sport'); n.setAttribute('font-size', '14');
      var w = n.getComputedTextLength ? n.getComputedTextLength() : 0;
      if (w > 136) n.setAttribute('font-size', String(14 * 136 / w));
      q('tb-field').textContent = names.fields[firstField(id)];
      caption(names.presets[f.startId]);
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sport') === id ? 'true' : 'false'); });
    }
    function next() {
      var f = board.f, list = TOUR[sport];
      if (step < list.length) {
        board.show(arrangement(f, list[step]));
        caption(F[sport].names[LANG].presets[list[step]]);
        step++;
      } else if (chosen) {
        step = 0;
        board.show(arrangement(f, f.startId));
        caption(F[sport].names[LANG].presets[f.startId]);
      } else {
        setSport(ORDER[(ORDER.indexOf(sport) + 1) % ORDER.length]);
      }
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (!stopped && visible && !document.hidden) timer = setTimeout(next, 1900);
    }
    var ORDER = buttons.map(function (b) { return b.getAttribute('data-sport'); });
    if (!ORDER.length) ORDER = IDS.slice();
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { chosen = true; setSport(b.getAttribute('data-sport')); schedule(); });
    });
    function paintPause() {
      if (!pauseBtn) return;
      pauseBtn.textContent = stopped ? (JA ? '再生する' : 'Play') : (JA ? '止める' : 'Pause');
    }
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.addEventListener('click', function () { stopped = !stopped; paintPause(); schedule(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; schedule(); }).observe(host);
    }
    document.addEventListener('visibilitychange', schedule);
    paintPause();
    setSport(ORDER[0]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (step === 0) caption(q('tb-captext').textContent); });
    schedule();
  }

  /* ---------- step 1: the eight fields ---------- */
  document.querySelectorAll('[data-thumbs]').forEach(function (host) {
    IDS.forEach(function (id) {
      var f = F[id].fields[firstField(id)];
      var cell = document.createElement('div');
      cell.style.background = f.palette.surround;
      cell.appendChild(boardSvg(f, null, F[id].names[LANG].name));
      host.appendChild(cell);
    });
  });

  /* ---------- steps 2 and 3: one play, recorded and sent ----------
     Floorball's half rink, from the set attack a new board opens on: LD passes
     across, RD drives down the right, LW comes into the slot and finishes
     first time. No two players come closer than 2 m, and no ball passes over
     a player it is not meant for. */
  var PLAY = [
    { dur: 900, pass: 'a3', bend: [10, 14.3] },
    { dur: 1300, moves: { a3: [16.2, 8.9], b5: [14.3, 9.8], b1: [10.75, 4.0] }, runs: [['a3', [16.6, 11.8]]] },
    { dur: 1200, moves: { a5: [7.0, 8.3], b3: [9.6, 6.3], b2: [13.7, 6.7] }, runs: [['a5', [4.6, 8.4]]] },
    { dur: 650, pass: 'a5', bend: [11.6, 8.4] },
    { dur: 900, shot: [9.65, 3.1], bend: [8.4, 5.3] }
  ];
  function curve(a, c, b, t) {
    return [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  }
  var maskN = 0;
  function addLine(layer, f, a, c, b, color, style) {
    var D = f.scale, LINE = 0.38 * D, HEAD = 2 * D;
    var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var tip = [b[0] + ux * HEAD * 0.25, b[1] + uy * HEAD * 0.25], base = [tip[0] - ux * HEAD, tip[1] - uy * HEAD], h = HEAD / 2;
    var d = 'M' + a.join(' ') + 'Q' + c.join(' ') + ' ' + b.join(' '), id = 'tbm' + (maskN++);
    var dash = style === 'pass' ? ' stroke-width="' + LINE + '" stroke-dasharray="' + 1.5 * D + ' ' + 1.2 * D + '"' : style === 'shot' ? ' stroke-width="' + LINE * 1.45 + '" stroke-dasharray="' + 0.01 * D + ' ' + 1.25 * D + '"' : ' stroke-width="' + LINE + '"';
    var g = el('g', {}, '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="' + f.view.x + '" y="' + f.view.y + '" width="' + f.view.width + '" height="' + f.view.height + '"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + 1.7 * D + '" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>' +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-linecap="round"' + dash + ' mask="url(#' + id + ')"/>' +
      '<path class="hd" opacity="0" fill="' + color + '" d="M' + tip.join(' ') + 'L' + (base[0] - uy * h) + ' ' + (base[1] + ux * h) + 'L' + (base[0] + uy * h) + ' ' + (base[1] - ux * h) + 'Z"/>');
    layer.appendChild(g);
    var reveal = g.querySelector('mask path'), head = g.querySelector('.hd');
    return function (u) { reveal.setAttribute('stroke-dashoffset', String(1 - u)); head.setAttribute('opacity', u > 0.92 ? '1' : '0'); };
  }
  document.querySelectorAll('[data-board]').forEach(function (host) {
    var f = F.floorball.fields.half, R = 1.8 * f.scale * f.grow, HEAD = 2 * f.scale;
    var v = { x: f.view.x, y: f.view.y, width: f.view.width, height: 19.7 };
    var svg = boardSvg(f, v, host.getAttribute('data-label') || '', true);
    host.style.background = f.palette.surround;
    host.appendChild(svg);
    var ln = svg.querySelector('.ln'), pcs = svg.querySelector('.pcs');
    var nodes = {}, pos, ball, carrier, off;
    pieces(f.start).forEach(function (p) { nodes[p.id] = el('g', {}, pieceInner(f, p)); pcs.appendChild(nodes[p.id]); });
    function put(id, p) { nodes[id].setAttribute('transform', 'translate(' + p[0].toFixed(3) + ' ' + p[1].toFixed(3) + ')'); }
    function reset() {
      pos = {}; ln.innerHTML = '';
      pieces(f.start).forEach(function (p) { if (p.kind === 'ball') { ball = [p.x, p.y]; carrier = p.on; } else { pos[p.id] = [p.x, p.y]; put(p.id, pos[p.id]); } });
      off = [ball[0] - pos[carrier][0], ball[1] - pos[carrier][1]];
      put('ball', ball);
    }
    function held(id) { return [pos[id][0] + off[0], pos[id][1] + off[1]]; }
    function cutBack(c, b, by) { var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1; return [b[0] - dx / L * by, b[1] - dy / L * by]; }
    var white = f.palette.line || '#FFFFFF', yellow = '#FFD21F';
    var run = null;
    function begin(st) {
      var from = {}, draw = [], a = ball.slice(), to = null;
      for (var id in st.moves || {}) from[id] = pos[id].slice();
      (st.runs || []).forEach(function (r) { draw.push(addLine(ln, f, from[r[0]], r[1], cutBack(r[1], st.moves[r[0]], R + 0.15 + HEAD / 4), white, 'run')); });
      if (st.pass) { to = held(st.pass); draw.push(addLine(ln, f, a, st.bend, cutBack(st.bend, pos[st.pass], R + 0.135 + HEAD / 4), yellow, 'pass')); }
      if (st.shot) { to = st.shot; draw.push(addLine(ln, f, a, st.bend, cutBack(st.bend, to, f.scale + 0.06 + HEAD / 4), white, 'shot')); }
      run = function (u) {
        var e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        for (var id2 in from) {
          var via = (st.runs || []).filter(function (r) { return r[0] === id2; })[0], b = st.moves[id2];
          pos[id2] = via ? curve(from[id2], via[1], b, e) : [from[id2][0] + (b[0] - from[id2][0]) * e, from[id2][1] + (b[1] - from[id2][1]) * e];
          put(id2, pos[id2]);
        }
        draw.forEach(function (d) { d(Math.min(1, u * 1.08)); });
        if (to) { ball = curve(a, st.bend, to, e); if (u >= 1) carrier = st.pass || null; } else if (carrier) ball = held(carrier);
        put('ball', ball);
      };
    }
    reset();
    if (host.getAttribute('data-board') === 'video' || reduce) {
      PLAY.forEach(function (st) { begin(st); run(1); });
      if (host.getAttribute('data-board') === 'video') {
        var cx = v.x + v.width / 2, cy = v.y + v.height / 2;
        svg.insertAdjacentHTML('beforeend', '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="#08090B" opacity=".45"/><circle cx="' + cx + '" cy="' + cy + '" r="3.4" fill="' + UI.accent + '"/><path d="M' + (cx - 1.02) + ' ' + (cy - 1.58) + 'L' + (cx + 1.75) + ' ' + cy + 'L' + (cx - 1.02) + ' ' + (cy + 1.58) + 'Z" fill="' + UI.onAccent + '"/><rect x="' + (v.x + 1.1) + '" y="' + (v.y + v.height - 3.4) + '" width="5" height="2.2" rx="1.1" fill="#08090B" opacity=".8"/><text x="' + (v.x + 3.6) + '" y="' + (v.y + v.height - 1.9) + '" text-anchor="middle" font-size="1.16" font-weight="700" fill="#fff" style="font-family:' + FONT + '">MP4</text>');
      }
      return;
    }
    var i = -1, t0 = 0, wait = 900, raf = 0, on = false, last = 0;
    function frame(ts) {
      if (!on) return;
      var dt = Math.min(60, ts - last); last = ts;
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) { i++; if (i >= PLAY.length) { i = -1; reset(); wait = 900; } else { begin(PLAY[i]); t0 = 0; } }
      } else {
        t0 += dt;
        var u = Math.min(1, t0 / PLAY[i].dur);
        run(u);
        if (u >= 1) wait = i === PLAY.length - 1 ? 2200 : 220;
      }
      raf = requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        on = es[0].isIntersecting;
        cancelAnimationFrame(raf);
        if (on) { last = performance.now(); raf = requestAnimationFrame(frame); }
      }).observe(host);
    }
  });

  /* ---------- explorer: sport, field, arrangement ---------- */
  var root = document.getElementById('explorer');
  if (root) (function () {
    var stage = root.querySelector('.stage'), spec = root.querySelector('.spec');
    var sportTabs = [].slice.call(root.querySelectorAll('[data-sport]'));
    var fieldBox = root.querySelector('.fields'), boxes = {}, labels = {};
    ['setPiece', 'attack', 'defense'].forEach(function (g) { boxes[g] = root.querySelector('[data-sets="' + g + '"]'); labels[g] = root.querySelector('[data-label-for="' + g + '"]'); });
    var id, board;
    function press(list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', b === on ? 'true' : 'false'); }); }
    function button(cls, text, click) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = cls; b.textContent = text;
      b.addEventListener('click', click);
      return b;
    }
    function setField(type) {
      var f = F[id].fields[type], names = F[id].names[LANG], w = f.view.width / f.view.height;
      stage.style.background = f.palette.surround;
      stage.style.aspectRatio = f.view.width + ' / ' + f.view.height;
      stage.style.width = 'min(100%, ' + (w > 1 ? '480px' : '420px') + ', calc((100svh - 150px) * ' + w.toFixed(4) + '))';
      stage.innerHTML = '';
      var svg = boardSvg(f, null, names.name + ', ' + names.fields[type]);
      svg.setAttribute('class', 'fade');
      stage.appendChild(svg);
      board = new Board(svg.querySelector('.pcs'), f);
      board.show(arrangement(f, f.startId));
      spec.textContent = names.fields[type] + (JA ? ' · 1チーム' + f.players + '人' : ' · ' + f.players + ' a side');
      var all = [];
      var add = function (group, pid) {
        var b = button('chip', names.presets[pid], function () { board.show(arrangement(f, pid)); press(all, b); });
        all.push(b); boxes[group].appendChild(b);
      };
      for (var g in boxes) boxes[g].innerHTML = '';
      add(f.startGroup, f.startId);
      f.presets.forEach(function (p) { if (p[0] !== f.startId) add(p[1], p[0]); });
      press(all, all[0]);
      for (var g2 in boxes) labels[g2].hidden = !boxes[g2].children.length;
    }
    function setSport(next) {
      id = next;
      press(sportTabs, sportTabs.filter(function (b) { return b.getAttribute('data-sport') === next; })[0]);
      fieldBox.innerHTML = '';
      var types = Object.keys(F[id].fields), made = [];
      types.forEach(function (type) {
        var b = button('tab', F[id].names[LANG].fields[type], function () { press(made, b); setField(type); });
        made.push(b); fieldBox.appendChild(b);
      });
      press(made, made[0]);
      setField(types[0]);
    }
    sportTabs.forEach(function (b) { b.addEventListener('click', function () { setSport(b.getAttribute('data-sport')); }); });
    setSport(sportTabs[0].getAttribute('data-sport'));
  })();
})();
