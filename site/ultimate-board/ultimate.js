/* Ultimate Board pages: the moving play in the hero, the little boards in
   the steps, the field explorer, and quiet scroll reveals. The field and every
   arrangement come from fields.js, which is exported from the app's own
   specs, so every line and every player is where the app puts it. */
(function () {
  'use strict';
  var F = window.ULTIMATE_FIELDS;
  var JA = (document.documentElement.lang || '').indexOf('ja') === 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* The app's colours (src/board/theme.ts): a grass field, the end zones a
     shade darker, darker grass round it, orange corner cones, team 1 blue and
     team 2 red with white labels, a white disc with a dark rim and ring, and
     near-black chrome with a violet accent. */
  var C = {
    surround: '#24592A', turf: '#3C8D45', shade: '#347C3C', cones: '#FF8A1F',
    a: '#1E6FE0', b: '#D93A3A', ball: '#F7F7F2', ballOutline: '#243238', pass: '#FFD21F',
    accent: '#A98BFF', onAccent: '#1A0F33', rec: '#E5484D', text: '#F1EEF7', muted: '#A39CB3',
    bg: '#0E0C14', bar: '#15121D', border: '#2A2536'
  };
  /* The app's own sizes (metres, src/core/scale.ts and model/types.ts, at a
     draw scale of 0.7): a player is 1.26 m in radius, the disc 0.7 m, a
     piece's outline 0.154 m. */
  var R = 1.26, BALL_R = 0.7, OUTLINE = 0.154;
  var FONT = "Inter,'Noto Sans JP',system-ui,sans-serif";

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
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }
  if (!F) return;

  /* ---------- drawing helpers ---------- */
  /* In the order and widths of the app's FieldLayer: the grass, the end zones
     a shade darker, the brick marks, the heavy goal lines, the boundary, and
     the eight orange cones at the corners of the field and the end zones. */
  function fieldMarkup(f) {
    var p = f.paths;
    var path = function (d, attrs) { return d ? '<path d="' + d + '" ' + attrs + '/>' : ''; };
    return '<rect x="0" y="0" width="' + f.w + '" height="' + f.l + '" fill="' + C.turf + '"/>' +
      path(p.shade, 'fill="' + C.shade + '"') +
      path(p.normal, 'fill="none" stroke="#fff" stroke-width="0.154"') +
      path(p.heavy, 'fill="none" stroke="#fff" stroke-width="0.28"') +
      path(p.boundary, 'fill="none" stroke="#fff" stroke-width="0.252" stroke-linecap="square"') +
      path(p.fill, 'fill="#fff"') +
      path(p.cones, 'fill="' + C.cones + '"');
  }
  /* Outline and label colour that stays readable on the piece (the app's
     pieceInk): white on both the blue and the red team. */
  function ink(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#16181D' : '#fff';
  }
  function labelSize(label) {
    return R * (label.length > 2 ? 0.72 : label.length > 1 ? 0.92 : 1.15);
  }
  function pieceInner(kind, team, label) {
    if (kind === 'ball') {
      // A flying disc seen from above: round, white, with a dark rim and a ring inside it, as the app draws it.
      return '<circle r="' + BALL_R + '" fill="' + C.ball + '" stroke="' + C.ballOutline + '" stroke-width="' + (OUTLINE * 0.8).toFixed(3) + '"/>' +
        '<circle r="' + (BALL_R * 0.62).toFixed(3) + '" fill="none" stroke="' + C.ballOutline + '" stroke-width="' + (OUTLINE * 0.6).toFixed(3) + '"/>';
    }
    var fill = team === 'b' ? C.b : C.a, on = ink(fill);
    var s = '<circle r="' + R + '" fill="' + fill + '"/>' +
      '<circle r="' + (R - OUTLINE / 2).toFixed(4) + '" fill="none" stroke="' + on + '" stroke-width="' + OUTLINE + '"/>';
    if (label) {
      s += '<text y="' + (labelSize(label) * 0.36).toFixed(3) + '" text-anchor="middle" font-size="' + labelSize(label).toFixed(3) +
        '" font-weight="700" fill="' + on + '" style="font-family:' + FONT + '">' + label + '</text>';
    }
    return s;
  }
  function el(tag, attrs, html) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (html) n.innerHTML = html;
    return n;
  }
  function presetOf(f, id) {
    return f.presets.filter(function (p) { return p.id === id; })[0];
  }
  function arrowHead(c, b, color) {
    var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, s = 0.933;
    var tip = [b[0] + ux * 0.14, b[1] + uy * 0.14];
    var l = [tip[0] - ux * s * 1.5 - uy * s * 0.75, tip[1] - uy * s * 1.5 + ux * s * 0.75];
    var r = [tip[0] - ux * s * 1.5 + uy * s * 0.75, tip[1] - uy * s * 1.5 - ux * s * 0.75];
    return '<path d="M' + tip.join(' ') + 'L' + l.join(' ') + 'L' + r.join(' ') + 'Z" fill="' + color + '"/>';
  }
  /* The app's three free notations: a run is solid, a pass dashed, a huck
     (a long throw) dotted. */
  function lineStyle(style) {
    if (style === 'pass') return ' stroke-width="0.266" stroke-dasharray="1.05 0.84"';
    if (style === 'huck') return ' stroke-width="0.386" stroke-dasharray="0.007 0.875"';
    return ' stroke-width="0.266"';
  }
  function trimmed(a, c, b, cut) {
    var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1;
    return [b[0] - dx / L * cut, b[1] - dy / L * cut];
  }
  var maskN = 0;
  /* Adds a line to `layer` and returns a function that reveals it up to u (0..1). */
  function addLine(layer, a, c, b, color, style) {
    var d = 'M' + a.join(' ') + 'Q' + c.join(' ') + ' ' + b.join(' ');
    var id = 'ubm' + (maskN++);
    var g = el('g', {});
    g.innerHTML =
      '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-4" y="-4" width="45" height="108"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="1.16" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>' +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-linecap="round"' + lineStyle(style) + ' mask="url(#' + id + ')"/>' +
      '<g class="hd" opacity="0">' + arrowHead(c, b, color) + '</g>';
    layer.appendChild(g);
    var reveal = g.querySelector('mask path');
    var head = g.querySelector('.hd');
    return function (u) {
      reveal.setAttribute('stroke-dashoffset', String(1 - u));
      head.setAttribute('opacity', u > 0.92 ? '1' : '0');
    };
  }

  /* ---------- the play shown in the hero and in step 2 ----------
     From the vertical stack: C1 breaks out of the front of the stack, under
     and out to the open side, and H1 throws to them; then C4 goes deep from
     the back of the stack and C1 hucks it to them in the end zone. Team "a"
     (blue) attacks the top end zone. At each throw the thrower's marker is
     within 3 m of them, as the rules ask, and nobody runs through anybody.
     A runner follows the curve of their run line. */
  var PLAY = [
    { dur: 1300,
      moves: { a4: [28.5, 39.5], b4: [26.4, 37.6] },
      runs: [['a4', [22, 40]]] },
    { dur: 650, pass: 'a4' },
    { dur: 1300,
      moves: { a7: [17, 6], b7: [19.8, 9.6] },
      runs: [['a7', [15.5, 16]]] },
    { dur: 1000, huck: 'a7', bend: [31, 22] }
  ];
  /* Where the disc sits in the hand of whoever carries it: as the app puts it
     in H1's hand, on the forehand side, in the half field's vertical stack. */
  var BALL_OFF = (function () {
    var at = {}, ball;
    F.half.start.forEach(function (p) { at[p[0]] = p; if (p[1] === 'ball') ball = p; });
    var c = ball && at[ball[6]];
    return c ? [ball[4] - c[4], ball[5] - c[5]] : [R, 0];
  })();
  /* Who holds the disc at the start of the play. */
  var FIRST = (function () {
    var who = null;
    F.half.start.forEach(function (p) { if (p[1] === 'ball' && p[6]) who = p[6]; });
    return who;
  })();
  /* A point on the quadratic curve from a through c to b. */
  function curve(a, c, b, t) {
    return [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  }
  /* The curve a throw takes: a pass sags a little, a huck follows its bend. */
  function throwCurve(from, to, st) {
    if (st.bend) return st.bend;
    return [(from[0] + to[0]) / 2 + 0.6, (from[1] + to[1]) / 2 + 0.6];
  }

  /* ---------- hero: a play recorded move by move ---------- */
  var hero = document.getElementById('hero-board');
  if (hero) buildHero(hero);

  function buildHero(host) {
    var f = F.half;
    var preset = { pieces: f.start };
    // The half field fills the width of the screen; darker grass fills the
    // board area above and below it (390 x 622.4 from y 104), as in the app.
    var S = 390 / 43, OX = 3 * S, OY = 104 + (622.4 - 56 * S) / 2 + 3 * S;
    var v = { x: -OX / S, y: (104 - OY) / S, width: 390 / S, height: 622.4 / S };
    var t = JA
      ? { title: '新しいプレー', field: 'アルティメット・ハーフ', moves: ['動かす', '描く', '消す', '駒'] }
      : { title: 'New play', field: 'Ultimate · half field', moves: ['Move', 'Draw', 'Erase', 'Pieces'] };

    var svg = el('svg', { viewBox: '0 0 390 844', role: 'img', 'aria-label': JA
      ? '駒を動かしてプレーを記録していくアプリの画面'
      : 'The app recording a play as pieces are moved' });
    svg.innerHTML =
      '<rect width="390" height="844" fill="' + C.bg + '"/>' +
      // status bar
      '<text x="40" y="35" font-size="16" font-weight="600" fill="#fff" style="font-family:' + FONT + '">9:41</text>' +
      '<g fill="#fff"><rect x="300" y="25" width="3.5" height="6" rx="1"/><rect x="306" y="22.5" width="3.5" height="8.5" rx="1"/><rect x="312" y="20" width="3.5" height="11" rx="1"/><rect x="318" y="17.5" width="3.5" height="13.5" rx="1"/>' +
      '<rect x="330" y="18" width="24" height="12" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".5"/><rect x="332" y="20" width="18" height="8" rx="2"/><rect x="355.5" y="22" width="2" height="4" rx="1" fill-opacity=".5"/></g>' +
      // app bar
      '<text x="18" y="72" font-size="16" font-weight="700" fill="' + C.text + '" style="font-family:' + FONT + '">' + t.title + '</text>' +
      '<text x="18" y="89" font-size="11.5" fill="' + C.muted + '" style="font-family:' + FONT + '">' + t.field + '</text>' +
      '<g fill="none" stroke="' + C.text + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M268 66 l-5 5 5 5 M263 71 h11 a6 6 0 0 1 0 12 h-4"/>' +
      '<path d="M302 66 l5 5 -5 5 M307 71 h-11 a6 6 0 0 0 0 12 h4" stroke-opacity=".35"/>' +
      '<circle cx="334" cy="76" r="9"/><path d="M331 73.5 a3 3 0 1 1 4 2.8 c-1 .4 -1 1 -1 2"/><circle cx="334" cy="81.2" r=".4" fill="' + C.text + '"/>' +
      '<path d="M356 70 h16 M356 82 h16"/><circle cx="361" cy="70" r="2.6" fill="' + C.bg + '"/><circle cx="367" cy="82" r="2.6" fill="' + C.bg + '"/></g>' +
      // board: the app clips the field a metre outside the view, so the half ends just past its edge
      '<g id="ub-board" transform="translate(' + OX + ',' + OY + ') scale(' + S + ')">' +
      '<clipPath id="ub-hero-clip"><rect x="' + (f.view.x - 1) + '" y="' + (f.view.y - 1) + '" width="' + (f.view.width + 2) + '" height="' + (f.view.height + 2) + '"/></clipPath>' +
      '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="' + C.surround + '"/>' +
      '<g clip-path="url(#ub-hero-clip)">' + fieldMarkup(f) + '</g>' +
      '<g id="ub-lines"></g><g id="ub-pieces"></g>' +
      '<circle id="ub-flash" cx="0" cy="0" r="' + BALL_R + '" fill="none" stroke="' + C.ball + '" stroke-width="0.22" opacity="0"/>' +
      '<rect id="ub-rec" x="' + (v.x + 0.1) + '" y="' + (v.y + 0.1) + '" width="' + (v.width - 0.2) + '" height="' + (v.height - 0.2) + '" fill="none" stroke="' + C.rec + '" stroke-width="0.23" opacity="0"/>' +
      '</g>' +
      // transport row
      '<g fill="none" stroke="' + C.text + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".55">' +
      '<path d="M18 742 l10 7 -10 7 z" fill="' + C.text + '" stroke="none"/>' +
      '<path d="M78 744 h12 l-3 -3 M90 754 h-12 l3 3"/>' +
      '<path d="M108 743 h12 M111 743 v-2 h6 v2 M110 743 l1 14 h6 l1 -14"/></g>' +
      '<text x="44" y="754" font-size="12.5" font-weight="700" fill="' + C.text + '" opacity=".55" style="font-family:' + FONT + '">1x</text>' +
      '<g id="ub-chips"></g>' +
      // toolbar
      '<rect x="0" y="776" width="390" height="68" fill="' + C.bar + '"/>' +
      '<g id="ub-tools" style="font-family:' + FONT + '" font-size="10" text-anchor="middle"></g>' +
      '<circle id="ub-ring" cx="352" cy="806" r="23" fill="none" stroke="' + C.rec + '" stroke-width="2" opacity="0"/>' +
      '<circle cx="352" cy="806" r="19" fill="none" stroke="#fff" stroke-width="2.5"/>' +
      '<circle id="ub-btn" cx="352" cy="806" r="14.5" fill="' + C.rec + '"/>' +
      '<rect x="128" y="834" width="134" height="4.5" rx="2.25" fill="#fff" opacity=".9"/>';
    host.appendChild(svg);

    // toolbar items
    var tools = svg.querySelector('#ub-tools');
    var icons = [
      '<path d="M0 -7 v14 M-7 0 h14 M0 -7 l-2.5 2.5 M0 -7 l2.5 2.5 M0 7 l-2.5 -2.5 M0 7 l2.5 -2.5 M-7 0 l2.5 -2.5 M-7 0 l2.5 2.5 M7 0 l-2.5 -2.5 M7 0 l2.5 2.5"/>',
      '<path d="M-6 6 l2 -6 8 -8 4 4 -8 8 z"/>',
      '<path d="M-7 4 l7 -9 6 5 -6 7 h-5 z M-1 7 h8"/>',
      '<circle cx="-3" cy="-2" r="3.2"/><circle cx="4" cy="3" r="3.2"/>'
    ];
    t.moves.forEach(function (name, i) {
      var x = 38 + i * 62, on = i === 0;
      tools.insertAdjacentHTML('beforeend',
        (on ? '<rect x="' + (x - 20) + '" y="788" width="40" height="22" rx="11" fill="' + C.accent + '"/>' : '') +
        '<g transform="translate(' + x + ',799)" fill="none" stroke="' + (on ? C.onAccent : C.text) + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="' + (on ? 1 : 0.7) + '">' + icons[i] + '</g>' +
        '<text x="' + x + '" y="826" fill="' + (on ? C.text : C.muted) + '">' + name + '</text>');
    });

    // pieces
    var layer = svg.querySelector('#ub-pieces');
    var nodes = {}, home = {};
    preset.pieces.forEach(function (p) {
      if (p[1] === 'ball') return;
      home[p[0]] = [p[4], p[5]];
      var g = el('g', {}, pieceInner(p[1], p[2], p[3]));
      layer.appendChild(g);
      nodes[p[0]] = g;
    });
    var ballNode = el('g', {}, pieceInner('ball'));
    layer.appendChild(ballNode);

    var lines = svg.querySelector('#ub-lines');
    var chipsG = svg.querySelector('#ub-chips');
    var board = svg.querySelector('#ub-board');
    var rec = svg.querySelector('#ub-rec');
    var ring = svg.querySelector('#ub-ring');
    var btn = svg.querySelector('#ub-btn');
    var flash = svg.querySelector('#ub-flash');

    function chips(n) {
      var s = '';
      for (var i = 1; i <= n; i++) {
        var x = 142 + (i - 1) * 33, on = i === n;
        s += '<circle cx="' + x + '" cy="750" r="14.5" fill="' + (on ? C.accent : C.bar) + '" stroke="' + (on ? C.accent : C.border) + '" stroke-width="1.5"/>' +
          '<text x="' + x + '" y="755" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + (on ? C.onAccent : C.text) + '" style="font-family:' + FONT + '">' + i + '</text>';
      }
      chipsG.innerHTML = s;
    }

    var pos, ball, carrier;
    function place(id, p) { nodes[id].setAttribute('transform', 'translate(' + p[0].toFixed(3) + ' ' + p[1].toFixed(3) + ')'); }
    function placeBall(p) { ballNode.setAttribute('transform', 'translate(' + p[0].toFixed(3) + ' ' + p[1].toFixed(3) + ')'); }
    function held(id) { return [pos[id][0] + BALL_OFF[0], pos[id][1] + BALL_OFF[1]]; }
    function reset() {
      pos = {};
      for (var id in home) { pos[id] = home[id].slice(); place(id, pos[id]); }
      // The vertical stack: H1 has the disc.
      carrier = FIRST;
      ball = held(carrier);
      placeBall(ball);
      lines.innerHTML = '';
      chipsG.innerHTML = '';
      flash.setAttribute('opacity', '0');
    }
    function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

    // Build the timeline: each entry is [duration, fn(progress, first)].
    var timeline = [];
    function seg(d, fn) { timeline.push([d, fn]); }

    seg(700, function () {});
    seg(380, function (u) { // press record
      btn.setAttribute('r', String(14.5 - Math.sin(u * Math.PI) * 3));
      rec.setAttribute('opacity', String(u));
      ring.setAttribute('opacity', String(u));
    });
    PLAY.forEach(function (st, i) {
      var from, via, drawers, ballFrom, ballTo, to;
      seg(st.dur, function (u, first) {
        if (first) {
          chips(i + 1);
          from = {};
          via = {};
          for (var id in st.moves || {}) from[id] = pos[id].slice();
          drawers = (st.runs || []).map(function (r) {
            var a = pos[r[0]].slice(), b = st.moves[r[0]];
            via[r[0]] = r[1];
            return addLine(lines, a, r[1], trimmed(a, r[1], b, 1.75), '#fff', 'run');
          });
          ballFrom = ball.slice();
          ballTo = null;
          to = st.pass || st.huck;
          if (to) {
            ballTo = held(to);
            var mid = throwCurve(ballFrom, ballTo, st);
            drawers.push(st.huck
              ? addLine(lines, ballFrom, mid, trimmed(ballFrom, mid, ballTo, 0.9), '#fff', 'huck')
              : addLine(lines, ballFrom, mid, trimmed(ballFrom, mid, pos[to], 1.66), C.pass, 'pass'));
            flash.setAttribute('cx', String(ballTo[0]));
            flash.setAttribute('cy', String(ballTo[1]));
          }
        }
        var e = ease(u);
        for (var id2 in from) {
          var a2 = from[id2], b2 = st.moves[id2];
          pos[id2] = via[id2] ? curve(a2, via[id2], b2, e) : [a2[0] + (b2[0] - a2[0]) * e, a2[1] + (b2[1] - a2[1]) * e];
          place(id2, pos[id2]);
        }
        drawers.forEach(function (d) { d(Math.min(1, u * 1.08)); });
        if (ballTo) {
          // A huck floats, slowing as it comes down to the receiver.
          var k = st.huck ? 1 - (1 - u) * (1 - u) : e;
          ball = curve(ballFrom, throwCurve(ballFrom, ballTo, st), ballTo, k);
          if (u >= 1) carrier = to;
        } else if (carrier) {
          ball = held(carrier);
        }
        placeBall(ball);
        if (st.huck && u >= 1) flash.setAttribute('opacity', '1');
      });
      seg(i === PLAY.length - 1 ? 0 : 200, function () {});
    });
    var playEnd = timeline.length;
    seg(700, function (u) { // the catch in the end zone
      flash.setAttribute('r', String(BALL_R + u * 3.2));
      flash.setAttribute('opacity', String(1 - u));
    });
    seg(500, function (u) { // stop recording
      rec.setAttribute('opacity', String(1 - u));
      ring.setAttribute('opacity', String(1 - u));
    });
    seg(1700, function () {});
    seg(450, function (u) { board.style.opacity = String(1 - u * 0.85); chipsG.style.opacity = String(1 - u); });
    seg(1, function () { reset(); });
    seg(450, function (u) { board.style.opacity = String(0.15 + u * 0.85); chipsG.style.opacity = '1'; });

    reset();

    if (reduce) {
      // A still of the whole play, lines drawn, nothing moving.
      timeline.slice(0, playEnd).forEach(function (s) { s[1](0, true); s[1](1, false); });
      rec.setAttribute('opacity', '0'); ring.setAttribute('opacity', '0'); flash.setAttribute('opacity', '0');
      return;
    }

    var idx = 0, segStart = null, running = false, visible = true, raf = 0;
    function frame(ts) {
      if (!running) return;
      if (segStart === null) { segStart = ts; timeline[idx][1](0, true); }
      var d = timeline[idx][0], u = d ? Math.min(1, (ts - segStart) / d) : 1;
      timeline[idx][1](u, false);
      if (u >= 1) { idx = (idx + 1) % timeline.length; segStart = null; }
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!running && visible && !document.hidden) { running = true; segStart = null; raf = requestAnimationFrame(frame); } }
    function pause() { running = false; cancelAnimationFrame(raf); }
    // A paused segment is finished rather than restarted, so its set-up never runs twice.
    function resume() { if (segStart !== null) { timeline[idx][1](1, false); idx = (idx + 1) % timeline.length; } play(); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) resume(); else pause();
      }).observe(host);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else resume(); });
    play();
  }

  /* ---------- the little boards in the three steps ----------
     The end the play attacks: from behind the top end zone, past the brick
     mark, down to the handlers. */
  document.querySelectorAll('[data-board]').forEach(function (host) {
    var kind = host.getAttribute('data-board');
    var f = F.field;
    var v = { x: f.view.x, y: f.view.y, width: f.view.width, height: 51 };
    var preset = kind === 'set' ? presetOf(f, 'cup') : { pieces: F.half.start };
    var svg = el('svg', { viewBox: v.x + ' ' + v.y + ' ' + v.width + ' ' + v.height, preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': host.getAttribute('data-label') || '' });
    svg.innerHTML = fieldMarkup(f) + '<g class="ln"></g><g class="pcs"></g>';
    var pcs = svg.querySelector('.pcs'), ln = svg.querySelector('.ln');
    var at = {};
    preset.pieces.forEach(function (p) { at[p[0]] = [p[4], p[5]]; });

    if (kind !== 'set') {
      // The same play as the hero, drawn out in full: every move made, every line shown.
      var off = BALL_OFF;
      var who = FIRST;
      var hold = function (id) { return [at[id][0] + off[0], at[id][1] + off[1]]; };
      PLAY.forEach(function (st) {
        var before = {};
        for (var id in st.moves || {}) before[id] = at[id].slice();
        (st.runs || []).forEach(function (r) {
          addLine(ln, before[r[0]], r[1], trimmed(before[r[0]], r[1], st.moves[r[0]], 1.75), '#fff', 'run')(1);
        });
        var to = st.pass || st.huck;
        if (to) {
          var from = hold(who), dest = hold(to);
          var mid = throwCurve(from, dest, st);
          if (st.huck) addLine(ln, from, mid, trimmed(from, mid, dest, 0.9), '#fff', 'huck')(1);
          else addLine(ln, from, mid, trimmed(from, mid, at[to], 1.66), C.pass, 'pass')(1);
          who = to;
        }
        for (var id2 in st.moves || {}) at[id2] = st.moves[id2];
      });
      at.ball = hold(who);
    }
    preset.pieces.forEach(function (p) {
      pcs.appendChild(el('g', { transform: 'translate(' + at[p[0]][0] + ' ' + at[p[0]][1] + ')' }, pieceInner(p[1], p[2], p[3])));
    });
    if (kind === 'video') {
      // A play button over the board: this is the video that lands in the chat.
      var cx = v.x + v.width / 2, cy = v.y + v.height / 2;
      svg.insertAdjacentHTML('beforeend',
        '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="#05040A" opacity=".45"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="5.64" fill="' + C.accent + '"/>' +
        '<path d="M' + (cx - 1.69) + ' ' + (cy - 2.61) + 'L' + (cx + 2.89) + ' ' + cy + 'L' + (cx - 1.69) + ' ' + (cy + 2.61) + 'Z" fill="' + C.onAccent + '"/>' +
        '<rect x="' + (v.x + 1.87) + '" y="' + (v.y + v.height - 5.6) + '" width="8.39" height="3.64" rx="1.81" fill="#05040A" opacity=".8"/>' +
        '<text x="' + (v.x + 6.06) + '" y="' + (v.y + v.height - 3.1) + '" text-anchor="middle" font-size="1.92" font-weight="700" fill="#fff" style="font-family:' + FONT + '">MP4</text>');
    }
    host.appendChild(svg);
  });

  /* ---------- field explorer ---------- */
  var ex = document.getElementById('explorer');
  if (ex) buildExplorer(ex);

  function buildExplorer(root) {
    // The app's own names for its presets (src/i18n).
    var NAMES = JA
      ? { pull: 'プル', brick: 'ブリック', sideline: 'サイドラインからの再開', verticalStack: 'バーティカルスタック', horizontalStack: 'ホリゾンタルスタック', endZone: 'エンドゾーン前のセット', cup: 'カップ（ゾーン）' }
      : { pull: 'Pull', brick: 'Brick', sideline: 'Sideline restart', verticalStack: 'Vertical stack', horizontalStack: 'Horizontal stack', endZone: 'End zone set', cup: 'Cup zone' };
    var GROUP = { verticalStack: 'attack', horizontalStack: 'attack', endZone: 'attack', cup: 'defense' };
    // What a new board shows: the pull on the whole field, a vertical stack in the half.
    var START = { field: 'pull', half: 'verticalStack' };
    var FIELDS = {
      field: { spec: JA ? 'アルティメット · 100 × 37 m · 1チーム7人' : 'Ultimate · 100 × 37 m · 7 a side' },
      half: { spec: JA ? 'ハーフ · 攻めるエンドゾーンに向かう半分' : 'Half field · the half towards the end zone you attack' }
    };
    var pitch = root.querySelector('.pitch');
    var specEl = root.querySelector('.spec');
    var boxes = {
      setPiece: root.querySelector('[data-sets="setPiece"]'),
      attack: root.querySelector('[data-sets="attack"]'),
      defense: root.querySelector('[data-sets="defense"]')
    };
    var tabs = root.querySelectorAll('.tab');
    var current, nodes;

    function name(id) { return NAMES[id] || id; }
    function draw(type) {
      current = type;
      var f = F[type], v = f.view;
      var svg = el('svg', { viewBox: v.x + ' ' + v.y + ' ' + v.width + ' ' + v.height, preserveAspectRatio: 'xMidYMid meet', class: 'fade', role: 'img', 'aria-label': FIELDS[type].spec });
      svg.innerHTML = '<clipPath id="ex-clip-' + type + '"><rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '"/></clipPath>' +
        '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="' + C.surround + '"/>' +
        '<g clip-path="url(#ex-clip-' + type + ')">' + fieldMarkup(f) + '</g><g class="pcs"></g>';
      var pcs = svg.querySelector('.pcs');
      nodes = {};
      f.start.forEach(function (p) {
        var g = el('g', { class: 'piece' }, pieceInner(p[1], p[2], p[3]));
        g.style.transform = 'translate(' + p[4] + 'px,' + p[5] + 'px)';
        pcs.appendChild(g);
        nodes[p[0]] = g;
      });
      // The whole field is long and narrow; the half is drawn in a wider box.
      pitch.classList.toggle('half', type === 'half');
      pitch.innerHTML = '';
      pitch.appendChild(svg);
      specEl.textContent = FIELDS[type].spec;

      for (var k in boxes) boxes[k].innerHTML = '';
      var start = START[type];
      boxes[GROUP[start] || 'setPiece'].appendChild(chip('start', name(start), true));
      f.presets.forEach(function (p) {
        boxes[GROUP[p.id] || 'setPiece'].appendChild(chip(p.id, name(p.id), false));
      });
    }
    function chip(id, label, on) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = label;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.addEventListener('click', function () { apply(id); root.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); });
      return b;
    }
    function apply(id) {
      var f = F[current];
      var pieces = id === 'start' ? f.start : presetOf(f, id).pieces;
      pieces.forEach(function (p) {
        var n = nodes[p[0]];
        if (n) n.style.transform = 'translate(' + p[4] + 'px,' + p[5] + 'px)';
      });
    }
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === tab ? 'true' : 'false'); });
        draw(tab.getAttribute('data-field'));
      });
    });
    draw('field');
  }
})();
