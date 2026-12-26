// ふざけた選択のあとに、本当に起きる事。どれも async X => {}。終わったら、目の場所と机の上を、もとにもどす（場面の続きが止まらないように）
import { THREE, part, G, group } from '../toon.js';
import { shake, cam } from '../core.js';
import { audio } from '../audio.js';
import { TY } from './engine.js';
import * as T from './table.js';

const V = THREE.Vector3, pick = a => a[Math.random() * a.length | 0], lerp = (a, b, k) => a + (b - a) * k, PI = Math.PI;
const M = 'ミナトさん', hit = n => { try { audio.play(n); } catch { /* 音なしでも動く */ } };
const g = (X, t) => X.E.say(X.cast.guest, M, t), w = (X, t) => X.E.say(X.cast.waiter, '給仕の人', t), s = (X, t) => X.E.say(X.cast.somm, 'ソムリエ', t), off = (X, who, t) => X.E.say(null, who, t);
const sfx = (X, n, v = 0.7) => X.snd?.play?.(n, { volume: v }), pop = (X, t, k = 'gag') => X.UI?.pop?.(t, k), bg = (X, p) => X.E.bg(p);
const react = (X, k, o) => bg(X, X.cast.guest?.react?.(k, o));
/** 店じゅうが、こちらを見て、しーんとなる */
const silence = (X, sec = 1.5) => { const { E, snd, cast } = X; snd?.chatter?.(0); snd?.piano?.(false); bg(X, cast.stare?.([E.me.x, E.me.h, E.me.z], sec)); bg(X, E.wait(sec + 0.3).then(() => { snd?.chatter?.(0.6); snd?.piano?.(true); })); };
const candle = (X, on) => { try { X.rest.set?.('candle', on ? 1 : 0); } catch { /* なくてもよい */ } };
/** 物を、山なりに飛ばす。to は世界の場所 */
export async function fly(X, o, to, h = 0.35, sec = 0.7, spin = 9) { const { E, D } = X, root = D.root; root.attach(o); const a = o.position.clone(), b = root.worldToLocal(new V(...to)), r = o.rotation.x; await E.tween(sec, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * PI) * h; o.rotation.x = r + spin * k; }, k => k); }
const drop = (X, color, p, r = 0.03) => { const m = T.spill(color, r); X.D.root.add(m); m.position.set(p[0], 0.002, p[1]); m.grow?.(1); return m; };
/** 目の前に、小さな物を出す（カメラについて動く）。sec のあと消える */
const face = (X, make, p, sec) => { const o = group(cam); make(o); o.position.set(...p); bg(X, X.E.wait(sec).finally(() => o.removeFromParent())); return o; };
const hands = (X, f, sec) => X.E.tween(sec, k => { for (const [side, x, y, o] of f(k)) X.E.handAt(side, X.E.seen(x, y, 0.5), { up: 1, curl: 0.2, ...o }); }, k => k);

/** 短い出来事を、順にならべる。文字の組＝せりふ（g ミナトさん、w 給仕、s ソムリエ、m 案内の人、me 自分、in 心の声、ほかは その名前）。物＝{ pop, sfx, hit, react, shake, hush, wait } */
export async function act(X, ...L) {
  const { E, cast } = X; for (const a of L) {
    if (Array.isArray(a)) { const [k, t] = a; if (k === 'in') await E.inner(t, 1.4); else if (k === 'me') await E.say(null, 'あなた', t, { sec: 1.2 }); else if (k === 'g') await g(X, t); else if (k === 'w') await w(X, t); else if (k === 's') await s(X, t); else if (k === 'm') await E.say(cast.maitre, '案内の人', t); else await off(X, k, t); continue; }
    if (a.sfx) sfx(X, a.sfx, a.v ?? 0.8); if (a.hit) hit(a.hit); if (a.pop) pop(X, a.pop, a.k); if (a.react) react(X, a.react); if (a.shake) shake(a.shake); if (a.hush) silence(X, a.hush); if (a.wait) await E.wait(a.wait);
  }
}
export const GAG = {
  // ================================================================ 入口と席
  /** うしろから、いすへとびのる。着地した後は ch-door の sit が続ける */
  async leap(X) {
    const { E } = X, me = E.me; E.mode('still'); await E.goTo([0, -3.45], 0.45); await E.turn(0, -0.12, 0.2); await E.height(1.3, 0.16); hit('whoosh'); pop(X, 'とうっ！');
    await E.tween(0.55, k => { me.z = lerp(-3.45, -5.0, k); me.h = 1.3 + Math.sin(k * PI) * 1.05 - k * 0.1; me.pitch = lerp(-0.12, -0.9, k); }, k => k); hit('boing'); sfx(X, 'chairPull', 1); shake(1); sfx(X, 'forkDrop', 0.6);
    for (let i = 0; i < 4; i++) bg(X, E.wait(i * 0.13).then(() => sfx(X, 'glassClink', 0.5))); candle(X, 0); bg(X, X.cast.guest?.react?.('surprise')); await E.tween(0.5, k => { me.h = 1.2 + Math.abs(Math.sin(k * PI * 3)) * 0.2 * (1 - k); me.pitch = lerp(-0.9, -0.2, k); }); silence(X, 1.8); await E.wait(0.7); candle(X, 1);
    await g(X, pick(['……着地、9.5点。0.5点は、フォークの分です', '……いすって、そう使うんでしたっけ', '……今、天井の近くに、いましたよね？']));
  },
  /** 背もたれをまたいで、ころげ落ちる */
  async vault(X) {
    const { E } = X, me = E.me, at = [me.x, me.z], y = me.yaw; E.mode('still'); await E.goTo([0.05, -4.0], 0.5); await E.turn(0, -0.35, 0.2); await E.tween(0.6, k => { me.h = lerp(1.55, 2.0, k); }); await E.inner('（足が、とどかな……）', 0.7); hit('slide');
    await E.tween(0.3, k => { me.h = lerp(2.0, 0.32, k * k); me.pitch = lerp(-0.35, 0.82, k); me.yaw = 0.5 * k; }, k => k); hit('crash'); shake(1); pop(X, 'どんがらがっしゃーん'); silence(X, 2); bg(X, X.cast.guest?.react?.('surprise')); await E.wait(0.8); await E.inner('（……天井の絵が、きれいだ）', 1.4);
    await E.say(X.cast.maitre, '案内の人', pick(['……いすは、前からでも、おすわりいただけます', '……当店の床も、おほめにあずかり、光栄です'])); await E.tween(0.7, k => { me.h = lerp(0.32, 1.55, k); me.pitch = lerp(0.82, -0.05, k); me.yaw = lerp(0.5, 0, k); }); await E.goTo([at[0] || -0.85, Math.max(at[1], -4.2)], 0.4); me.yaw = y; E.mode('walk');
  },
  async janken(X) {
    const { E } = X, me = X.E.me; void me; await E.say(null, 'あなた', '最初はグー！', { sec: 0.9 }); bg(X, X.cast.guest?.gesture?.('here')); const v = Math.random() * 3 | 0; await hands(X, k => [['R', 0.12, -0.12 + Math.abs(Math.sin(k * PI * 3)) * 0.1, { curl: k < 0.8 ? 1 : [1, 0.05, 0.4][v], point: v === 2 && k > 0.8 ? 1 : 0 }]], 1.2); pop(X, 'ぽん！'); hit('clap'); silence(X, 1.2);
    await g(X, pick(['……勝ちました。では、奥の席を', '……負けました。でも、奥の席を、すすめられている気がします', '……あいこです。あいこが、いちばん、はずかしいですね']));
  },
  async jam(X) { const { E } = X; E.bg(E.turn(E.me.yaw + 0.5, -0.05, 0.3)); sfx(X, 'plateClear', 1); shake(0.7); hit('crash'); pop(X, 'ガシャーン！'); silence(X, 1.6); await E.say(X.cast.maitre, '案内の人', '……通路は、1名さまぶんの、はばでございます'); await g(X, '……うで、ほどきましょうか'); },
  async usher(X) { const { E } = X; await E.say(null, 'あなた', 'こっちです！ ついてきて！', { sec: 1.1 }); await E.say(X.cast.maitre, '案内の人', pick(['……そちらは、厨房で、ございます', '……わたくしを、案内して、くださるので？'])); hit('gag'); },
  async squeeze(X) { const { E } = X, me = E.me, y = me.yaw; await E.say(null, 'あなた', 'せーの！', { sec: 0.7 }); sfx(X, 'doorHeavy', 1); shake(0.6); pop(X, 'ぎゅうっ'); await E.tween(1.1, k => { me.yaw = y + Math.sin(k * 26) * 0.09 * (1 - k); }, k => k); me.yaw = y; react(X, 'wince'); await g(X, '……はさまりました。……2人とも'); hit('boing'); },
  async underTable(X) { const { E } = X, p = E.me.pitch; await E.turn(E.me.yaw, -1.05, 0.35); sfx(X, 'tapUi'); const o = face(X, q => { part(q, G.round(0.07, 0.14, 0.008, 0.01), 0x23262e); part(q, G.box(0.06, 0.12, 0.002), 0xbfe9ff, { p: [0, 0, 0.006], flat: true, line: 0 }); }, [0.03, -0.12, -0.38], 2.6); o.rotation.x = -0.4; await E.wait(0.9); react(X, 'glance'); await g(X, pick(['……ひざの上に、どなたか、いらっしゃるんですか？', '……顔が、青く光っていますよ'])); await E.turn(E.me.yaw, p, 0.4); },

  // ================================================================ 注文とワイン
  async snap(X) { const { E } = X; bg(X, hands(X, k => [['R', 0.17, -0.04, { curl: k < 0.5 ? 0.9 : 0.3, thumb: 1 }]], 0.8)); await E.wait(0.4); sfx(X, 'tock', 1); hit('clap'); pop(X, 'パチン！'); candle(X, 0); silence(X, 1.8); await E.wait(1); await g(X, pick(['……ろうそくが、消えました', '……手品、でしたか？'])); candle(X, 1); await off(X, '奥の席', '……よばれましたか、わたし'); },
  async peekPhone(X) { const { E } = X, p = E.me.pitch; await E.turn(E.me.yaw, -1.05, 0.35); sfx(X, 'tapUi'); face(X, q => { part(q, G.round(0.07, 0.14, 0.008, 0.01), 0x23262e); part(q, G.box(0.06, 0.12, 0.002), 0xbfe9ff, { p: [0, 0, 0.006], flat: true, line: 0 }); }, [0.03, -0.12, -0.38], 2.6).rotation.x = -0.4; await E.wait(0.9); await w(X, '……「ノワ　くるみ」と、出ておりますね。わたくしからも、見えます'); await E.turn(E.me.yaw, p, 0.4); },
  /** ナプキンを、えりに。白い前かけが、目の下に見える */
  async bib(X) {
    const { E, D } = X, n = D.napkin.g, vis = n.visible, q = new V(); sfx(X, 'cloth'); n.visible = false; const b = group(cam); part(b, G.round(0.26, 0.24, 0.006, 0.03), 0xfffdf6, { p: [0, 0, 0], line: 0.8 }); part(b, G.round(0.1, 0.06, 0.008, 0.02), 0xf6efe0, { p: [0, 0.115, 0.004], line: 0.6 }); void q;
    try { await E.tween(0.35, k => { b.position.set(0, lerp(-0.6, -0.27, k), -0.42); b.rotation.x = -0.35; }); pop(X, 'ばぶー'); silence(X, 1.4); react(X, 'surprise'); await g(X, pick(['……エビでも、むきますか？', '……にあいます。3才くらいの時の、写真みたいです', '……お子さまランチ、たのみます？'])); await off(X, 'となりの席', '（……うちの子より、上手につけてる）'); await E.tween(0.25, k => { b.position.y = lerp(-0.27, -0.7, k); }); } finally { b.removeFromParent(); n.visible = vis; }
  },
  async headbutt(X) { const { E } = X, me = E.me, p = me.pitch, h = me.h; await E.tween(0.45, k => { me.pitch = lerp(p, -1.15, k); me.h = lerp(h, h - 0.3, k); }); hit('hit'); shake(0.8); pop(X, 'ゴンッ'); for (let i = 0; i < 3; i++) bg(X, E.wait(i * 0.12).then(() => sfx(X, 'glassClink', 0.6))); await E.wait(0.4); await E.tween(0.5, k => { me.pitch = lerp(-1.15, p, k); me.h = lerp(h - 0.3, h, k); }); await s(X, pick(['……グラスは、ご無事です。……お客様は？', '……机より、ていねいな方は、はじめてです'])); },
  async cheap(X) { const { E } = X; await E.say(null, 'あなた', 'いちばん安いの、くださーーい！', { sec: 1.3 }); shake(0.4); silence(X, 1.8); await E.wait(0.7); await off(X, '奥の席', pick(['……うちも、それで', '……その手が、あったか'])); await s(X, '……お声の大きさは、特級でございます'); react(X, 'wince'); },
  async candleLook(X) { const { E, D } = X; await D.lift?.('wine', 0.9); await E.inner('（ろうそくが、さかさまに見える。……きれい。……あつっ）', 1.6); sfx(X, 'fire', 0.5); pop(X, 'じゅっ'); await s(X, '……ワインを、おかんに、なさいますか？'); },
  async cuddle(X) { await X.D.lift?.('wine', 0.9); await X.E.inner('（両手で、つつむ。……ほっとする）', 1.2); await s(X, '……ココアでは、ございません'); },
  async pinch(X) { const { E } = X; await X.D.lift?.('wine', 0.5); hit('slide'); sfx(X, 'glassClink', 1); shake(0.4); pop(X, 'つるっ'); react(X, 'surprise'); await E.wait(0.4); await s(X, '……今、わたくしの寿命が、3年ほど'); },
  async fan(X) { const { E } = X; await hands(X, k => [['R', 0.08 + Math.sin(k * 40) * 0.05, -0.1, { curl: 0.05 }]], 1.2); sfx(X, 'blow'); candle(X, 0); pop(X, 'ぱたぱた'); await s(X, '……理科の実験では、ございません。どうぞ、お鼻を、近くへ'); candle(X, 1); },
  /** 鼻を、つっこむ。鼻が赤くなる */
  async noseIn(X) { const { E } = X, me = E.me, p = me.pitch; await X.D.lift?.('wine', 0.3); await E.turn(me.yaw, -0.6, 0.3); sfx(X, 'fingerWater', 1); pop(X, 'ぽちゃん'); shake(0.25); await E.wait(0.3); face(X, q => { part(q, G.sphere(0.03, 14), 0xb01c3c); part(q, G.sphere(0.008, 8), 0xffffff, { p: [-0.01, 0.012, 0.024], line: 0, flat: true }); }, [0, -0.105, -0.26], 4.2); await E.turn(me.yaw, p, 0.3); react(X, 'surprise'); await s(X, '……お鼻のほうが、先に、めしあがりましたね'); await g(X, '……トナカイ、みたいです'); },
  async gargle(X) { const { E } = X, me = E.me, p = me.pitch; await X.D.lift?.('wine', 0.4); await E.turn(me.yaw, 0.5, 0.35); pop(X, 'ガラガラガラ'); silence(X, 2.2); for (let i = 0; i < 7; i++) { sfx(X, 'fingerWater', 0.8); shake(0.16); await E.wait(0.2); } sfx(X, 'gulp', 1); await E.turn(me.yaw, p, 0.35); await s(X, pick(['……歯みがきの、しあげでしょうか', '……ワインも、おどろいております'])); await g(X, '……うがいの音で、おなかが、ひっこみました'); },
  async score(X) { sfx(X, 'pen', 1); await s(X, '……80点。のこりの20点は、どちらに？'); await g(X, '……きびしい先生ですね'); hit('gag'); },
  async speech(X) { const { E } = X; await E.say(null, 'あなた', '雨あがりの森で、子犬が、くしゃみを……', { sec: 1.8 }); bg(X, X.cast.somm?.react?.('glance')); await E.say(null, 'あなた', 'そこへ、祖母の、げたの音が……', { sec: 1.6 }); await g(X, '……あの。パンが、さめます'); await s(X, '……それは、ぶどうの話で、ございますか？'); },
  async stink(X) { const { E } = X; await E.say(null, 'あなた', 'くっっっさ!!', { sec: 0.9 }); shake(0.6); hit('shout'); silence(X, 2); await E.wait(0.8); await off(X, 'となりの席', '（……わたし、じゃ、ないよね）'); await s(X, '……ひと声で、店じゅうに、伝わりました'); },

  // ================================================================ 食事
  async armfold(X) { const { E } = X; await E.say(null, 'あなた', '…………。', { sec: 0.9 }); react(X, 'surprise'); await g(X, pick(['……わたし、何か、しましたか？', '……道場、ですか？'])); silence(X, 1); },
  async shove(X) { const { E, D } = X, d = D.current?.dish; if (!d) return; const z = d.position.z; sfx(X, 'plateSet', 1); await E.tween(0.5, k => { d.position.z = lerp(z, z - 0.2, k); }); react(X, 'surprise'); await g(X, '……えっと。お返しします'); sfx(X, 'plateSet', 1); await E.tween(0.4, k => { d.position.z = lerp(z - 0.2, z, k); }); pop(X, 'スーッ'); },
  async dilute(X) { const { E, D, rest } = X, c = D.current?.dish; await E.turn(E.me.base, -0.5, 0.25); sfx(X, 'pourWater', 1); if (c?.setLevel) bg(X, c.setLevel(1, 0.8)); await E.wait(0.9); drop(X, 0xe89a4a, [0.12, -5.68], 0.05); pop(X, 'じょぼじょぼ'); bg(X, E.tween(0.2, k => rest.set?.('kitchen', k))); sfx(X, 'doorHeavy', 1); shake(0.3); await off(X, '厨房', '……今、だれか、わたしのスープに……？'); bg(X, E.tween(0.5, k => rest.set?.('kitchen', 1 - k))); await g(X, '……シェフと、目が合いました'); },
  async drum(X) { const { E, snd } = X; for (const t of [0.22, 0.22, 0.12, 0.12, 0.3]) { sfx(X, 'plateScreech', 0.5); sfx(X, 'glassClink', 0.6); await E.wait(t); } pop(X, 'カンカンカン'); snd?.play?.('applause', { volume: 0.8 }); await off(X, '店じゅう', '（パチパチパチ……）'); await g(X, '……アンコール、来ています'); },
  async conduct(X) { const { cast } = X; for (const d of cast.others?.filter(d => d.on).slice(0, 4) ?? []) bg(X, d.nod?.(2)); sfx(X, 'laughA', 0.7); await g(X, pick(['……ピアノの人が、指揮に、合わせはじめました', '……ナイフの先が、わたしの鼻を、2回、通りました'])); },
  async poke(X) { react(X, 'surprise'); await g(X, '……フォークさんに、聞かれています？　わたし'); hit('gag'); },
  async steal(X) { const { E } = X; await hands(X, k => [['R', 0.02, -0.08 + k * 0.05, { curl: 0.2 }]], 0.7); react(X, 'wince'); hit('clap'); pop(X, 'ぺしっ'); shake(0.2); await g(X, '……これは、わたしの、です'); },
  async smear(X) { drop(X, 0x7a3a22, [0.27, -5.7], 0.035); sfx(X, 'cloth'); await X.E.inner('（ふけた。……クロスに、茶色い三日月が、できた）', 1.4); await w(X, '……（クロスが、また1まい……）'); },
  /** 骨のすきまを、ほじくる → 身が、相手のグラスへ */
  async dig(X) { const { E, D } = X; const o = part(group(D.root, [0, 0.03, -5.79]), G.sphere(0.014, 8), 0xfff3dc, { line: 0.6 }); sfx(X, 'plateScreech', 0.6); hit('boing'); await fly(X, o, [-0.17, TY + 0.13, -6.05], 0.4, 0.7); o.removeFromParent(); sfx(X, 'fingerWater', 1); pop(X, 'ぽちゃん'); react(X, 'surprise'); await g(X, '……お水が、だし汁に、なりました'); },
  async sleeve(X) { const { E } = X; await hands(X, k => [['R', 0.1 - k * 0.16, -0.13, { curl: 0.6 }]], 0.5); await E.inner('（そでが、ソース味になった）', 1.2); await g(X, '……そで、おいしそうですね'); },
  async topple(X) { sfx(X, 'forkPut', 1); await X.E.wait(0.4); hit('slide'); sfx(X, 'forkDrop', 1); shake(0.3); pop(X, 'カラーン'); react(X, 'surprise'); await g(X, '……今、ナイフが、おじぎを'); },
  async glare(X) { react(X, 'surprise'); await g(X, '……なんだか、ナイフに、見つめられています'); },
  /** 豆が、飛ぶ */
  async peas(X) { const { E, D } = X; await E.turn(E.me.base, -0.45, 0.2); for (let i = 0; i < 4; i++) { const o = part(group(D.root, [0.01 * i, 0.05, -5.78]), G.sphere(0.011, 8), 0x6fbf4a, { line: 0.5 }); bg(X, E.wait(i * 0.14).then(async () => { hit('boing'); await fly(X, o, pick([[-0.17, TY + 0.14, -6.05], [0.05, TY + 0.36, -6.6], [0.3, TY + 0.01, -6.1], [0.1, TY + 0.01, -6.25]]), 0.3, 0.6); o.removeFromParent(); })); } await E.wait(1.2); pop(X, 'ころころ…ぽーん'); react(X, 'surprise'); await g(X, pick(['……えりの中に、1つ、入りました', '……節分、ですか？'])); },
  async flash(X) { const { E, snd, UI } = X; for (let i = 0; i < 4; i++) { snd?.play?.('shutter', { volume: 1 }); UI?.flash?.(); await E.wait(0.28); } pop(X, 'パシャパシャパシャ！'); silence(X, 1.8); for (const d of X.cast.others?.filter(d => d.on).slice(0, 5) ?? []) bg(X, d.react?.('wince')); react(X, 'wince'); await E.wait(0.5); await g(X, '……目の中に、お皿の形が、のこっています'); },
  async tower(X) { const { E } = X, h = E.me.h, p = E.me.pitch; sfx(X, 'chairPull', 1); await E.tween(0.5, k => { E.me.h = lerp(h, h + 0.75, k); E.me.pitch = lerp(p, -1.1, k); }); X.snd?.play?.('shutter', { volume: 1 }); X.UI?.flash?.(); silence(X, 1.6); await off(X, 'となりの席', '（……前が、見えない）'); await E.tween(0.4, k => { E.me.h = lerp(h + 0.75, h, k); E.me.pitch = lerp(-1.1, p, k); }); },
  async aah(X) { const { E } = X; await E.say(null, 'あなた', 'はい、あーん', { sec: 0.9 }); silence(X, 2); react(X, 'surprise'); await E.wait(0.6); for (const d of X.cast.others?.filter(d => d.on).slice(0, 4) ?? []) d.mood = 'happy'; sfx(X, 'laughB', 0.7); await g(X, pick(['……店じゅうが、口を、あけています', '……（まっ赤）……ここ、フランス料理の店、ですよね'])); pop(X, 'あーん♡'); },
  async swap(X) { const { E, D } = X, d = D.current?.dish; if (d) { const z = d.position.z; sfx(X, 'plateScreech', 0.8); await E.tween(0.5, k => { d.position.z = lerp(z, z - 0.22, k); d.position.y = 0.004 + Math.sin(k * PI) * 0.12; }); drop(X, 0x7a3a22, [0.1, -5.98], 0.05); shake(0.3); pop(X, 'べちゃっ'); await E.tween(0.4, k => { d.position.z = lerp(z - 0.22, z, k); }); } react(X, 'surprise'); await g(X, '……ソースが、国境を、こえました'); },
  /** 正面へ、くしゃみ。ろうそくが消えて、相手の髪がなびく */
  async sneeze(X) { const { E, rest } = X, me = E.me, p = me.pitch; await E.say(null, 'あなた', 'は……は……', { sec: 0.8 }); await E.turn(me.yaw, 0.35, 0.3); hit('whoosh'); await E.tween(0.14, k => { me.pitch = lerp(0.35, -0.5, k); }); sfx(X, 'blow', 1); shake(1); pop(X, 'ぶえっくしょーーい!!'); candle(X, 0); bg(X, X.cast.guest?.react?.('wince')); silence(X, 2); const c = X.cast.guest; try { await E.tween(0.7, k => c?.set?.({ bow: -0.32 * Math.sin(k * PI) })); } finally { c?.set?.({ bow: 0 }); } await E.turn(me.yaw, p, 0.3); candle(X, 1); void rest; await g(X, pick(['……髪型が、変わりました', '……今、風が、ふきましたね。店の中なのに'])); },
  async honk(X) { const { E } = X; await X.D.wipe?.(); hit('fart'); pop(X, 'ちーーーん!!'); silence(X, 1.8); await E.wait(0.6); await g(X, '……そのナプキン、まだ、ひざに置くんですか？'); await w(X, '……（あれは、わたくしが、洗うのでしょうか）'); },
  async spit(X) { const { E, D } = X; const o = part(group(D.root, [0, 0.3, -5.5]), G.cap(0.003, 0.03, 6), 0xffffff, { line: 0.4 }); hit('pluck'); await fly(X, o, [0.22, TY + 0.01, -6.25], 0.18, 0.45, 14); sfx(X, 'plateSet', 0.4); pop(X, 'ぺっ'); react(X, 'wince'); await g(X, '……骨が、あいさつに、来ました'); o.removeFromParent(); },
  async dredge(X) { const { E } = X; await hands(X, k => [['R', 0.02 + Math.sin(k * 24) * 0.02, -0.16, { curl: 0.3, point: 1 }]], 1.3); await E.say(null, 'あなた', 'ほは、ほほひ……', { sec: 1 }); react(X, 'glance'); await g(X, '……歯医者さん、呼びましょうか？'); },
  /** 落ちた物を、食べる */
  async floorFood(X) { sfx(X, 'chew', 1); await X.E.inner('（ぱくっ。……クロスの、味がする）', 1.3); await off(X, 'となりの席', '（……3秒ルール!?）'); react(X, 'wince'); await g(X, '……今、見なかったことに、しますね'); },
  async flick(X) { const { E, D } = X; const o = part(group(D.root, [-0.12, 0.012, -5.66]), G.sphere(0.013, 8), 0xe88a3a, { line: 0.6 }); hit('pluck'); await fly(X, o, [2.2, 1.35, -8.4], 0.7, 0.8, 20); o.removeFromParent(); sfx(X, 'fingerWater', 0.9); pop(X, 'ピーン……ぽちゃん'); await off(X, '奥の席', '……にんじんが、ふってきた'); },
  /** 自分でびんを取りに行って、つぐ */
  async selfPour(X) { const { E, D } = X; sfx(X, 'chairPull', 0.8); sfx(X, 'pourWine', 1); await E.turn(-0.3, -0.45, 0.3); D.glasses.wine.setLevel?.(1); await E.wait(0.7); drop(X, 0x8c1230, [0.3, -5.86], 0.09); pop(X, 'どぼどぼ……あっ'); react(X, 'surprise'); await s(X, '……お仕事を、とられて、しまいました'); D.glasses.wine.lv = 0.5; D.glasses.wine.setLevel?.(0.5); },
  async oshaku(X) { const { E } = X; await E.say(null, 'あなた', 'ささ、ミナトさん、まあ一杯', { sec: 1.2 }); react(X, 'surprise'); await s(X, '……忘年会は、2階で……いえ、2階は、ございません'); await g(X, '……おっとっと、と言うべきですか？'); },
  async fishing(X) { const { E } = X; await hands(X, k => [['L', -0.12, -0.16 + Math.sin(k * 8) * 0.03, { curl: 0.7 }]], 0.6); sfx(X, 'forkDrop', 0.8); await E.inner('（足の指で、つかんで……。あっ、くつが、ぬげた）', 1.5); pop(X, 'すぽっ'); await w(X, '……お客様。くつが、通路の、まん中に'); },
  async slapdash(X) { const { E } = X; for (let i = 0; i < 3; i++) { sfx(X, 'cloth', 1); hit('clap'); await E.wait(0.22); } pop(X, 'ぱんぱん！'); react(X, 'wince'); await g(X, '……床の、ほこりが、わたしのお皿に'); },

  // ================================================================ こまった時
  async kick(X) { const { E } = X; hit('whoosh'); sfx(X, 'forkDrop', 0.8); await E.wait(0.7); hit('slide'); sfx(X, 'plateClear', 1); hit('crash'); shake(0.9); pop(X, 'つるーん！'); silence(X, 1.6); bg(X, X.cast.waiter?.react?.('surprise')); await w(X, '……ゆ、床から、銀色の、わなが……！'); },
  async cover(X) { const { E, D } = X, d = D.current?.dish; if (d) { const x = d.position.x; sfx(X, 'plateSet', 1); await E.tween(0.4, k => { d.position.x = lerp(x, x + 0.27, k); }); await g(X, '……お皿、ずいぶん、遠くへ行きましたね'); const m = drop(X, 0x8c1230, [0.27, -5.79], 0.2); await E.wait(0.5); pop(X, 'じわ〜〜'); await E.inner('（しみのほうが、皿より、大きい）', 1.2); await E.tween(0.4, k => { d.position.x = lerp(x + 0.27, x, k); }); m.removeFromParent(); } },
  async toilet(X) { const { E } = X; await E.say(null, 'あなた', 'トイレ、行ってきまーーす！', { sec: 1.2 }); silence(X, 1.8); await E.wait(0.6); await off(X, '店じゅう', '（……いってらっしゃい）'); hit('gag'); },

  // ================================================================ 会計と帰り
  async bean(X) { const { E } = X; await E.say(null, 'あなた', 'パンが2つで……ええと、水が1ぱい……', { sec: 1.5 }); sfx(X, 'pen', 1); await g(X, pick(['……パンは、3つです。正直に、言います', '……そこに、わたしの笑顔は、いくらで入っていますか？'])); hit('gag'); },
  async cross(X) { const { E } = X; await hands(X, k => [['R', 0.05, -0.05, { point: 1, curl: 0.7 }], ['L', -0.05, -0.05, { point: 1, curl: 0.7 }]], 1); bg(X, X.cast.waiter?.react?.('surprise')); await w(X, '……ばつ。……お口に、合いませんでしたか？'); await off(X, '厨房', '（がしゃーん）'); shake(0.3); },
  async screech(X) { const { E } = X, me = E.me, z = me.z; for (let i = 0; i < 3; i++) { sfx(X, 'chairPull', 1); sfx(X, 'plateScreech', 0.7); shake(0.35); await E.tween(0.28, k => { me.z = z + (i + k) * 0.06; }); } pop(X, 'ぎぎぎぎぎ'); silence(X, 1.5); react(X, 'wince'); await g(X, '……今ので、眠っていた歯が、起きました'); await E.tween(0.3, k => { me.z = lerp(z + 0.18, z, k); }); },
  async soso(X) { const { E } = X; await E.say(null, 'あなた', 'まあまあ、でした', { sec: 0.9 }); sfx(X, 'doorHeavy', 1); await off(X, '厨房の奥', '……まあ、まあ!?'); hit('crash'); shake(0.6); await E.wait(0.4); await off(X, '厨房の奥', '（……すすり泣く声）'); },
  async leaking(X) { const { mem } = X; mem.sprays = Math.max(mem.sprays ?? 0, 4); sfx(X, 'spray', 1); await X.E.inner('（ポケットの中で、「しゅっ」と鳴った。……ずっと、鳴っている）', 1.6); },
};
