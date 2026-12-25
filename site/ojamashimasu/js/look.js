// 画面の仕上げ:隅の陰影(AO)、光のにじみ、白飛びしない色調整、周辺減光。重い端末では自動で軽くする
import * as THREE from 'three';

// 明るい所だけをなだらかに丸める。色味は残す(直接描くときも、仕上げを通すときも同じ式)
const TONE = `
vec3 ojTone( vec3 c ) {
  c = max( c, 0.0 ); float s = 0.42, x = min( c.r, min( c.g, c.b ) ), o = x < 0.06 ? x - 8.0 * x * x : 0.0312; c -= o * 0.6;
  float p = max( c.r, max( c.g, c.b ) ); if ( p < s ) return c;
  float k = 0.985 - s, q = s + k * ( 1.0 - exp( -( p - s ) / k * 0.92 ) ); c *= q / p;
  return mix( c, vec3( q ), 1.0 - 1.0 / ( 0.16 * ( p - q ) + 1.0 ) );
}`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `${TONE}\nvec3 CustomToneMapping( vec3 color ) { return ojTone( color * toneMappingExposure ); }`);

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const pass = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const LEVELS = [ // 画素の細かさの上限、仕上げの有無、懐中電灯の影
  { pr: 1, post: false, torch: false }, { pr: 1.4, post: false, torch: false }, { pr: 1.15, post: true, torch: false }, { pr: 1.75, post: true, torch: true },
];

export class Look {
  constructor(renderer, touch) {
    this.r = renderer; renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false;
    this.can = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
    const ask = Number(new URLSearchParams(location.search).get('q') ?? NaN); this.fixed = ask >= 0 && ask <= 3;
    this.level = this.fixed ? ask : touch ? 1 : 3; if (!this.can) this.level = Math.min(1, this.level);
    this.slow = 0; this.n = 0; this.sum = 0; this.w = 1; this.h = 1; this.grade = { exposure: 1, tint: new THREE.Color(1, 1, 1), danger: 0, bloom: 1 };
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.scene.add(this.tri);
  }
  get q() { return LEVELS[this.level]; }

  resize(w, h) {
    this.w = w; this.h = h; const r = this.r, pr = Math.min(window.devicePixelRatio || 1, this.q.pr); r.setPixelRatio(pr); r.setSize(w, h, false);
    if (this.q.post) this.build(Math.max(2, Math.floor(w * pr)), Math.max(2, Math.floor(h * pr)));
  }

  build(w, h) {
    if (this.main && this.main.width === w && this.main.height === h) return;
    this.free(); const HF = THREE.HalfFloatType, rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a), Math.max(1, b), { type: HF, depthBuffer: false, generateMipmaps: false, ...o });
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.main = rt(w, h, { depthBuffer: true, depthTexture: depth, samples: 4 }); const hw = w >> 1, hh = h >> 1;
    this.ao = [0, 1].map(() => rt(hw, hh, { type: THREE.UnsignedByteType })); this.glow = [2, 3, 4, 5].map((k) => rt(w >> k, h >> k));
    const U = (v) => ({ value: v }), half = new THREE.Vector2(1 / hw, 1 / hh);
    this.mats ||= {};
    this.mats.ao = pass(`
      uniform sampler2D tDepth; uniform vec2 px, tanFov, off; uniform float near, far, scale; varying vec2 vUv;
      float vz( vec2 uv ) { float d = texture2D( tDepth, uv ).x; return near * far / ( far - d * ( far - near ) ); }
      vec3 at( vec2 uv ) { float z = vz( uv ); return vec3( ( uv * 2.0 - 1.0 + off ) * tanFov * z, -z ); }
      void main() {
        vec3 p = at( vUv ); float z = -p.z; if ( z > 24.0 ) { gl_FragColor = vec4( 1.0 ); return; }
        vec3 l = at( vUv - vec2( px.x, 0.0 ) ), r = at( vUv + vec2( px.x, 0.0 ) ), b = at( vUv - vec2( 0.0, px.y ) ), t = at( vUv + vec2( 0.0, px.y ) );
        vec3 dx = abs( l.z - p.z ) < abs( r.z - p.z ) ? p - l : r - p, dy = abs( b.z - p.z ) < abs( t.z - p.z ) ? p - b : t - p, n = normalize( cross( dx, dy ) );
        float a = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), sum = 0.0, R = 0.62, near2 = 0.0;
        float rad = min( R * scale / z, 0.24 );
        for ( int i = 0; i < 12; i ++ ) {
          float f = ( float( i ) + 0.5 ) / 12.0, an = a + f * 6.2832 * 2.0; vec2 o = vec2( cos( an ), sin( an ) * px.y / px.x ) * rad * f * f + sign( vec2( cos( an ), sin( an ) ) ) * px * 0.7;
          vec3 v = at( vUv + o ) - p; float d2 = dot( v, v ), c = max( 0.0, dot( v, n ) - 0.012 - z * 0.0022 ) / sqrt( d2 + 1e-4 );
          sum += c * smoothstep( R * R, 0.0, d2 );
        }
        float ao = clamp( 1.0 - sum / 12.0 * 2.7, 0.0, 1.0 ); gl_FragColor = vec4( mix( ao, 1.0, smoothstep( 11.0, 24.0, z ) ), min( z / 24.0, 1.0 ), 0.0, 1.0 );
      }`, { tDepth: U(depth), px: U(half), tanFov: U(new THREE.Vector2()), off: U(new THREE.Vector2()), near: U(0.05), far: U(150), scale: U(1) });
    this.mats.blur = pass(`
      uniform sampler2D tAO; uniform vec2 dir; varying vec2 vUv;
      void main() { vec2 c = texture2D( tAO, vUv ).xy; float s = c.x, w = 1.0; for ( int i = -3; i <= 3; i ++ ) { if ( i == 0 ) continue; vec2 q = texture2D( tAO, vUv + dir * float( i ) ).xy; float k = max( 0.0, 1.0 - abs( q.y - c.y ) * 24.0 / max( 0.06, c.y * 2.0 ) ) * ( 1.0 - abs( float( i ) ) * 0.17 ); s += q.x * k; w += k; } gl_FragColor = vec4( s / w, c.y, 0.0, 1.0 ); }`, { tAO: U(null), dir: U(new THREE.Vector2()) });
    this.mats.down = pass(`
      uniform sampler2D tIn; uniform vec2 px; uniform float cut; varying vec2 vUv;
      vec3 g( vec2 o ) { vec3 c = min( texture2D( tIn, vUv + o * px ).rgb, vec3( 14.0 ) ); float l = max( c.r, max( c.g, c.b ) ); return cut > 0.0 ? c * smoothstep( cut, cut * 2.6, l ) : c; }
      void main() { gl_FragColor = vec4( g( vec2( 0.0 ) ) * 0.28 + ( g( vec2( 1.5, 1.5 ) ) + g( vec2( -1.5, 1.5 ) ) + g( vec2( 1.5, -1.5 ) ) + g( vec2( -1.5, -1.5 ) ) ) * 0.18, 1.0 ); }`, { tIn: U(null), px: U(new THREE.Vector2()), cut: U(0) });
    this.mats.up = pass(`
      uniform sampler2D tIn; uniform vec2 px; varying vec2 vUv;
      void main() { vec3 c = vec3( 0.0 ); for ( int i = -1; i <= 1; i ++ ) for ( int j = -1; j <= 1; j ++ ) c += texture2D( tIn, vUv + vec2( float( i ), float( j ) ) * px * 1.3 ).rgb * ( i == 0 ? 2.0 : 1.0 ) * ( j == 0 ? 2.0 : 1.0 ); gl_FragColor = vec4( c / 16.0 * 0.75, 1.0 ); }`, { tIn: U(null), px: U(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mats.out = pass(`
      uniform sampler2D tMain, tAO, tGlow; uniform float exposure, danger, bloom, time, aspect; uniform vec3 tint; varying vec2 vUv; ${TONE}
      void main() {
        vec3 c = texture2D( tMain, vUv ).rgb; float l = dot( c, vec3( 0.25, 0.65, 0.1 ) ), ao = texture2D( tAO, vUv ).x;
        // 影の中は真っ黒にせず、少し暖かい色を残す
        vec3 shade = pow( vec3( max( ao, 0.02 ) ), vec3( 0.92, 1.02, 1.1 ) ); c *= mix( shade, vec3( 1.0 ), smoothstep( 0.9, 3.0, l ) * 0.8 );
        c += texture2D( tGlow, vUv ).rgb * bloom; vec2 q = ( vUv - 0.5 ) * vec2( min( aspect, 1.6 ), 1.0 ); float v = dot( q, q );
        c *= 1.0 - smoothstep( 0.16, 1.15, v ) * ( 0.32 + danger * 0.6 );
        c = ojTone( c * tint * exposure );
        float g = dot( c, vec3( 0.25, 0.65, 0.1 ) ); c = mix( vec3( g ), c, 1.09 - danger * 0.5 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.2 );
        c.r += danger * smoothstep( 0.2, 0.9, v ) * 0.12;
        c = mix( c * 12.92, 1.055 * pow( max( c, 0.0 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
        c += ( fract( sin( dot( gl_FragCoord.xy + time, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) * 0.016;
        gl_FragColor = vec4( c, 1.0 );
      }`, { tMain: U(this.main.texture), tAO: U(this.ao[0].texture), tGlow: U(this.glow[0].texture), exposure: U(1), danger: U(0), bloom: U(1), time: U(0), aspect: U(w / h), tint: U(new THREE.Color(1, 1, 1)) });
  }
  free() { for (const t of [this.main, ...(this.ao || []), ...(this.glow || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } this.main = null; for (const m of Object.values(this.mats || {})) m.dispose(); }

  // 描き方の準備を、最初の1コマの前にまとめて(同時に)すませる。順番に準備すると、初めて開いたときに何秒も止まる
  prepare(scene, camera) {
    const r = this.r, was = r.getRenderTarget(); r.setRenderTarget(this.q.post ? this.main : null);
    let list; try { list = [...r.compile(scene, camera)]; } catch { return Promise.resolve(); } finally { r.setRenderTarget(was); }
    // 待っている間に家が片づけられた材質は、済んだことにする(Three.js の compileAsync は、ここでエラーになる)
    const t0 = performance.now(), busy = (m) => { const p = r.properties.get(m).currentProgram; return p && !p.isReady(); };
    return new Promise((ok) => { const look = () => { list = list.filter(busy); if (!list.length || performance.now() - t0 > 12000) ok(); else setTimeout(look, 12); }; look(); });
  }

  quad(mat, target) { this.tri.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }

  draw(scene, camera) {
    const r = this.r, G = this.grade; r.info.reset(); r.toneMappingExposure = G.exposure;
    if (!this.q.post) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const M = this.mats, clear = r.autoClear; r.setRenderTarget(this.main); r.render(scene, camera);
    const a = M.ao.uniforms, tan = Math.tan(camera.fov * Math.PI / 360), pm = camera.projectionMatrix.elements; a.tanFov.value.set(1 / pm[0], 1 / pm[5]); a.off.value.set(pm[8], pm[9]); a.near.value = camera.near; a.far.value = camera.far; a.scale.value = 0.5 / (tan * camera.aspect); this.quad(M.ao, this.ao[0]);
    M.blur.uniforms.tAO.value = this.ao[0].texture; M.blur.uniforms.dir.value.set(1 / this.ao[0].width, 0); this.quad(M.blur, this.ao[1]); M.blur.uniforms.tAO.value = this.ao[1].texture; M.blur.uniforms.dir.value.set(0, 1 / this.ao[0].height); this.quad(M.blur, this.ao[0]);
    let src = this.main; this.glow.forEach((t, i) => { M.down.uniforms.tIn.value = src.texture; M.down.uniforms.px.value.set(1 / src.width, 1 / src.height); M.down.uniforms.cut.value = i ? 0 : 0.95; this.quad(M.down, t); src = t; });
    r.autoClear = false; for (let i = this.glow.length - 1; i > 0; i--) { M.up.uniforms.tIn.value = this.glow[i].texture; M.up.uniforms.px.value.set(1 / this.glow[i].width, 1 / this.glow[i].height); this.quad(M.up, this.glow[i - 1]); } r.autoClear = clear;
    const o = M.out.uniforms; o.exposure.value = G.exposure; o.danger.value = G.danger; o.bloom.value = 0.24 * G.bloom; o.time.value = (o.time.value + 1.7) % 61; o.tint.value.copy(G.tint); this.quad(M.out, null);
  }

  // 1秒ごとに速さを見て、続けて遅ければ1段軽くする
  tick(dt) {
    if (this.fixed || this.level === 0 || document.hidden) return false;
    if (dt > 0.2) return false; this.sum += dt; if (++this.n < 45) return false;
    const avg = this.sum / this.n; this.sum = this.n = 0; this.slow = avg > 1 / 38 ? this.slow + 1 : 0; if (this.slow < 3) return false;
    this.slow = -2; this.level--; this.resize(this.w, this.h); return true;
  }
}
