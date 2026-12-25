// 難しさの3段。変えたら node tools/bot.mjs --level=easy|normal|hard で確かめる
// hear=音の気づきやすさ、lit/dark=明るい所と暗い所で見える距離(m)、low=しゃがんだときの距離の割合、see=見つかる速さ、first=その家で最初に見られたときの速さの割合、
// touch=住人に触れているあいだの見つかる速さ(1秒あたり)、police=通報から警察が来るまでの秒数、bonus=お題と痕跡ゼロの上乗せの倍率
export const LEVELS = {
  easy: { id: 'easy', name: 'やさしい', hear: 0.6, lit: 5.5, dark: 2.4, low: 0.7, see: 0.38, first: 0.5, touch: 0.6, police: 80, bonus: 1, note: '見つかりにくく、警察は80秒後。みんなの番付にはのらない' },
  normal: { id: 'normal', name: 'ふつう', hear: 0.8, lit: 6.5, dark: 3.0, low: 0.75, see: 0.55, first: 0.55, touch: 0.9, police: 60, bonus: 1, note: '警察は通報から60秒で来る。今日の家も、この難しさ' },
  hard: { id: 'hard', name: 'むずかしい', hear: 1, lit: 7.5, dark: 3.6, low: 0.8, see: 1, first: 1, touch: 2.4, police: 40, bonus: 2, note: 'すぐ見つかり、警察は40秒で来る。お題の上乗せは2倍' },
};
const KEY = 'ojama-muzukashisa-1';
export const isLevel = (id) => Object.hasOwn(LEVELS, id);
let now = 'normal'; try { const v = localStorage.getItem(KEY); if (isLevel(v)) now = v; } catch { /* 保存できない端末では、その場かぎり */ }
export const level = () => now;
export function setLevel(id) { if (!isLevel(id)) return; now = id; try { localStorage.setItem(KEY, id); } catch { /* 同上 */ } }
