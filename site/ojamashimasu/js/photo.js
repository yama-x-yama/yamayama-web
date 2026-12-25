// 写真:盗った物の絵と、見つかった瞬間の1枚。ゲームの画面(canvas)に描いて写し取る
import * as THREE from 'three';

export class Photo {
  constructor(renderer) { this.renderer = renderer; this.cache = new Map(); this.scene = null; }

  // 家が変わったら、その家の小物の絵は捨てる
  forget() { for (const k of this.cache.keys()) if (typeof k === 'object') this.cache.delete(k); }
  // 物の絵(320×240、背景つき)
  thumb(game, shape) {
    if (this.cache.has(shape)) return this.cache.get(shape);
    const r = this.renderer, el = r.domElement, pr = r.getPixelRatio();
    if (!this.scene) {
      this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0xdfe8de);
      this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c4b8, 2.1));
      const d = new THREE.DirectionalLight(0xfff4e0, 2.6); d.position.set(-1.2, 2.4, 1.8); d.target.position.set(0, 0, 0); this.scene.add(d);
      this.camera = new THREE.PerspectiveCamera(26, 4 / 3, 0.01, 30);
    }
    const g = game.info.makeItem(shape), Y = 500; // 家の灯りの箱から外れた高さに置く
    g.rotation.y = 0.42; g.position.set(0, Y, 0); g.updateMatrixWorld(true); this.scene.add(g);
    const s = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), k = s.radius / Math.sin(13 * Math.PI / 180) * 0.92;
    this.camera.position.set(s.center.x, s.center.y + k * 0.5, s.center.z + k * 0.87); this.camera.lookAt(s.center); this.camera.updateMatrixWorld();
    const W = Math.min(320, el.width / pr), H = W * 0.75, size = r.getSize(new THREE.Vector2());
    r.setRenderTarget(null); r.setViewport(0, size.y - H, W, H); r.setScissor(0, size.y - H, W, H); r.setScissorTest(true);
    const ex = r.toneMappingExposure; r.toneMappingExposure = 1; r.render(this.scene, this.camera); r.toneMappingExposure = ex;
    const c = document.createElement('canvas'); c.width = 320; c.height = 240;
    c.getContext('2d').drawImage(el, 0, 0, Math.round(W * pr), Math.round(H * pr), 0, 0, 320, 240);
    r.setScissorTest(false); r.setViewport(0, 0, size.x, size.y);
    this.scene.remove(g); g.traverse((o) => o.geometry?.dispose());
    this.cache.set(shape, c); if (this.cache.size > 90) this.cache.delete(this.cache.keys().next().value);
    return c;
  }

  // 今の画面を切り取る(横長)。描いた直後に呼ぶ
  snap(w = 940, h = 560) {
    const el = this.renderer.domElement, c = document.createElement('canvas'); c.width = w; c.height = h;
    const k = Math.min(el.width / w, el.height / h), sw = w * k, sh = h * k;
    c.getContext('2d').drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
    return c;
  }
}
