// BGM。没後100年以上の作曲家のクラシックを、楽譜のデータから WebAudio で演奏する（録音は使わない。編曲は自作）。
// audio.js から createMusic(kit) で使う。1音 = 音源1つ + 音量1つ（長いカズーだけ、ゆらし用に +2）。
//
// 楽譜の書き方（空白区切り）
//   c#5  bb3+d4      音（# と b）。+ は和音。 .  は休み
//   a5*3  a5*2/3     長さ。単位は各パートの unit（拍）
//   ' 短く  _ 長く  > 強く  ! とても強く  , 弱く  ~ トリル
//   (g5)f5           前に短い飾りの音   @0.6 ここからの強さ   R4 4小節休み   | 小節線（長さを確かめるため）
//   bd sn cy hh tr wb  大太鼓・小太鼓・シンバル・小シンバル・トライアングル・木魚

const MAX_NOTES = 16; // 同時に鳴る音の数。主旋律だけは +6 まで許す
const STEP = 0.5;     // 何拍ずつ予約するか

const rep = (s, n) => Array(n).fill(s).join(' ');
const up = (s, n) => s.replace(/\b([a-g][#b]?)(\d)/g, (m, p, o) => p + (Number(o) + n)); // n オクターブ上げる
const short = (s) => s.split(' ').map((x) => (x === '|' ? x : `${x}'`)).join(' '); // 全部短く切る
const num = (s) => { const [a, b] = s.split('/'); return b ? a / b : Number(a); };

const PITCH = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function midi(s) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(s);
  return m ? PITCH[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1) : null;
}

// 伴奏づくり：コード名の列を「ブン」と「チャッ」に分ける
const pah = (list) => list.split(' ').map((c) => (c === '|' ? c : c === '.' ? '. .' : `. ${c}'`)).join(' ');

// ================================================================ 曲

// ---- ボッケリーニ：弦楽五重奏曲 G.275（作品11-5）第3楽章 メヌエット（主部）。単位は16分音符
const POLITE = (() => {
  const up = "(b5)a5 g#5 a5 b5", ask = "c5*3 e4'";
  const a = "a5*2' a4*4 c#5*4_ e5*2' | e5*2_ d5*2' d5*4' (e5)d5 c#5 d5 e5 | d5*2' e4*4 b4*4_ d5*2' |";
  const one = (next) => `${a} d5*2_ c#5*2' c#5*4' a5*3> f#5' |
    ${rep("e5*2_ d#5*2' d#5*2' d#5*2' a5*3> f#5' |", 2)}
    g#5*2' e5*2' c#5*2' a5*2' (g#5)f#5*4~ | e5*4 e4*2' .*2 ${next} |`;
  const two = (next) => `b4*2' e4*2' e4*2' e4*2' a4*3 e4' | g#4*2' e4*2' e4*2' e4*2' c5*3 e4' |
    b4*2' e4*2' e4*2' e4*2' a4*3 e4' | g#4*2' e4*2' e4*2' e4*2' ${up} |
    ${a} d5*2_ c#5*2' c#5*4' d5*3> b4' |
    ${rep("a4*2_ g#4*2' g#4*2' g#4*2' d5*3> b4' |", 2)}
    c#5*2' a4*2' f#4*2' d5*2' b4*4~ | a4*4 a3*2' .*2 ${next} |`;
  const bass1 = "a2' a2' a2' | e3' e3' e3' | e2' e2' e2' | a2' a2' a2' | b2' b2' b2' | b2' b2' b2' | e3' a2' b2' | e3' e2' . |";
  const bass2 = "e3' g#3' a3' | e3' e3' e3' | e3' g#3' a3' | e3' e2' . | a2' a2' a2' | e3' e3' e3' | e2' e2' e2' | a2' a2' d2' | e2' e2' e2' | e3' e3' e2' | a2' d3' e3' | a2' a2' . |";
  const A = 'c#4+e4', E = 'b3+d4', E0 = 'g#3+b3', B = 'a3+d#4', D = 'f#3+d4';
  const ch1 = pah(`${A} ${A} ${A} | ${E} ${E} ${E} | ${E} ${E} ${E} | ${A} ${A} ${A} | ${B} ${B} ${B} | ${B} ${B} ${B} | ${E0} ${A} ${B} | ${E0} . . |`);
  const ch2 = pah(`${E} ${E} c4+e4 | ${E0} ${E0} ${E0} | ${E} ${E} c4+e4 | ${E0} . . | ${A} ${A} ${A} | ${E} ${E} ${E} | ${E} ${E} ${E} | ${A} ${A} ${D} | ${E0} ${E0} ${E} | ${E0} ${E0} ${E} | ${A} ${D} ${E} | ${A} . . |`);
  const m1 = `${up} | ${one(up)} ${one(ask)}`, m2 = `${two(ask)} ${two(up)}`;
  const bow = "R7 . . wb*1/2, wb*1/2, |"; // 終わりに、ていねいすぎるおじぎ
  return {
    bpm: 104, bar: 3, pickup: 1, level: 0.7, unit: 0.25,
    parts: [
      { inst: 'violin', vol: 0.5, lead: 1, text: `${m1} ${m2}` },
      { inst: 'piccolo', vol: 0.16, oct: 1, text: `.*4 | R7 .*8 ${up} | ${one(ask)} R12 R11 .*8 ${up} |` },
      { inst: 'bassoon', vol: 0.34, oct: -2, text: `.*4 | R16 R11 .*8 ${ask} | ${two(up)}` },
      { inst: 'pizz', vol: 0.75, unit: 1, text: `. | ${rep(bass1, 2)} ${rep(bass2, 2)}` },
      { inst: 'pizz', vol: 0.3, unit: 0.5, text: `. . | ${rep(ch1, 2)} ${rep(ch2, 2)}` },
      { inst: 'drums', vol: 0.3, unit: 1, text: `. | ${rep(bow, 2)} ${rep('R3 tr, . . | R7 . . wb*1/2, wb*1/2, |', 2)}` },
    ],
  };
})();

// ---- グリーグ：「ペール・ギュント」第1組曲 作品46-4「山の魔王の宮殿にて」。単位は8分音符。min は level がいくつから鳴るか
const RAGE = (() => {
  const a = "b2' c#3' d3' e3' f#3> d3' f#3*2' | f3> c#3' f3*2' e3> c3' e3*2' | b2' c#3' d3' e3' f#3> d3' f#3' b3' |";
  const a1 = `${a} a3' f#3' d3' f#3' a3*4> |`, a2 = `${a} f#3' d3' f#3' b3' b2*4> |`;
  const b0 = "f#3' g#3' a#3' b3' c#4> a#3' c#4*2' | d4> a#3' d4*2' c#4> a#3' c#4*2' | f#3' g#3' a#3' b3' c#4> a#3' c#4*2' | d4> a#3' d4*2' c#4*4> |";
  // 楽譜どおり、4小節ごとに1オクターブ上と入れかわる。2周目の終わりだけ締めくくる
  const tune = `${a1} ${up(a1, 1)} ${b0} ${up(b0, 1)} ${a1} ${up(a1, 1)}`, tune2 = `${a1} ${up(a1, 1)} ${b0} ${up(b0, 1)} ${a1} ${up(a2, 1)}`;
  const both = `${tune} ${tune2}`;
  const walkA = `${rep("b1' f#2' b1' f#2' |", 3)} d2' a2' d2' a2' |`, walkB = rep("f#2' c#3' f#2' c#3' | d2' a#2' f#2' c#3' |", 2);
  const walk = `${rep(walkA, 2)} ${rep(walkB, 2)} ${walkA} ${rep("b1' f#2' b1' f#2' |", 2)} b1' b2' a2' g2' | f#2' e2' c#2' b1' |`;
  const D = 'd4+f#4', C = 'c#4+f#4', FA = 'f#4+a4', FS = 'a#3+c#4', DA = 'a#3+d4';
  const chA = `. ${D}' . ${D}' | . ${C}' . c4+f#4' | . ${D}' . ${D}' | . ${FA}' . ${FA}' |`;
  const chB = rep(`. ${FS}' . ${FS}' | . ${DA}' . ${FS}' |`, 2);
  const ch = `${rep(chA, 2)} ${rep(chB, 2)} ${rep(chA, 2)}`;
  const b = short('b2 a2 g2 f#2 b2 a2 g2 f#2 |'), d = short('d3 c#3 b2 a2 d3 c#3 b2 a2 |');
  const f = short('f#3 e3 d3 c#3 f#3 e3 d3 c#3 |'), e = short('d3 c#3 d3 e3 f#3 e3 d3 c#3 |');
  const mad = `${rep(`${b} ${b} ${b} ${d}`, 2)} ${rep(`${f} ${e}`, 4)} ${b} ${b} ${b} ${d} ${b} ${b} ${b} ${b}`;
  const crash = `${rep("cy*8 | R3", 5)} cy*8 | R2 ${[0.4, 0.6, 0.8, 1].map((k) => `@${k} ${rep("sn*1/2", 4)}`).join(" ")} |`;
  const twice = (s) => `${s} ${s}`;
  return {
    bpm: 126, bar: 4, pickup: 0, level: 0.77, unit: 0.5, startLevel: 0.4, tempoByLevel: 0.35,
    parts: [
      { inst: 'bassoon', vol: 0.6, lead: 1, text: `${tune} R24` },
      { inst: 'pizz', vol: 0.5, lead: 1, text: `${tune} R24` },
      { inst: 'clarinet', vol: 0.42, oct: 1, lead: 1, text: `R24 ${tune2}` },
      { inst: 'pizz', vol: 0.45, oct: 1, lead: 1, text: `R24 ${tune2}` },
      { inst: 'tuba', vol: 0.5, unit: 1, text: twice(walk) },
      { inst: 'pizz', vol: 0.28, unit: 1, min: 0.15, text: twice(ch) },
      { inst: 'xylo', vol: 0.4, oct: 1, min: 0.3, text: both },
      { inst: 'brass', vol: 0.2, unit: 1, min: 0.5, text: twice(ch) },
      { inst: 'violin', vol: 0.32, oct: 1, min: 0.6, text: both },
      { inst: 'piccolo', vol: 0.17, oct: 2, min: 0.7, text: both },
      { inst: 'bassoon', vol: 0.4, min: 0.78, text: twice(mad) },
      { inst: 'kazoo', vol: 0.36, oct: 1, min: 0.88, text: both },
      { inst: 'drums', vol: 0.35, unit: 1, min: 0.2, text: rep(". hh' . hh' |", 48) },
      { inst: 'drums', vol: 0.55, unit: 1, min: 0.45, text: rep("bd sn, bd sn, |", 48) },
      { inst: 'drums', vol: 0.5, min: 0.65, text: twice(crash) },
    ],
  };
})();

// ---- ベートーヴェン：交響曲第5番 作品67 第1楽章の冒頭。1音 0.125 秒、最後だけ長く
const FATE = {
  bpm: 240, bar: 0, pickup: 0, level: 0.6, sfxLevel: 0.25, once: true, unit: 0.5,
  parts: [
    { inst: 'violin', vol: 0.55, lead: 1, text: "g4> g4> g4> eb4*12!" },
    { inst: 'brass', vol: 0.4, lead: 1, text: "g4> g4> g4> eb4*12!" },
    { inst: 'violin', vol: 0.4, lead: 1, text: "g3> g3> g3> eb3*12!" },
    { inst: 'bassoon', vol: 0.5, lead: 1, text: "g3> g3> g3> eb3*12!" },
    { inst: 'tuba', vol: 0.5, lead: 1, text: "g2> g2> g2> eb2*12!" },
    { inst: 'drums', vol: 0.8, lead: 1, text: ". . . bd*12!" },
  ],
};

// ---- ヴェルディ：レクイエム「怒りの日」の冒頭。単位は4分音符
const DOOM = (() => {
  const hit = "g4+bb4+d5+g5!'";
  const fall = `g5*2> f#5 f5 | e5> eb5 d5 c5 | d5*2/3> c5*2/3 bb4*2/3 c5*2/3 d5*2/3 eb5*2/3 | d5*2/3> c5*2/3 bb4*2/3 c5*7/4 d5*1/4 |`;
  const run = "g5> f5 eb5 d5 c#5> d5 c5 bb4 a4> bb4 a4 g4 f#4> g4 f4 eb4 | d4> eb4 d4 c4 bb3> c4 bb3 a3 g3> f3 eb3 d3 c3> bb2 a2 .";
  return {
    bpm: 160, bar: 4, pickup: 0, level: 0.78, fixed: true, unit: 1, // ぶっ飛びから結果画面まで、くり返して続く
    parts: [
      { inst: 'brass', vol: 0.26, lead: 1, text: `${rep(`${hit} . ${hit} . |`, 2)} R4 R2 ${hit} . . . |` },
      { inst: 'tuba', vol: 0.6, lead: 1, text: `${rep("g2!' . g2!' . |", 2)} g2*4> | g2*4> | g2*4> | g2*4> | R2 g2!' . . . |` },
      { inst: 'brass', vol: 0.4, lead: 1, text: `R2 ${fall}` },
      { inst: 'kazoo', vol: 0.34, oct: -1, lead: 1, text: `R2 ${fall}` },
      { inst: 'violin', vol: 0.24, unit: 0.5, text: `R2 ${rep(`${rep("g5'", 8)} |`, 4)}` },
      { inst: 'bassoon', vol: 0.3, unit: 0.5, text: `R2 ${rep(`${rep("g3' f#3'", 4)} |`, 4)}` },
      { inst: 'violin', vol: 0.42, unit: 0.25, lead: 1, text: `R2 R4 ${run} |` },
      { inst: 'piccolo', vol: 0.22, oct: 1, unit: 0.25, text: `R2 R4 ${run} |` },
      { inst: 'xylo', vol: 0.36, unit: 0.25, text: `R2 R4 ${run} |` },
      { inst: 'timp', vol: 0.6, unit: 0.5, text: `g2!*2 .*2 g2!*2 .*2 | g2!*2 .*2 g2!*2 .*2 | ${rep(`${rep('g2', 8)} |`, 4)} R2 g2!*2 .*6 |` },
      { inst: 'drums', vol: 0.95, lead: 1, text: `bd! . bd! . | bd! bd! bd! bd! | bd> . bd . | bd> . bd . | bd> . bd . | bd> . bd bd | bd> . . . | . . . bd> | bd! . tr . |` },
      { inst: 'drums', vol: 0.5, text: `cy . cy . | cy . cy . | cy> . . . | R5 cy! . . . |` },
    ],
  };
})();

// ---- オッフェンバック：「地獄のオルフェ（天国と地獄）」地獄のギャロップ。単位は8分音符
const CANCAN = (() => {
  const a = "a4' e5' e5' f#5' | (f#5)e5' d5' d5' f#5' | g5' b5' d6' b5' | b5_ a5' a5*2' | b5' c#5' c#5' b5' | a5' d5' d5' f#5' |";
  const e = "(g#5)f#5' e5' f#5' e5' |";
  const bHead = "f#6*2> d6*2' | b5*2> a5*2' | a5' e5' f#5' g5' | f#5_ e5' d5*2' | f#6*2> d6*2' | b5*2> a5*2' | g#5' a5' b5' c#6' |";
  const vamp = "d6> a5' c#6' a5' |";
  const dots = "d5*3/2 d5*1/2' d5*3/2 d5*1/2' |";
  const c = "g4*4> | a4' c5' b4' a4' | d5*2' d5*2' | d5' e5' b4' c5' | a4*2' a4*2' | a4' c5' b4' a4' |";
  const chorus = (end) => `${c} g4' g5' f#5' e5' | d5' c5' b4' a4' | ${c} g4' d5' a4' b4' | g4*2' ${end}*2' |`;
  const partA = `${a} ${e} ${e} ${a} ${e} e5_ d5' d5*2' |`;
  const partB = `${bHead} e6_ d6' d6*2' | ${bHead} ${rep(vamp, 4)}`;
  const A7 = ["a2'", "e3+g3'"], D = ["d3'", "f#3+a3'"], G = ["g2'", "b3+d4'"], G3 = ["g3'", "b3+d4'"], D7 = ["d2'", "f#3+c4'"], E7 = ["e2'", "g#3+b3'"], AA = ["a2'", "c#3+e3'"];
  const oom = (bars, i) => bars.map((x) => (i ? `. ${x[1]} . ${x[1]} |` : `${x[0]} . ${x[0]} . |`)).join(' ');
  const barsA = [A7, D, G3, D, A7, D, E7, AA, A7, D, G3, D, A7, D, A7, D];
  // コーラスは1小節に「ブン・チャッ」1回ずつ（楽譜どおり）
  const barsC = [G, D7, G, G, D7, D7, G, D7, G, D7, G, G, D7, D7, G, G];
  const big = (i) => rep(barsC.map((x) => (i ? `.*2 ${x[1]}*2 |` : `${x[0]}*2 .*2 |`)).join(' ').replace(/'(\*\d)/g, "$1'"), 2);
  const uni = "f#3*2> d3*2' | b2*2> a2*2' |";
  const bassB = `${uni} a2' . a2' . | d3' . d3*2' | ${uni} a2' . a2' . |`;
  const chB = `R2 ${oom([A7, D], 1)} R2 ${oom([A7], 1)}`;
  return {
    bpm: 154, bar: 2, pickup: 0, level: 0.68, unit: 0.5,
    parts: [
      { inst: 'piccolo', vol: 0.24, lead: 1, text: `${partA} R7 R1 R7 R4 R3 R1 R16 ${up(chorus('g4'), 1)}` },
      { inst: 'xylo', vol: 0.42, lead: 1, text: `${partA} ${partB} ${rep(dots, 4)} R16 ${chorus('g4')}` },
      { inst: 'violin', vol: 0.4, lead: 1, text: `R16 ${partB} ${rep(dots, 3)} d5*3/2 d5*1/2' d4*2' | ${chorus('d4')} ${chorus('g4')}` },
      { inst: 'brass', vol: 0.36, lead: 1, text: `R16 ${up(partB, -1)} ${rep(up(dots, -1), 3)} d4*3/2 d4*1/2' d4*2' | ${chorus('d4')} ${chorus('g4')}` },
      { inst: 'tuba', vol: 0.62, text: `${oom(barsA, 0)} ${bassB} d3' . d3*2' | ${bassB} ${rep("d3' . a2' . |", 4)} ${rep("d3*3/2 d3*1/2' d3*3/2 d3*1/2' |", 4)} ${big(0)}` },
      { inst: 'pizz', vol: 0.4, text: `${oom(barsA, 1)} ${chB} ${oom([D], 1)} ${chB} ${rep(". f#3+a3' . e3+g3' |", 4)} R4 ${big(1)}` },
      { inst: 'drums', vol: 0.5, text: `${rep("bd, hh' bd, hh' |", 16)} ${rep("bd sn' bd sn' |", 19)} ${rep("sn*3/2 sn*1/2 sn*3/2 sn*1/2 |", 4)} ${rep("bd . sn . |", 32)}` },
      { inst: 'drums', vol: 0.42, text: `R16 cy .*3 | R7 cy .*3 | R6 cy .*3 | R3 R4 ${rep("cy .*3 | R7", 4)}` },
    ],
  };
})();

// ---- ヘンデル：「メサイア」HWV56 ハレルヤ・コーラスの合唱の出だし4小節（4声は楽譜どおり）。単位は8分音符
const HALLELUJA = {
  bpm: 120, bar: 4, pickup: 0, level: 0.68, once: true, unit: 0.5,
  slow: (beat) => (beat >= 14 ? 0.62 : beat >= 12 ? 0.86 : 1), // 最後はもったいぶる
  parts: [
    { inst: 'kazoo', vol: 0.5, lead: 1, text: "d5*3> a4 b4' a4' .*2 | d5*3> a4 b4' a4' . d5*1/2' d5*1/2' | d5 d5' . d5*1/2' d5*1/2' d5 d5' . d5' | c#5 d5*2> c#5 d5*4! |" },
    { inst: 'brass', vol: 0.34, lead: 1, text: "a4*3> a4 g4' f#4' .*2 | a4*3> a4 g4' f#4' . a4*1/2' a4*1/2' | b4 a4' . a4*1/2' a4*1/2' b4 a4' . a4' | g4 f#4 e4 e4 f#4*4! |" },
    { inst: 'kazoo', vol: 0.34, lead: 1, text: "f#4*3> d4 d4' d4' .*2 | f#4*3> d4 d4' d4' . d4*1/2' d4*1/2' | g4 f#4' . d4*1/2' d4*1/2' g4 f#4' . d4' | e4 a3*2 a3 a3*4! |" },
    { inst: 'tuba', vol: 0.6, lead: 1, text: "d3*3> f#3 g3' d3' .*2 | d3*3> f#3 g3' d3' . f#3*1/2' f#3*1/2' | g3 d3' . f#3*1/2' f#3*1/2' g3 d3' . f#3' | e3 d3 a3 a3 d3*4! |" },
    { inst: 'xylo', vol: 0.34, oct: 1, text: "d5*3 a4 b4 a4 .*2 | d5*3 a4 b4 a4 . d5*1/2 d5*1/2 | d5 d5 . d5*1/2 d5*1/2 d5 d5 . d5 | c#5 d5*2 c#5 @0.5 d5*1/2 d5*1/2 @0.7 f#5*1/2 a5*1/2 @1 d6*2 |" },
    { inst: 'timp', vol: 0.6, text: "d3*3! . . d3' a2*1/2 a2*1/2 a2 | d3*3! . . d3' . a2*1/2 a2*1/2 | d3 d3 . a2*1/2 a2*1/2 d3 d3 . a2 | a2 d3 a2 a2 @0.5 d3*1/2 d3*1/2 @0.7 d3*1/2 d3*1/2 @1 d3*2! |" },
    { inst: 'drums', vol: 0.5, text: "cy*8 | cy*8 | R1 .*2 bd . cy*2 bd! . |" },
  ],
};

// ---- ロッシーニ：「ウィリアム・テル」序曲の最後「スイス軍の行進」。ヘ長調で書いて、もとのホ長調に下げる。単位は16分音符
const TITLE = (() => {
  const g = "c4*2' c4' c4' c4*2' c4' c4' |";
  const a = (next) => `${g} f4*2' g4*2' a4*2' c4' c4' | c4*2' c4' c4' f4*2' a4*2' | g4*2' e4*2' c4*2' c4' c4' |
    ${g} f4*2' g4*2' a4*2' f4' a4' | c5*4> c5 bb4 a4 g4 | f4*2' a4*2' f4*2' ${next} |`;
  const h = "a5*2' a5' a5' a5*2' a5' a5' | a5*2' d6*2' a5*2' d6*2' |";
  const b = (end) => `${h} a5*2' d6*2' a5*2' g5*2' | f5*2' e5*2' d5*2' a5' a5' | ${h} a5*2' d6*2' c6*2' b5*2' | ${end} |`;
  const c = "g4*2' g4' g4' g4*2' a4*2' | bb4*2' g4*4> bb4*2' | a4*2' f4*4> a4*2' |";
  const mid = `${b("c6*2' b5*2' c6*2' a5' a5'")} ${b("c6*2' c6' c6' c6*2' g4' g4'")}`;
  const low = `${c} g4*2' g4*2' g4*2' g5' g5' | ${up(c, 1)} g5*2' c5' c5' c5*2' c4' c4' |`;
  const all = `c4' c4' | ${a("c5' c5'")} ${up(a("c6' c6'"), 1).replace(/c7' c7'/, "a5' a5'")} ${mid} ${low} ${a("c4' c4'")}`;
  // ブン・チャッ（1小節に2回）
  const F = ['f2', 'a3+c4', 'c3'], C7 = ['c3', 'e3+bb3', 'g2'], Dm = ['d3', 'f3+a3', 'a2'], A7 = ['a2', 'e3+g3', 'a2'], G7 = ['g2', 'f3+b3', 'g2'], C = ['c3', 'e3+g3', 'g2'];
  const bars = (list, i) => list.map((x) => (i ? `.*2 ${x[1]}*2' .*2 ${x[1]}*2' |` : `${x[0]}*2' .*2 ${x[2]}*2' .*2 |`)).join(' ');
  const FF = [F, F, F, C7, F, F, C7, F], DD = [Dm, Dm, Dm, A7, Dm, Dm, G7, C];
  const climb = "R1 .*2 c3*2' d3*2' e3*2' | f3*2' g3*2' a3*2' bb3*2' | c4*2' c4*2' c4*2' .*2 |";
  const third = "R1 g4*2' c4*4> g4*2' | f4*2' a3*4> f4*2' | e4*2' e4*2' e4*2' .*2 |";
  const trot = "sn*2 sn, sn, sn*2 sn, sn, |";
  return {
    bpm: 150, bar: 2, pickup: 0.5, level: 0.74, unit: 0.25, transpose: -1,
    parts: [
      { inst: 'brass', vol: 0.42, lead: 1, text: `c4' c4' | ${a('.*2')} R8 R16 R8 ${a("c4' c4'")}`, oct: 1 },
      { inst: 'violin', vol: 0.4, lead: 1, text: `.*2 | R7 .*6 c5' c5' | ${up(a("a4' a4'"), 1)} ${mid} ${low} R8` },
      { inst: 'xylo', vol: 0.3, oct: 1, text: all },
      { inst: 'piccolo', vol: 0.2, oct: 1, text: `.*2 | R7 .*6 c5' c5' | ${up(a("a4' a4'"), 1)} ${mid} R8 ${up(a('.*2'), 1)}` },
      { inst: 'tuba', vol: 0.6, text: `.*2 | ${bars([...FF, ...FF, ...DD, ...DD], 0)} ${climb} ${climb} ${bars(FF, 0)}` },
      { inst: 'pizz', vol: 0.36, text: `.*2 | ${bars([...FF, ...FF, ...DD, ...DD], 1)} ${third} ${up(third, 1)} ${bars(FF, 1)}` },
      { inst: 'drums', vol: 0.3, text: `sn, sn, | ${rep(trot, 32)} ${rep("sn*2, .*6 |", 7)} sn*2 sn sn sn*2 sn sn | ${rep(trot, 8)}` },
      { inst: 'drums', vol: 0.55, text: `.*2 | R8 ${rep("bd*4 bd*4 |", 24)} R7 .*4 bd*4 | ${rep("bd*4 bd*4 |", 8)}` },
      { inst: 'drums', vol: 0.4, text: `.*2 | R6 cy*8 | R1 R6 cy*8 | R1 ${rep("cy*8 | R7", 2)} R8 cy*8 | R5 cy*8 | R1` },
    ],
  };
})();

// ---- ショパン：ピアノソナタ第2番 作品35 第3楽章 葬送行進曲（1〜22小節）。単位は16分音符
const RESULT = (() => {
  const x = "bb3*4 bb3*3' bb3' bb3*4 db4*3 c4 | (db4)c4*3 bb3 bb3*3' bb3' bb3*8 |";
  const intro = rep("bb3*4 bb3*3' bb3' bb3*8 |", 2);
  const y = "db4*4 db4*3' db4' db4*4 f4*3 eb4 | (f4)eb4*3 db4 db4*3' db4' db4*8 |";
  const drop = (o) => `bb${o}*2> ab${o}*2 gb${o}*3' f${o}' f${o}*4' db${o}*4' |`;
  const z = "bb4*4 bb4*3' bb4' bb4*4 db5*3 c5 | c5*3 bb4 bb4*2' bb4*2' bb4*4 c5*4 |";
  const sun = `db5*4> f5*3 gb5 ab5*3 bb5 c6*3 db6 | f6*8> eb6*6 . gb5 | f5*4 f5*3 g5 a5*3 bb5 c6*3 db6 | db6*8> c6*4 .*4 |`;
  const sigh = "f4*4 eb4*4 db4*4 .*4 | db4*4 c4*4 bb3*8 |";
  const last = "bb3*4 bb3*3' bb3' bb3*4 db4*3 c4 | c4*3 bb3 bb3*3' bb3' bb3*4 .*4 |";
  const low = "bb1*4' gb2*4' bb1*4' gb2*4' |";
  const pahs = ".*2 f3+bb3*2' .*2 gb3+bb3*2' .*2 f3+bb3*2' .*2 gb3+bb3*2' |";
  return {
    bpm: 84, bar: 4, pickup: 0, level: 0.55, unit: 0.25,
    parts: [
      { inst: 'kazoo', vol: 0.42, lead: 1, oct: 1, text: `R2 ${x} ${y} R4 R2 ${up(z, -1)} R4 ${sigh} ${last}` },
      { inst: 'bassoon', vol: 0.5, lead: 1, text: `${intro} ${x} ${y} R2 ${x} R2 R2 R4 ${sigh} ${last}` },
      { inst: 'xylo', vol: 0.5, lead: 1, text: `R2 R4 ${drop(5)} ${drop(5)} R2 ${drop(5)} ${drop(5)} ${z} ${sun} R2 R2` },
      { inst: 'piccolo', vol: 0.24, text: `R10 ${drop(5)} ${drop(5)} R2 ${sun} R4` },
      { inst: 'clarinet', vol: 0.36, text: `R6 ${drop(4)} ${drop(4)} R2 ${drop(4)} ${drop(4)} ${z} ${up(sun, -1)} ab4*4, ab4*4, ab4*4, .*4 | f4*4, f4*4, .*8 | R2` },
      { inst: 'tuba', vol: 0.62, text: `${rep(low, 13)} bb1*4' gb2*4' bb1*4' ab2*4' |
        db2*4 db3*3' eb3' f3*3' gb3' ab3*3' f3' | ab2*4 c4*3' bb3' bb3*3' ab3' ab3*3' eb3' | bb2*4' bb2*4' db3*4' f3*4' | f2*4 g3*4 a3*4 f3*4' | ab2*8 db3*4' db3*4' | f2*8 gb2*4 f2*2 db2*2 |
        bb1*4' gb2*4' bb1*4' gb2*4' | bb1*4' gb2*4' bb1*4' .*4 |` },
      { inst: 'pizz', vol: 0.42, text: `${rep(pahs, 14)} .*4 ab3+db4*3' .*1 ab3+db4*3' .*1 ab3+eb4*3' .*1 | .*4 eb4+gb4*3' .*1 db4+gb4*3' .*1 c4+gb4*3' .*1 | .*4 f3+bb3+db4*4' .*4 f3+bb3+db4*4' | .*4 bb3+db4*4' a3+c4*4' .*4 | gb3+c4*4' gb3+c4*4' f3+db4*4' .*4 | eb3+a3*4' eb3+a3*4' db3+bb3*4' .*4 | ${pahs} .*2 f3+bb3*2' .*2 gb3+bb3*2' .*2 f3+bb3*2' .*4 |` },
      { inst: 'drums', vol: 0.4, unit: 0.5, text: `${rep("bd . wb, . bd . wb, wb, |", 14)} ${rep("bd . sn, . bd . sn, sn, |", 4)} R2 bd . wb, . bd . wb, wb, | bd . wb, . bd wb> . . |` },
      { inst: 'drums', vol: 0.3, unit: 1, text: `R10 cy, . . . | cy, . . . | R2 cy . . . | cy . . . | R6` },
    ],
  };
})();

export const SONGS = {
  title: TITLE, polite: POLITE, rage: RAGE, cancan: CANCAN, doom: DOOM, halleluja: HALLELUJA, result: RESULT, fate: FATE,
};
export const ALIASES = { home: 'polite', tense: 'rage', gag: 'cancan' }; // 前の曲名でも動くように

// ================================================================ 楽譜を読む

const DRUMS = new Set(['bd', 'sn', 'cy', 'hh', 'tr', 'wb']);

export function readPart(part, song) {
  const unit = part.unit || song.unit, shift = 12 * (part.oct || 0) + (song.transpose || 0);
  const events = [], bars = [];
  let beat = 0, barStart = 0, loud = 1;
  for (const tok of part.text.split(/\s+/)) {
    if (!tok) continue;
    if (tok === '|') { if (beat > barStart) bars.push(beat - barStart); barStart = beat; continue; }
    if (tok[0] === '@') { loud = Number(tok.slice(1)); continue; }
    if (tok[0] === 'R') {
      for (let i = Number(tok.slice(1)); i > 0; i--) { beat += song.bar; bars.push(song.bar); }
      barStart = beat;
      continue;
    }
    const m = /^(?:\(([^)]+)\))?([a-z0-9#+.]+?)([!'_>,~]*)(?:\*([\d/.]+))?([!'_>,~]*)$/.exec(tok);
    if (!m) throw new Error(`楽譜が読めない: ${tok}`);
    const len = unit * (m[4] ? num(m[4]) : 1), marks = m[3] + m[5];
    if (m[2] !== '.') {
      const names = m[2].split('+');
      const notes = DRUMS.has(m[2]) ? names : names.map((n) => {
        const p = midi(n);
        if (p === null) throw new Error(`音の名前がちがう: ${tok}`);
        return p + shift;
      });
      events.push({
        beat, len, notes, part,
        grace: m[1] ? midi(m[1]) + shift : null,
        gate: marks.includes("'") ? 0.5 : marks.includes('_') ? 1 : 0.88,
        vel: loud * (marks.includes('!') ? 1.4 : marks.includes('>') ? 1.2 : marks.includes(',') ? 0.6 : 1),
        trill: marks.includes('~'),
      });
    }
    beat += len;
  }
  if (beat > barStart + 1e-6) bars.push(beat - barStart);
  return { events, beats: beat, bars };
}

const compiled = new Map();
export function compile(name) {
  if (compiled.has(name)) return compiled.get(name);
  const song = SONGS[name], events = [];
  let beats = 0;
  for (const part of song.parts) {
    const r = readPart(part, song);
    events.push(...r.events);
    beats = Math.max(beats, r.beats);
  }
  events.sort((a, b) => a.beat - b.beat || (b.part.lead || 0) - (a.part.lead || 0));
  // 1拍目を強く、拍の裏を弱く
  for (const e of events) {
    const inBar = song.bar ? (e.beat - song.pickup + song.bar) % song.bar : 0;
    e.vel *= inBar < 0.01 ? 1.08 : Math.abs(inBar - Math.round(inBar)) < 0.01 ? 1 : 0.88;
  }
  const made = { song, events, beats, loopFrom: song.pickup || 0 };
  compiled.set(name, made);
  return made;
}

// ================================================================ 楽器

// 伸びる音：倍音の強さを「楽器の響きやすい高さ」で決める。peaks = [中心Hz, 幅Hz, 強さ]
const WINDS = {
  bassoon: { peaks: [[480, 260, 1], [1150, 400, 0.4]], base: 0.12, a: 0.018, r: 0.05, sus: 0.7 },
  tuba: { peaks: [[260, 240, 1], [620, 380, 0.45]], base: 0.05, a: 0.022, r: 0.06, sus: 0.6 },
  clarinet: { peaks: [[900, 900, 0.8], [1900, 700, 0.35]], base: 0.3, odd: 0.15, a: 0.018, r: 0.05, sus: 0.8 },
  piccolo: { peaks: [], base: 1, tilt: 2.6, a: 0.014, r: 0.04, sus: 0.8 },
  violin: { peaks: [[500, 300, 0.7], [1100, 500, 0.6], [2600, 900, 0.45]], base: 0.35, tilt: 0.7, a: 0.022, r: 0.06, sus: 0.8 },
  brass: { peaks: [[1100, 700, 1], [2300, 900, 0.35]], base: 0.25, a: 0.018, r: 0.05, sus: 0.65 },
  kazoo: { peaks: [[750, 300, 0.8], [1900, 700, 1], [3300, 900, 0.5]], base: 0.12, tilt: 0.15, a: 0.012, r: 0.03, sus: 0.85, scoop: 0.93, vib: 0.013 },
};

export function windPartials(name, f) {
  const w = WINDS[name], amps = [0];
  let power = 0;
  for (let n = 1; n <= 32 && n * f < 9500; n++) {
    let a = w.base;
    for (const [c, width, k] of w.peaks) a += k * Math.exp(-(((n * f - c) / width) ** 2));
    a /= n ** (w.tilt === undefined ? 0.5 : w.tilt);
    if (w.odd && n % 2 === 0) a *= w.odd;
    amps.push(a);
    power += (a * a) / 2;
  }
  const k = 0.3 / Math.sqrt(power);
  return amps.map((a) => a * k);
}

export function createMusic(kit) {
  const waves = new Map(), buffers = new Map();
  const RATE = 24000; // 打楽器とピチカートの計算用（軽くするため低め）

  function wave(name, m) {
    const key = `${name}${m}`;
    if (!waves.has(key)) {
      const im = Float32Array.from(windPartials(name, kit.hz(m)));
      waves.set(key, kit.ctx().createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true }));
    }
    return waves.get(key);
  }

  function wind(v, name, m, t, dur, vol) {
    const ctx = kit.ctx(), w = WINDS[name], f = kit.hz(m), osc = ctx.createOscillator(), amp = ctx.createGain();
    const a = Math.min(w.a, dur * 0.4), end = t + Math.max(dur, 0.045);
    osc.setPeriodicWave(wave(name, m));
    if (w.scoop) {
      osc.frequency.setValueAtTime(f * w.scoop, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.045);
    } else osc.frequency.value = f;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(vol, t + a);
    amp.gain.linearRampToValueAtTime(vol * w.sus, end);
    amp.gain.linearRampToValueAtTime(0, end + w.r);
    osc.connect(amp).connect(v.out);
    kit.run(v, osc, [amp], t, end + w.r + 0.01);
    if (w.vib && dur > 0.3) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 6.2;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(f * w.vib, t + 0.25);
      lfo.connect(depth).connect(osc.frequency);
      kit.run(v, lfo, [depth], t, end + w.r + 0.01);
    }
    return end + w.r;
  }

  // 減っていくサイン波を足し合わせる。modes = [倍率, 強さ, 消える速さ]
  function ring(seconds, f, modes, after) {
    const n = Math.floor(seconds * RATE), y = new Float32Array(n);
    for (const [ratio, level, decay] of modes) {
      const w = (2 * Math.PI * f * ratio) / RATE;
      if (w > 2.8) continue;
      const k = Math.exp(-decay / RATE), c = 2 * k * Math.cos(w), kk = k * k;
      let y1 = level * k * Math.sin(w), y2 = 0; // 漸化式（sin を毎回計算しない）
      for (let i = 1; i < n; i++) { y[i] += y1; const y0 = c * y1 - kk * y2; y2 = y1; y1 = y0; }
    }
    if (after) after(y);
    let peak = 0;
    for (const s of y) peak = Math.max(peak, Math.abs(s));
    for (let i = 0; i < n; i++) y[i] *= (Math.min(1, (n - i) / (RATE * 0.03))) / peak;
    return y;
  }

  // たたく・はじく音の設計図
  const HIT = {
    pizz(f) {
      const modes = [];
      for (let n = 1; n <= 14 && n * f < 7000; n++) modes.push([n * (1 + 0.0002 * n * n), Math.abs(Math.sin(n * Math.PI * 0.21)) / n ** 0.9, 5 + n * 3 + f / 90]);
      return ring(0.6, f, modes, (y) => { for (let i = 0; i < 150; i++) y[i] += 0.25 * (Math.random() - 0.5) * (1 - i / 150); });
    },
    xylo: (f) => ring(0.35, f, [[1, 1, 13], [3, 0.4, 30], [6.1, 0.18, 70], [9.7, 0.08, 110]], (y) => { for (let i = 0; i < 70; i++) y[i] += 0.4 * (Math.random() - 0.5) * (1 - i / 70); }),
    timp: (f) => ring(0.9, f, [[1, 1, 5], [1.5, 0.6, 7], [1.98, 0.45, 9], [2.44, 0.3, 12], [4.1, 0.15, 30]], (y) => { for (let i = 0; i < 500; i++) y[i] += 0.5 * (Math.random() - 0.5) * (1 - i / 500); }),
    bd: () => ring(0.7, 62, [[1, 1, 7], [1.7, 0.7, 12], [2.9, 0.5, 22], [5.2, 0.35, 40]], (y) => { let s = 0; for (let i = 0; i < 2400; i++) { s += 0.25 * (Math.random() - 0.5 - s); y[i] += 3 * s * (1 - i / 2400); } }),
    sn: () => ring(0.18, 210, [[1, 0.6, 40], [1.6, 0.4, 50]], (y) => y.forEach((s, i) => { y[i] = s + (Math.random() - 0.5) * 1.5 * Math.exp(-i / 700); })),
    cy: () => { let p = 0; return ring(1.3, 420, [[1, 0.05, 6]], (y) => y.forEach((s, i) => { const r = Math.random() - 0.5; y[i] = s + (r - p) * Math.exp(-i / 6500); p = r; })); },
    hh: () => { let p = 0; return ring(0.09, 900, [[1, 0.01, 60]], (y) => y.forEach((s, i) => { const r = Math.random() - 0.5; y[i] = s + (r - p) * Math.exp(-i / 420); p = r; })); },
    tr: () => ring(1.1, 2490, [[1, 0.6, 4], [1.61, 0.5, 5], [2.83, 0.4, 7]]),
    wb: () => ring(0.12, 690, [[1, 1, 45], [2.4, 0.4, 80]], (y) => { for (let i = 0; i < 60; i++) y[i] += 0.5 * (Math.random() - 0.5); }),
  };
  const PITCHED = { pizz: 1, xylo: 1, timp: 1 };

  function hit(v, name, m, t, dur, vol) {
    const ctx = kit.ctx(), base = PITCHED[name] ? 60 + 3 * Math.round((m - 60) / 3) : 0, key = name + base;
    if (!buffers.has(key)) {
      const y = HIT[name](kit.hz(base)), b = ctx.createBuffer(1, y.length, RATE);
      b.getChannelData(0).set(y);
      buffers.set(key, b);
    }
    const buf = buffers.get(key), src = ctx.createBufferSource(), amp = ctx.createGain();
    const rate = PITCHED[name] ? 2 ** ((m - base) / 12) : 1;
    src.buffer = buf;
    src.playbackRate.value = rate;
    amp.gain.value = vol;
    src.connect(amp).connect(v.out);
    kit.run(v, src, [amp], t);
    return t + Math.min(buf.duration / rate, 0.25);
  }

  function note(v, inst, n, t, dur, vol) {
    if (kit.full()) return t;
    if (inst === 'drums') return hit(v, n, 0, t, dur, vol);
    return WINDS[inst] ? wind(v, inst, n, t, dur, vol) : hit(v, inst, n, t, dur, vol);
  }

  function playEvent(v, song, e, t, spb, level, floor, scale = 1) {
    const p = e.part;
    let gain = p.vol * e.vel * scale;
    if (p.min) {
      if (level < p.min) return;
      gain *= Math.min(1, (level - p.min) / 0.1 + 0.3); // なめらかに入ってくる
    }
    if (song.tempoByLevel) gain *= 0.72 + 0.28 * level;
    v.ends = v.ends.filter((x) => x > t);
    if (v.ends.length + e.notes.length > MAX_NOTES + (p.lead ? 6 : 0)) return;
    // 機械っぽさを消す、わずかなゆらぎ（同じパートの和音はそろえる）
    gain *= 0.94 + Math.random() * 0.12;
    if (!song.once) t = Math.max(floor, t + (Math.random() - 0.5) * 0.006);
    let dur = e.len * spb * e.gate;
    if (e.grace !== null) {
      const g = Math.min(0.06, dur * 0.3);
      v.ends.push(note(v, p.inst, e.grace, t, g, gain * 0.7));
      t += g; dur -= g;
    }
    if (e.trill && dur > 0.3) {
      const top = e.notes[0] + 2, n = 2 * Math.floor(dur / 0.15) + 1, d = dur / n;
      for (let i = 0; i < n; i++) v.ends.push(note(v, p.inst, i % 2 ? top : e.notes[0], t + i * d, d * 0.95, gain * 0.85));
      return;
    }
    for (const n of e.notes) v.ends.push(note(v, p.inst, n, t, dur, gain));
  }

  const clamp01 = (x) => Math.min(1, Math.max(0, x));

  return {
    // v は audio.js の openVoice で作ったもの
    start(v, name, now, level) {
      const c = compile(name);
      Object.assign(v, { name, c, beat: 0, i: 0, next: now, ends: [], level: clamp01(level ?? c.song.startLevel ?? 1) });
    },
    setLevel(v, level) { v.level = clamp01(level); },

    // until まで予約する。1回きりの曲を最後まで予約したら true
    advance(v, now, until, tempo) {
      const { song, events, beats, loopFrom } = v.c;
      if (v.next < now) v.next = now + 0.03; // 処理落ちしたら、まとめて鳴らさず続きから
      while (v.next < until) {
        if (v.beat >= beats - 1e-6) {
          if (song.once) return true;
          v.beat = loopFrom;
          v.i = events.findIndex((e) => e.beat >= loopFrom - 1e-6);
        }
        // 1回きりの曲は長さを変えない
        const speed = song.once || song.fixed ? 1 : tempo * (1 + (song.tempoByLevel || 0) * v.level);
        const spb = 60 / (song.bpm * speed * (song.slow ? song.slow(v.beat) : 1)), stop = v.beat + STEP;
        for (; v.i < events.length && events[v.i].beat < stop - 1e-6; v.i++) {
          const e = events[v.i];
          playEvent(v, song, e, v.next + (e.beat - v.beat) * spb, spb, v.level, now);
        }
        v.next += STEP * spb;
        v.beat = stop;
      }
      return false;
    },

    // 1回きりの曲を、効果音として今すぐ全部鳴らす
    playOnce(v, name) {
      const { song, events } = compile(name), spb = 60 / song.bpm;
      v.ends = [];
      for (const e of events) playEvent(v, song, e, v.t + e.beat * spb, spb, 1, v.t, song.sfxLevel);
    },
  };
}
