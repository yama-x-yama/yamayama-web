/* Floorball Board pages: the moving play in the hero, the little boards in
   the steps, the rink explorer, and quiet scroll reveals. The rink and every
   arrangement come from fields.js, which is exported from the app's own
   specs, so every line and every player is where the app puts it. */
(function () {
  'use strict';
  var F = window.FLOORBALL_FIELDS;
  var JA = (document.documentElement.lang || '').indexOf('ja') === 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* The app's colours (src/board/theme.ts): a blue sports-hall floor, the
     goal creases a lighter blue, dark navy round the boards, orange goals,
     team 1 yellow (dark labels) and team 2 red (white labels), a white ball
     with dark holes, and blue-black chrome with a magenta accent. */
  var C = {
    surround: '#2D3A66', floor: '#47589A', shade: '#5767AA', posts: '#FF9F43',
    a: '#FFC933', b: '#E0394B', ball: '#F7F7F2', ballOutline: '#243238', pass: '#FFD21F',
    accent: '#E65CF0', onAccent: '#2B0630', rec: '#E5484D', text: '#EEF0F8', muted: '#9498B3',
    bg: '#0E0F1A', bar: '#151728', border: '#272B47'
  };
  /* The app's own sizes (metres, src/core/scale.ts, model/types.ts and
     ops/strokes.ts, at a draw scale of 0.36, players and labels 1.12 times
     larger): a player is 0.726 m in radius, the ball 0.36 m, a piece's
     outline 0.079 m, a label 0.766 m high, a line 0.137 m wide with an arrow
     head 0.72 m long. */
  var DRAW = 0.36, GROW = 1.12;
  var R = 1.8 * DRAW * GROW, BALL_R = 1.0 * DRAW, OUTLINE = 0.22 * DRAW, LABEL = 1.9 * DRAW * GROW, LINE = 0.38 * DRAW, HEAD = 2 * DRAW;
  /* The rink's rounded corners (src/core/fields/specs.ts). */
  var CORNER = 2;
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
  /* In the order and widths of the app's FieldLayer: the floor inside the
     rounded boards, the goal creases a shade lighter, the lines, the boards,
     the face-off dots and the centre spot, and the goal cages in orange. */
  function fieldMarkup(f) {
    var p = f.paths;
    var path = function (d, attrs) { return d ? '<path d="' + d + '" ' + attrs + '/>' : ''; };
    return '<rect x="0" y="0" width="' + f.w + '" height="' + f.l + '" rx="' + CORNER + '" fill="' + C.floor + '"/>' +
      path(p.shade, 'fill="' + C.shade + '"') +
      path(p.normal, 'fill="none" stroke="#fff" stroke-width="' + (0.22 * DRAW).toFixed(4) + '"') +
      path(p.heavy, 'fill="none" stroke="#fff" stroke-width="' + (0.4 * DRAW).toFixed(4) + '"') +
      path(p.boundary, 'fill="none" stroke="#fff" stroke-width="' + (0.36 * DRAW).toFixed(4) + '" stroke-linecap="square"') +
      path(p.fill, 'fill="#fff"') +
      path(p.posts, 'fill="none" stroke="' + C.posts + '" stroke-width="' + (0.2 * DRAW).toFixed(4) + '" stroke-linecap="round"');
  }
  /* Outline and label colour that stays readable on the piece (the app's
     pieceInk): dark on the yellow team, white on the red. */
  function ink(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#16181D' : '#fff';
  }
  /* The app shrinks a label until it fits inside the player: a wide pair of
     letters (LW, RW) a little, anything longer more. */
  function labelSize(label) {
    if (label.length > 2) return LABEL * 0.75;
    return /W|M/.test(label) ? LABEL * 0.9 : LABEL;
  }
  function pieceInner(kind, team, label) {
    if (kind === 'ball') {
      // A floorball seen from above: white, with five small dark holes, as the app draws it.
      var hole = BALL_R * 0.16, k = BALL_R * 0.48, holes = '';
      [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].forEach(function (c) {
        holes += '<circle cx="' + c[0].toFixed(4) + '" cy="' + c[1].toFixed(4) + '" r="' + hole.toFixed(4) + '"/>';
      });
      return '<circle r="' + BALL_R + '" fill="' + C.ball + '" stroke="' + C.ballOutline + '" stroke-width="' + (OUTLINE * 0.8).toFixed(4) + '"/>' +
        '<g fill="none" stroke="' + C.ballOutline + '" stroke-width="' + (OUTLINE * 0.6).toFixed(4) + '">' + holes + '</g>';
    }
    var fill = team === 'b' ? C.b : C.a, on = ink(fill);
    var s = '<circle r="' + R.toFixed(4) + '" fill="' + fill + '"/>' +
      '<circle r="' + (R - OUTLINE / 2).toFixed(4) + '" fill="none" stroke="' + on + '" stroke-width="' + OUTLINE.toFixed(4) + '"/>';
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
  /* The app's arrow head (core/ops/strokes.ts): a triangle a head long and
     half a head wide, its tip a quarter of a head past the end of the line. */
  function arrowHead(c, b, color) {
    var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, half = HEAD * 0.5;
    var tip = [b[0] + ux * HEAD * 0.25, b[1] + uy * HEAD * 0.25];
    var base = [tip[0] - ux * HEAD, tip[1] - uy * HEAD];
    var l = [base[0] - uy * half, base[1] + ux * half];
    var r = [base[0] + uy * half, base[1] - ux * half];
    return '<path d="M' + tip.join(' ') + 'L' + l.join(' ') + 'L' + r.join(' ') + 'Z" fill="' + color + '"/>';
  }
  /* The app's three free notations (board/StrokeLayer.tsx): a run is solid,
     a pass dashed, a shot dotted (and a little heavier, so the dots are seen). */
  function lineStyle(style) {
    if (style === 'pass') return ' stroke-width="' + LINE.toFixed(4) + '" stroke-dasharray="' + (1.5 * DRAW).toFixed(3) + ' ' + (1.2 * DRAW).toFixed(3) + '"';
    if (style === 'shot') return ' stroke-width="' + (LINE * 1.45).toFixed(4) + '" stroke-dasharray="' + (0.01 * DRAW).toFixed(4) + ' ' + (1.25 * DRAW).toFixed(3) + '"';
    return ' stroke-width="' + LINE.toFixed(4) + '"';
  }
  function trimmed(a, c, b, cut) {
    var dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1;
    return [b[0] - dx / L * cut, b[1] - dy / L * cut];
  }
  var maskN = 0;
  /* Adds a line to `layer` and returns a function that reveals it up to u (0..1). */
  function addLine(layer, a, c, b, color, style) {
    var d = 'M' + a.join(' ') + 'Q' + c.join(' ') + ' ' + b.join(' ');
    var id = 'fbm' + (maskN++);
    var g = el('g', {});
    g.innerHTML =
      '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-3" y="-1.5" width="26" height="43"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="0.6" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>' +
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
  /* How far short of a player's middle a line stops, so its arrow head ends
     just outside the piece. */
  var RUN_CUT = R + 0.15 + HEAD * 0.25, PASS_CUT = R + 0.135 + HEAD * 0.25, SHOT_CUT = BALL_R + 0.06 + HEAD * 0.25;

  /* ---------- the play shown in the hero and in step 2 ----------
     A switch, a drive and a one-timer. It starts from the app's own half
     rink (yellow's set attack, 2-1-2, red in its zone): yellow LD passes
     across to RD, who drives down the right with red LW tracking him, and the
     red goalkeeper moves across to the near post. Yellow LW comes into the
     slot from the left as red RD and LD shift; RD passes across, and LW hits
     it first time into the open side of the goal. No field player enters
     either goalkeeper area, no two players come closer than 2.0 m at any
     time (a piece is 1.45 m across), and no pass or shot passes over a
     player it is not meant for (checked against fields.js). A runner follows
     the curve of their run line. */
  var PLAY = [
    { dur: 900, pass: 'a3', bend: [10, 14.3] },
    { dur: 1300,
      moves: { a3: [16.2, 8.9], b5: [14.3, 9.8], b1: [10.75, 4.0] },
      runs: [['a3', [16.6, 11.8]]] },
    { dur: 1200,
      moves: { a5: [7.0, 8.3], b3: [9.6, 6.3], b2: [13.7, 6.7] },
      runs: [['a5', [4.6, 8.4]]] },
    { dur: 650, pass: 'a5', bend: [11.6, 8.4] },
    { dur: 900, shot: [9.65, 3.1], bend: [8.4, 5.3] }
  ];
  /* The half rink as a new board shows it: yellow's set attack. */
  var START = F.half.start;
  /* Where the ball sits on the stick of whoever carries it: as the app puts
     it in the half rink's start, in front of the player, towards the goal
     their team attacks (up the screen for yellow, down for red). */
  var BALL_OFF = (function () {
    var at = {}, ball;
    F.half.start.forEach(function (p) { at[p[0]] = p; if (p[1] === 'ball') ball = p; });
    var c = ball && at[ball[6]];
    return c ? [ball[4] - c[4], ball[5] - c[5]] : [0, -R];
  })();
  function offFor(id) { return id.charAt(0) === 'b' ? [-BALL_OFF[0], -BALL_OFF[1]] : BALL_OFF; }
  /* Who holds the ball at the start of the play: yellow LD. */
  var FIRST = (function () {
    var who = null;
    START.forEach(function (p) { if (p[1] === 'ball' && p[6]) who = p[6]; });
    return who;
  })();
  /* A point on the quadratic curve from a through c to b. */
  function curve(a, c, b, t) {
    return [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  }
  /* The curve a pass or shot takes: its bend if it has one, else a little sag. */
  function throwCurve(from, to, st) {
    if (st.bend) return st.bend;
    return [(from[0] + to[0]) / 2 + 0.2, (from[1] + to[1]) / 2 + 0.2];
  }

  /* ---------- hero: a play recorded move by move ---------- */
  var hero = document.getElementById('hero-board');
  if (hero) buildHero(hero);

  function buildHero(host) {
    var f = F.half;
    var preset = { pieces: START };
    // The half rink fills the width of the screen; the navy round the boards
    // fills the board area above and below it (390 x 622.4 from y 104), as in the app.
    var S = 390 / f.view.width, OX = -f.view.x * S, OY = 104 + (622.4 - f.view.height * S) / 2 - f.view.y * S;
    var v = { x: -OX / S, y: (104 - OY) / S, width: 390 / S, height: 622.4 / S };
    var t = JA
      ? { title: '新しいプレー', field: 'フロアボール・ハーフ', moves: ['動かす', '描く', '消す', '駒'] }
      : { title: 'New play', field: 'Floorball · half rink', moves: ['Move', 'Draw', 'Erase', 'Pieces'] };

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
      // board: the app clips the rink a metre outside the view, so the half ends just past its edge
      '<g id="fb-board" transform="translate(' + OX + ',' + OY + ') scale(' + S + ')">' +
      '<clipPath id="fb-hero-clip"><rect x="' + (f.view.x - 1) + '" y="' + (f.view.y - 1) + '" width="' + (f.view.width + 2) + '" height="' + (f.view.height + 2) + '"/></clipPath>' +
      '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="' + C.surround + '"/>' +
      '<g clip-path="url(#fb-hero-clip)">' + fieldMarkup(f) + '</g>' +
      '<g id="fb-lines"></g><g id="fb-pieces"></g>' +
      '<circle id="fb-flash" cx="0" cy="0" r="' + BALL_R + '" fill="none" stroke="' + C.ball + '" stroke-width="0.11" opacity="0"/>' +
      '<rect id="fb-rec" x="' + (v.x + 0.05) + '" y="' + (v.y + 0.05) + '" width="' + (v.width - 0.1) + '" height="' + (v.height - 0.1) + '" fill="none" stroke="' + C.rec + '" stroke-width="0.13" opacity="0"/>' +
      '</g>' +
      // transport row
      '<g fill="none" stroke="' + C.text + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".55">' +
      '<path d="M18 742 l10 7 -10 7 z" fill="' + C.text + '" stroke="none"/>' +
      '<path d="M78 744 h12 l-3 -3 M90 754 h-12 l3 3"/>' +
      '<path d="M108 743 h12 M111 743 v-2 h6 v2 M110 743 l1 14 h6 l1 -14"/></g>' +
      '<text x="44" y="754" font-size="12.5" font-weight="700" fill="' + C.text + '" opacity=".55" style="font-family:' + FONT + '">1x</text>' +
      '<g id="fb-chips"></g>' +
      // toolbar
      '<rect x="0" y="776" width="390" height="68" fill="' + C.bar + '"/>' +
      '<g id="fb-tools" style="font-family:' + FONT + '" font-size="10" text-anchor="middle"></g>' +
      '<circle id="fb-ring" cx="352" cy="806" r="23" fill="none" stroke="' + C.rec + '" stroke-width="2" opacity="0"/>' +
      '<circle cx="352" cy="806" r="19" fill="none" stroke="#fff" stroke-width="2.5"/>' +
      '<circle id="fb-btn" cx="352" cy="806" r="14.5" fill="' + C.rec + '"/>' +
      '<rect x="128" y="834" width="134" height="4.5" rx="2.25" fill="#fff" opacity=".9"/>';
    host.appendChild(svg);

    // toolbar items
    var tools = svg.querySelector('#fb-tools');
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
    var layer = svg.querySelector('#fb-pieces');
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

    var lines = svg.querySelector('#fb-lines');
    var chipsG = svg.querySelector('#fb-chips');
    var board = svg.querySelector('#fb-board');
    var rec = svg.querySelector('#fb-rec');
    var ring = svg.querySelector('#fb-ring');
    var btn = svg.querySelector('#fb-btn');
    var flash = svg.querySelector('#fb-flash');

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
    function held(id) { var o = offFor(id); return [pos[id][0] + o[0], pos[id][1] + o[1]]; }
    function reset() {
      pos = {};
      for (var id in home) { pos[id] = home[id].slice(); place(id, pos[id]); }
      // The set attack: yellow LD has the ball at the top of the zone.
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
      var from, via, drawers, ballFrom, ballTo;
      seg(st.dur, function (u, first) {
        if (first) {
          chips(i + 1);
          from = {};
          via = {};
          for (var id in st.moves || {}) from[id] = pos[id].slice();
          drawers = (st.runs || []).map(function (r) {
            var a = pos[r[0]].slice(), b = st.moves[r[0]];
            via[r[0]] = r[1];
            return addLine(lines, a, r[1], trimmed(a, r[1], b, RUN_CUT), '#fff', 'run');
          });
          ballFrom = ball.slice();
          ballTo = null;
          if (st.pass || st.shot) {
            ballTo = st.pass ? held(st.pass) : st.shot.slice();
            var mid = throwCurve(ballFrom, ballTo, st);
            drawers.push(st.shot
              ? addLine(lines, ballFrom, mid, trimmed(ballFrom, mid, ballTo, SHOT_CUT), '#fff', 'shot')
              : addLine(lines, ballFrom, mid, trimmed(ballFrom, mid, pos[st.pass], PASS_CUT), C.pass, 'pass'));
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
          // A long pass slows as it reaches the stick; a quick one and the shot are flat and fast.
          var k = st.dur > 700 && !st.shot ? 1 - (1 - u) * (1 - u) : e;
          ball = curve(ballFrom, throwCurve(ballFrom, ballTo, st), ballTo, k);
          if (u >= 1) carrier = st.pass || null;
        } else if (carrier) {
          ball = held(carrier);
        }
        placeBall(ball);
        if (st.shot && u >= 1) flash.setAttribute('opacity', '1');
      });
      seg(i === PLAY.length - 1 ? 0 : 200, function () {});
    });
    var playEnd = timeline.length;
    seg(700, function (u) { // in the goal
      flash.setAttribute('r', String(BALL_R + u * 1.5));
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
     The half rink: the goal end the play attacks, from behind the goal to
     just short of the centre line. */
  document.querySelectorAll('[data-board]').forEach(function (host) {
    var kind = host.getAttribute('data-board');
    var f = F.half;
    var v = { x: f.view.x, y: f.view.y, width: f.view.width, height: 19.7 };
    var preset = kind === 'set' ? presetOf(f, 'freeHit') : { pieces: START };
    var svg = el('svg', { viewBox: v.x + ' ' + v.y + ' ' + v.width + ' ' + v.height, preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': host.getAttribute('data-label') || '' });
    svg.innerHTML = fieldMarkup(f) + '<g class="ln"></g><g class="pcs"></g>';
    var pcs = svg.querySelector('.pcs'), ln = svg.querySelector('.ln');
    var at = {};
    preset.pieces.forEach(function (p) { at[p[0]] = [p[4], p[5]]; });

    if (kind !== 'set') {
      // The same play as the hero, drawn out in full: every move made, every line shown.
      var who = FIRST;
      var hold = function (id) { var o = offFor(id); return [at[id][0] + o[0], at[id][1] + o[1]]; };
      PLAY.forEach(function (st) {
        var before = {};
        for (var id in st.moves || {}) before[id] = at[id].slice();
        (st.runs || []).forEach(function (r) {
          addLine(ln, before[r[0]], r[1], trimmed(before[r[0]], r[1], st.moves[r[0]], RUN_CUT), '#fff', 'run')(1);
        });
        if (st.pass || st.shot) {
          var from = hold(who), dest = st.pass ? hold(st.pass) : st.shot;
          var mid = throwCurve(from, dest, st);
          if (st.shot) addLine(ln, from, mid, trimmed(from, mid, dest, SHOT_CUT), '#fff', 'shot')(1);
          else addLine(ln, from, mid, trimmed(from, mid, at[st.pass], PASS_CUT), C.pass, 'pass')(1);
          who = st.pass || null;
          if (st.shot) at.ball = st.shot;
        }
        for (var id2 in st.moves || {}) at[id2] = st.moves[id2];
      });
      if (who) at.ball = hold(who);
    }
    preset.pieces.forEach(function (p) {
      pcs.appendChild(el('g', { transform: 'translate(' + at[p[0]][0] + ' ' + at[p[0]][1] + ')' }, pieceInner(p[1], p[2], p[3])));
    });
    if (kind === 'video') {
      // A play button over the board: this is the video that lands in the chat.
      var cx = v.x + v.width / 2, cy = v.y + v.height / 2;
      svg.insertAdjacentHTML('beforeend',
        '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.width + '" height="' + v.height + '" fill="#06070D" opacity=".45"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="3.41" fill="' + C.accent + '"/>' +
        '<path d="M' + (cx - 1.02) + ' ' + (cy - 1.58) + 'L' + (cx + 1.75) + ' ' + cy + 'L' + (cx - 1.02) + ' ' + (cy + 1.58) + 'Z" fill="' + C.onAccent + '"/>' +
        '<rect x="' + (v.x + 1.13) + '" y="' + (v.y + v.height - 3.39) + '" width="5.07" height="2.2" rx="1.1" fill="#06070D" opacity=".8"/>' +
        '<text x="' + (v.x + 3.665) + '" y="' + (v.y + v.height - 1.875) + '" text-anchor="middle" font-size="1.16" font-weight="700" fill="#fff" style="font-family:' + FONT + '">MP4</text>');
    }
    host.appendChild(svg);
  });

  /* ---------- rink explorer ---------- */
  var ex = document.getElementById('explorer');
  if (ex) buildExplorer(ex);

  function buildExplorer(root) {
    // The app's own names for its presets (src/i18n).
    var NAMES = JA
      ? { faceOff: 'フェイスオフ', freeHit: 'フリーヒット', hitIn: 'ヒットイン', penaltyShot: 'ペナルティショット', setAttack: 'セットアタック（2-1-2）', powerPlay: 'パワープレー（5対4）', counter: 'カウンター', zoneDefence: 'ゾーンディフェンス（2-1-2）', penaltyKill: 'キリング（ダイヤ型）', press: 'ハイプレス' }
      : { faceOff: 'Face-off', freeHit: 'Free-hit', hitIn: 'Hit-in', penaltyShot: 'Penalty shot', setAttack: 'Set attack (2-1-2)', powerPlay: 'Power play (5 v 4)', counter: 'Counter-attack', zoneDefence: 'Zone defence (2-1-2)', penaltyKill: 'Penalty kill (diamond)', press: 'High press' };
    var GROUP = { setAttack: 'attack', powerPlay: 'attack', counter: 'attack', zoneDefence: 'defense', penaltyKill: 'defense', press: 'defense' };
    // What a new board shows: the face-off on the whole rink, the set attack in the half.
    var START_SET = { rink: 'faceOff', half: 'setAttack' };
    var FIELDS = {
      rink: { spec: JA ? 'フロアボール · 40 × 20 m · 1チーム6人' : 'Floorball · 40 × 20 m · six a side' },
      half: { spec: JA ? 'ハーフ · 攻めるゴールの前の半分' : 'Half rink · the half in front of the goal you attack' }
    };
    var rink = root.querySelector('.rink');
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
      // The whole rink is drawn in a tall box; the half, wider than it is long, in a wide one.
      rink.classList.toggle('half', type === 'half');
      rink.innerHTML = '';
      rink.appendChild(svg);
      specEl.textContent = FIELDS[type].spec;

      for (var k in boxes) boxes[k].innerHTML = '';
      var start = START_SET[type];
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
    draw('rink');
  }
})();
