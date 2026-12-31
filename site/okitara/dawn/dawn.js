/* 夜が明ける場面。前半は空の絵（WebGL）、後半は動き。dawn.html を見る。 */
(function () {
  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 R;uniform float T,D,O,F,Z;uniform vec2 P;uniform vec4 C,E;uniform sampler2D N;',
    'float n(vec2 p){return texture2D(N,p/256.).r;}',
    'float fbm(vec2 p){return n(p)*.5+n(p*2.03+17.)*.25+n(p*4.01+43.)*.125+n(p*8.1+91.)*.0625;}',
    'float r1(float x,float s){return n(vec2(x,s))*.52+n(vec2(x*2.1,s+9.))*.26+n(vec2(x*4.3,s+21.))*.13+n(vec2(x*9.1,s+33.))*.06+n(vec2(x*21.,s+47.))*.03;}',
    'vec3 k5(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){vec3 x=mix(a,b,smoothstep(0.,.35,D));x=mix(x,c,smoothstep(.35,.6,D));x=mix(x,d,smoothstep(.6,.82,D));return mix(x,e,smoothstep(.82,1.,D));}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;',
    ' vec2 q=vec2((uv.x-.5)*asp,uv.y);',
    ' vec2 p=q;p.x+=P.x*.012;p=(p-vec2(0.,.36))/(1.+Z*.22)+vec2(0.,.36);',
    ' float w=.235;float below=step(p.y,w);float px=1.4/R.y;',
    // 湖：水面から下は、上の景色を映す
    ' p.x*=mix(1.55,1.,smoothstep(.5,1.2,asp));vec2 s=p;float depth=(w-p.y)/w;',
    ' if(below>.5){float rip=n(vec2(p.x*34.,(p.y*260.)/(1.+depth*2.)+T*1.6))-.5;s.y=2.*w-p.y+rip*.018*(depth+.12);s.x+=rip*.02*depth;}',
    ' vec3 top=k5(vec3(.016,.026,.048),vec3(.035,.075,.130),vec3(.16,.31,.46),vec3(.36,.55,.68),vec3(.60,.78,.88));',
    ' vec3 mid=k5(vec3(.040,.085,.150),vec3(.115,.255,.390),vec3(.50,.64,.68),vec3(.94,.87,.74),vec3(.97,.94,.87));',
    ' vec3 hor=k5(vec3(.125,.245,.365),vec3(.56,.53,.52),vec3(.96,.65,.51),vec3(.98,.76,.48),vec3(1.,.95,.84));',
    ' float h=clamp((s.y-w)/(1.-w),0.,1.);',
    ' vec3 c=mix(hor,mid,smoothstep(0.,.42,h));c=mix(c,top,smoothstep(.28,.95,h));',
    // 星
    ' vec2 g=s*vec2(74.);vec2 id=floor(g);float rn=n(id*7.31+3.),rm=n(id*3.17+77.);vec2 f=fract(g)-.5-vec2(rn-.5,rm-.5)*.7;',
    ' float st=smoothstep(.70,.9,rn)*smoothstep(.075,.0,length(f))*(.55+.45*sin(T*1.7+rn*90.));',
    ' c+=vec3(.86,.9,1.)*st*1.5*smoothstep(.25,.6,h)*(1.-smoothstep(.05,.42,D))*(1.-below*.7);',
    // 日の出
    ' vec2 sun=vec2(asp>1.?-.12:-.02,w+.10+(D-.62)*.62);sun=mix(sun,C.xy,C.w);float sd=length((s-sun)*vec2(1.,1.12));',
    ' float up=smoothstep(.12,.7,D);',
    ' c+=vec3(.66,.36,.22)*exp(-max(s.y-w-.10,0.)*11.)*exp(-pow(abs(s.x-sun.x)*1.5,2.))*.62*(1.-smoothstep(.05,.4,D));',
    ' vec2 sv=(s-sun)*vec2(1./mix(1.55,1.,smoothstep(.5,1.2,asp)),1.);float rd=length(sv),th=C.z*.27,rk=C.z-th;',
    ' c+=k5(vec3(.05,.13,.22),vec3(.62,.34,.24),vec3(1.,.50,.26),vec3(1.,.72,.36),vec3(1.,.9,.62))*exp(-sd*(5.2-up*2.2))*(.42+up*.5)*(1.-.45*smoothstep(.8,1.,D));',
    // 雲：横に長く、下から光を受ける
    ' float cl=fbm(vec2(s.x*17.+T*.18,s.y*92.+n(vec2(s.x*9.,T*.05))*6.));float cl2=fbm(vec2(s.x*9.-T*.1,s.y*46.+40.));',
    ' float band=smoothstep(.05,.3,h)*smoothstep(.95,.45,h);',
    ' float cm=smoothstep(.47,.72,cl*.6+cl2*.42)*band;',
    ' vec3 lit=mix(hor*1.06,mid*1.1,smoothstep(.12,.55,h));c=mix(c,mix(lit,vec3(1.),.10*up),cm*(.34+.4*up));',
    // 光の筋
    ' vec2 dv=s-sun;float an=atan(dv.x,abs(dv.y)+.04);float ry=n(vec2(an*7.+T*.12,T*.10))*.62+n(vec2(an*17.-T*.14,9.))*.38;',
    ' ry=pow(smoothstep(.30,.95,ry),1.5)*exp(-sd*2.7)*smoothstep(.03,.30,sd)*smoothstep(.02,.14,s.y-w);',
    ' c+=hor*ry*(.10+.60*up+F*1.4)*(1.-.5*smoothstep(.85,1.,D));',
    // 輪：朝日になる「0」。前を、硬貨が日食のように隠す
    ' if(E.x>.001){float x=clamp((rd-rk)/th,-1.,1.),nz=sqrt(1.-x*x);vec3 rc=mix(vec3(.98,.50,.28),vec3(1.,.93,.78),smoothstep(-1.,1.,sv.y/C.z));',
    '  rc=mix(rc*vec3(.86,.50,.33),rc*1.04+.04,pow(nz,.75));vec3 nn=normalize(vec3(sv/max(rd,.001)*x,nz));rc+=vec3(1.,.93,.8)*(pow(max(dot(nn,normalize(vec3(-.45,.72,.62))),0.),12.)*.42);',
    '  c+=vec3(1.,.62,.32)*(exp(-max(rd-C.z,0.)*15.)*.62+exp(-max(rd-C.z,0.)*4.)*.20)*E.x*(1.+F);',
    '  c=mix(c,vec3(1.,.90,.74),smoothstep(rk,rk-.03,rd)*.55*E.x);c=mix(c,rc,smoothstep(th,th-.003,abs(rd-rk))*E.x);',
    ' }',
    // 山なみ：遠いほど空の色に近い
    ' vec3 dk=k5(vec3(.010,.018,.034),vec3(.022,.050,.085),vec3(.09,.14,.20),vec3(.23,.28,.35),vec3(.38,.47,.53));',
    ' float hs[4];',
    ' hs[0]=w+.055+r1(s.x*9.+31.+P.x*.1,3.)*.20;',
    ' hs[1]=w+.012+r1(s.x*13.+88.+P.x*.25,57.)*.175;',
    ' hs[2]=w-.030+r1(s.x*19.+12.+P.x*.5,111.)*.145+abs(s.x)*.055;',
    ' hs[3]=w-.075+r1(s.x*27.+140.+P.x*.9,171.)*.125+smoothstep(.05,.9,abs(s.x))*.16;',
    ' for(int i=0;i<4;i++){float fi=float(i)/3.;float a=smoothstep(hs[i]+px,hs[i]-px,s.y);',
    '  vec3 m=mix(mix(hor,mid,.55),dk,.42+.58*fi);float lh=(s.y-w)/max(hs[i]-w,.001);',
    '  m=mix(m,m*1.18+hor*.10*up,smoothstep(.75,1.,lh)*(1.-fi));',
    '  float mist=fbm(vec2(s.x*14.+T*(.25+fi*.3)+fi*50.,s.y*30.-T*.08));',
    '  m=mix(m,mix(hor,vec3(1.),.08),smoothstep(.62,.0,lh)*(.25+mist*.9)*(.50-.22*fi)*(.55+.45*up));',
    '  c=mix(c,m,a);}',
    // 岸辺の灯り。夜明けとともに消える
    ' float lx=s.x*46.;float li=floor(lx);float lr=n(vec2(li*5.3,201.));float lt=smoothstep(.57,.62,lr);',
    ' float ly=w+.006+n(vec2(li*3.1,220.))*.014;vec2 lp=vec2((fract(lx)-.5-(lr-.5)*.6)/46.,(s.y-ly)*(below>.5?.16:1.));',
    ' float lg=lt*(smoothstep(.0021,.0004,length(lp))*1.3+exp(-length(lp)*330.)*.55);',
    ' c+=vec3(1.,.72,.38)*lg*(1.-smoothstep(.3,.62,D))*(.8+.2*sin(T*2.+li))*(1.-below*.55);',
    // 水の色と、きらめき
    ' if(below>.5){c=mix(c*vec3(.80,.86,.95),dk*1.5,.10+depth*.42*(1.-.6*smoothstep(.55,1.,D)));',
    '  float gl=n(vec2(p.x*150./(1.+depth*1.4),p.y*900./(1.+depth*3.)-T*2.2))*.7+n(vec2(p.x*46.,p.y*210.-T))*.3;float path=exp(-abs(p.x-sun.x)*(9.-depth*5.));',
    '  c+=hor*smoothstep(.62,.86,gl)*path*(.12+.85*up)*(.4+depth);}',
    // 硬貨：0 と書いてある。朝日の手前で、水に半分しずむ
    ' if(E.w>.001){vec2 cv=sv-E.yz*C.z;float dc=length(cv),Rc=C.z*.93,ca=atan(cv.y,cv.x),lg=smoothstep(-1.1,1.1,(cv.y-cv.x*.45)/Rc);vec3 co=mix(vec3(.62,.36,.15),vec3(1.,.86,.58),lg);',
    '  co*=1.-.26*smoothstep(Rc*.87,Rc*.89,dc)*(.55+.45*sin(ca*90.));co+=.16*smoothstep(.035,.0,abs(dc/Rc-.86))*lg;co+=vec3(1.,.8,.5)*.25*smoothstep(.05,.0,abs(dc/Rc-.985));',
    '  float o=length(cv*vec2(1.38,1.))/Rc,od=abs(o-.47);co=mix(co,mix(vec3(.30,.15,.06),vec3(.48,.26,.11),lg),smoothstep(.115,.095,od)*clamp(E.w-1.,0.,1.));co+=vec3(1.,.85,.6)*.22*smoothstep(.02,.0,abs(o-.355))*(1.-lg)*clamp(E.w-1.,0.,1.);',
    '  float am=smoothstep(Rc,Rc-.003,dc)*min(E.w,1.)*mix(1.,.42*(1.-depth),below);c=mix(c,co,am);}',
    ' c+=hor*exp(-abs(p.y-w)*46.)*(.10+.16*up);',
    // （光の輪は、山より先に描く。下の「輪」）
    // 光の粒
    ' for(int i=0;i<3;i++){float fi=float(i);vec2 a=q*(5.+fi*3.)+vec2(T*(.05+fi*.02)+P.x*(.1+fi*.12),-T*(.07+fi*.03)+fi*7.);vec2 b=floor(a);float r=n(b*9.7+fi*31.);vec2 o=fract(a)-.5-vec2(n(b*4.3)-.5,n(b*6.1+50.)-.5)*.8;',
    '  c+=mix(hor,vec3(1.,.93,.8),.5)*smoothstep(.66,.8,r)*smoothstep(.05,.0,length(o))*(.10+.5*up)*(.5+.5*sin(T*.9+r*60.))*(1.+F*2.);}',
    // 目がさめる瞬間の光
    ' c+=mix(hor,vec3(1.,.92,.72),.6)*F*(.12+.8*exp(-sd*2.2));',
    // カーテン
    ' float half_=asp*.5;float ex=half_*O+sin(q.y*2.6+T*.5)*.010+pow(1.-uv.y,2.)*.02*(1.-O);float ax=abs(q.x);float inside=ax-ex;',
    ' if(inside>-.09){float fw=max(half_-ex,.0001)/half_;float u=(half_-ax)/fw;float side=sign(q.x);',
    '  float sway=sin(q.y*3.1+T*.6+side)*.05+sin(q.y*7.+T*.4)*.018;float cu0=u+sway*(1.-uv.y)*.8;',
    '  float ph=cu0*(asp>1.?21.:25.)*mix(1.,.62,O)+n(vec2(u*5.+side*40.,uv.y*1.4+4.))*5.5;',
    '  float fo=.5+.5*sin(ph);float f2=.5+.5*sin(ph*2.3+1.+n(vec2(u*9.,side*9.))*4.);fo=mix(pow(fo,1.4),f2,.26);',
    '  float fine=n(vec2(gl_FragCoord.x*.9,gl_FragCoord.y*.16))*.6+n(vec2(gl_FragCoord.x*.13,gl_FragCoord.y*1.1))*.4;',
    '  vec3 cl0=k5(vec3(.070,.110,.170),vec3(.12,.19,.27),vec3(.38,.38,.40),vec3(.92,.72,.58),vec3(.99,.94,.86));',
    '  float rim=exp(-max(inside,0.)*9.);vec3 cu=cl0*(.42+fo*.72)+hor*(.08+.42*rim)*(.35+fo*.65)*(.5+.6*up);cu*=.95+fine*.10;',
    '  cu+=vec3(.5,.68,.9)*.035*fo*(1.-up)*(.4+uv.y);',
    '  float al=smoothstep(-.0015,.0025,inside);c*=1.-.30*exp(-max(-inside,0.)*42.)*(1.-al)*(1.-.5*up);',
    '  c=mix(c,mix(c,cu,.955),al);}',
    ' float vg=1.-.34*pow(length((uv-.5)*vec2(.9,1.05)),2.2)*(1.-smoothstep(.6,1.,D));c*=vg;',
    ' c=c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.));',
    ' c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');

  // なめらかな雑音の絵（256×256、つなぎ目なし）
  function noise(gl) {
    var a = new Uint8Array(256 * 256), s = 20270101;
    for (var i = 0; i < a.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; a[i] = (s >>> 16) & 255; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, a);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); });
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); });
  }

  window.dawnSky = function (cv) {
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
    var v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG); if (!v || !f) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); noise(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; 'R T D O F Z P C E'.split(' ').forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var sky = { dawn: 0, open: 0, flash: 0, zoom: 0, px: 0, py: 0, sun: [0, .5, .05, 0], ring: [0, 0, 0, 0], time: 40, scale: 1, lost: false };
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); sky.lost = true; cv.style.opacity = 0; });
    sky.size = function () {
      var w = Math.max(1, Math.round(cv.clientWidth * sky.scale)), h = Math.max(1, Math.round(cv.clientHeight * sky.scale));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    };
    sky.draw = function () {
      if (sky.lost) return;
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, sky.time); gl.uniform1f(U.D, sky.dawn);
      gl.uniform1f(U.O, sky.open); gl.uniform1f(U.F, sky.flash); gl.uniform1f(U.Z, sky.zoom); gl.uniform2f(U.P, sky.px, sky.py); gl.uniform4f(U.C, sky.sun[0], sky.sun[1], sky.sun[2], sky.sun[3]); gl.uniform4f(U.E, sky.ring[0], sky.ring[1], sky.ring[2], sky.ring[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return sky;
  };
})();

(function () {
  'use strict';
  var root = document.getElementById('dawn-scene'); if (!root) return;
  var $ = function (s) { return root.querySelector(s); }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; }, ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  root.classList.add('dawn-js');
  var cv = $('canvas'), sky = window.dawnSky(cv), num = $('.dawn-num'), yenEl = $('.dawn-yen'); if (sky) root.classList.add('dawn-gl');
  function Sp(x, k, c) { return { x: x, v: 0, to: x, k: k, c: c }; }
  function run(s, dt) { if (still) { s.x = s.to; return; } for (var t = dt; t > 0; t -= .008) { var h = Math.min(t, .008); s.v += (-(s.x - s.to) * s.k - s.v * s.c) * h; s.x += s.v * h; } }
  var reels = [], commas = [], fs = 100, box = 0, zero = false, was = false, tz = 0, gone = false, D = .06, wait = '';
  var rise = Sp(0, 13, 7.2), hop = Sp(1, 180, 12), flash = Sp(0, 16, 6), cx = Sp(0, 20, 6), cy = Sp(0, 9, 3.1), O = 0, wt = 0;

  function build(str, spin) {
    reels = []; commas = []; [].slice.call(root.querySelectorAll('.dawn-reel,.dawn-com')).forEach(function (e) { e.remove(); });
    var left = str.replace(/,/g, '').length;
    str.split('').forEach(function (ch, i) {
      var e = document.createElement('span'); num.insertBefore(e, yenEl);
      if (ch === ',') { e.className = 'dawn-com'; e.textContent = ','; commas.push(e); return; }
      e.className = 'dawn-reel'; var end = --left === 0, v = +ch, l = [(v + 1) % 10, v], d = v;
      if (end || !v) { l = [1, 0, 9]; d = 9; } while (d > 1) l.push(--d); l = l.concat(end ? [0, 9] : ['', '']);
      var c = document.createElement('span'); c.innerHTML = l.map(function (x) { return '<i>' + x + '</i>'; }).join(''); e.appendChild(c);
      var s = Sp(spin && !still ? .3 + i * .05 : zero ? 1 : 0, Math.max(14, 34 - i * 6), Math.max(6, 8.6 - i * .8)); s.to = zero ? 1 : 0;
      var k0 = s.k, c0 = s.c; if (spin) { s.k = 95 - i * 9; s.c = 16; } // 額が変わった時は、すぐ止まる
      reels.push({ k: k0, c: c0, el: c, n: l.length - 3, box: e, s: s });
    });
    size();
  }
  function size() {
    var em = reels.length * .6 + commas.length * .26 + .46;
    fs = Math.min(innerWidth * .86 / em, innerHeight * .37, 460); num.style.fontSize = fs + 'px'; box = num.offsetWidth;
    if (sky) { if (!sky.fix) sky.scale = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.3 : 1) * (sky.q || 1); sky.size(); }
  }
  function amount() { var n = parseInt(String(document.documentElement.dataset.yen || '').replace(/[^0-9]/g, ''), 10); return (n > 0 && n <= 99999 ? n : 500).toLocaleString('ja-JP'); }
  var shown = amount(); build(shown);
  new MutationObserver(function () { var a = amount(); if (a === shown) return; shown = a; if (zero) wait = a; else { build(a, true); hop.v += .7; } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-yen'] });
  addEventListener('resize', size); if (document.fonts) document.fonts.ready.then(size);

  function set(z) {
    if (z === zero) return; zero = z; tz = still && z ? 9 : 0; gone = still && z; root.classList.toggle('dawn-zero', z); if (!z) root.classList.remove('dawn-day');
    if (!z && wait) { build(wait); reels.forEach(function (r) { r.s.x = 1; }); wait = ''; }
    reels.forEach(function (r, i) { r.s.k = r.k; r.s.c = r.c; setTimeout(function () { r.s.to = zero ? 1 : 0; }, still ? 0 : i * 100); });
    rise.to = z ? 1 : 0; hop.v += z ? 2.2 : -2.2; cx.x = cx.to = cy.x = cy.to = cx.v = cy.v = 0;
  }
  num.addEventListener('click', function () { set(!zero); }); num.addEventListener('pointerdown', function () { hop.v -= 2.4; });

  var last = 0, drawn = 0, vis = false, slow = 0, fr = 0, on = false;
  new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) requestAnimationFrame(frame); }).observe(root);
  var going = false;
  function frame(now) {
    if (!vis) { going = false; return; } if (going === now) return; going = now; requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    var dt = Math.min(.1, Math.max(.001, (now - last) / 1000)); if (now - last > 400) dt = .016; last = now;
    var H = innerHeight, W = innerWidth, b = root.getBoundingClientRect(), y = -b.top / H, S = b.height / H - 1;
    var o2 = y > .8 && y < S - .02; if (o2 !== on) { on = o2; root.classList.toggle('dawn-on', on); }
    var z = y > 1.9; if (z !== was) { was = z; set(z); }
    [rise, hop, flash, cx, cy].concat(reels.map(function (r) { return r.s; })).forEach(function (s) { run(s, dt); });
    if (zero) tz += dt;
    var t = Math.max(0, tz - 1.4);
    // 0 に着いたら、硬貨がはなれて、うしろの光の輪が「0」になる
    var L = reels[reels.length - 1], k = clamp(L.s.x, 0, 1.15), R = Math.min(W * .22, H * .155), sc = R / (.3 * fs), yw = .46 * fs * sc, X = W / 2 - (R * 2 + yw) / 2 + R, Y = H * .54 - R, lift = sky ? Math.min(14, t * 2) : 0;
    var wide = mix(1.55, 1, ease((W / H - .5) / .7)), Z = ease(y / 1.2) * .8, zz = 1 + Z * .22;
    var sx = (X - W / 2) / H / zz * wide, sy = (1 - (Y - lift) / H - .36) / zz + .36, r0 = R / H / zz;
    if (zero && t > 0 && !gone) { gone = true; flash.v = 7; hop.v += 1.2; cy.v = .9; }
    if (gone) { cx.to = .16; cy.to = (.235 + r0 * .28 - sy) / r0; if (still) { cx.x = cx.to; cy.x = cy.to; } if (tz > 1.9) root.classList.add('dawn-day'); }
    var out = zero && sky ? clamp(t / .18, 0, 1) : 0, ox = L.box.offsetLeft + L.box.offsetWidth / 2 - box / 2, s = mix(1, sc, k), by = H * .43;
    num.style.transform = 'translate3d(' + (-box / 2 + (X - W / 2 - ox * sc) * k).toFixed(1) + 'px,' + (-num.offsetHeight / 2 + (Y - by - .055 * fs * sc) * k - lift).toFixed(1) + 'px,0) scale(' + (s * hop.x).toFixed(4) + ')';
    reels.forEach(function (r) { r.el.style.transform = 'translate3d(0,' + (-(1 + r.s.x * r.n) * 1.24).toFixed(4) + 'em,0)'; });
    commas.forEach(function (c) { c.style.opacity = clamp(1 - k * 3, 0, 1); }); L.box.style.opacity = 1 - out;
    if (!sky) return;
    var to = zero ? mix(.64, .86, ease((tz - 1.1) / 1.5)) : mix(.05, .42, ease((y - .4) / 1.5)); D += still ? to - D : (to - D) * (1 - Math.exp(-dt * 5));
    if (now - drawn < 30) return; var g = now - drawn; drawn = now;
    if (!still) sky.time += Math.min(.05, g / 1000);
    sky.dawn = D; sky.open = mix(.42, 1.3, ease((y + .1) / 1.7)); sky.zoom = Z; sky.flash = clamp(flash.x, 0, 1.4);
    sky.sun = [sx, sy, r0 * (gone ? hop.x : 1), clamp(rise.x, 0, 1.04)]; sky.ring = [clamp(rise.x * 1.3, 0, 1), cx.x, cy.x, zero ? clamp(rise.x * 1.3, 0, 1) + clamp(t / .22, 0, 1) : 0]; sky.draw();
    if (!sky.fix && g < 200) { fr++; if (g > 44) slow++; if (fr > 40) { if (slow > 16 && (sky.q || 1) > .45) { sky.q = (sky.q || 1) * .78; size(); } fr = slow = 0; } }
  }
  window.__dawn = { sky: sky, set: set };
})();
