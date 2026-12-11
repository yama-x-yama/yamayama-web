# 器 土と灰：元のページ（index.orig.html）に「動きあり」の層を足して index.html を作る
import re, sys, json, pathlib
HERE = pathlib.Path(__file__).resolve().parent
STAGE = HERE.parent.parent
sys.path.insert(0, str(STAGE / "ref" / "motion"))
from lib import SP_JS, sub1

s = (HERE / "index.orig.html").read_text(encoding="utf-8")

# ── 1. 冒頭の説明 ──
s = sub1(s, """   スクロールしても何も動かない。触れたときに色が変わるだけ。 */""",
"""   「動きなし」ではスクロールしても何も動かない。触れたときに色が変わるだけ。
   「動きあり」の層は <style> の最後（prefers-reduced-motion:no-preference の中）にまとめてある。 */""")

# ── 2. 動きのCSS ──
CSS = r"""
/* ───────── ここから「動きあり」の層（design/utsuwa-DESIGN-motion.md） ─────────
   「動きなし」では下の3つ（工程の線・流れる列・進み具合）は出さず、上の指定だけで元の紙面のまま。 */
.proc,.flow,.prog{display:none}
@media (prefers-reduced-motion:no-preference){
  /* 下から静かに現れる（見本 starnet と同じ入り方：下から、1秒あまり） */
  .rv{opacity:0;translate:0 26px;transition:opacity 1.1s ease,translate 1.4s cubic-bezier(.2,.7,.2,1)}
  .rv.in{opacity:1;translate:none}
  .rv.d1{transition-delay:.16s}

  /* [1] 最初の写真：小さな窓からゆっくり開く。スクロールすると少しずつ寄る */
  .photo .ph{overflow:clip}
  .photo img{animation:open 2.6s cubic-bezier(.3,.1,.15,1) both;scale:calc(1 + min(var(--sy,0),900) * .00016);transform-origin:50% 62%}
  @keyframes open{from{clip-path:inset(15% 19% 15% 19%);transform:scale(1.14)}to{clip-path:inset(0);transform:none}}
  .photo figcaption{animation:rise 1.2s 1.6s both}
  @keyframes rise{from{opacity:0;translate:0 10px}to{opacity:1;translate:none}}

  /* [2] 見出し：下の線が左から引かれ、文字が上がる */
  .hd.fade{position:relative;border-bottom-color:transparent}
  .hd.fade::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--ink);transform-origin:0 50%;scale:0 1;transition:scale 1.6s cubic-bezier(.3,.1,.15,1)}
  .hd.fade.in::after{scale:1 1}
  .hd.fade > *{opacity:0;translate:0 16px;transition:opacity 1s .15s ease,translate 1.2s .15s cubic-bezier(.2,.7,.2,1)}
  .hd.fade.in > *{opacity:1;translate:none}
  .hd.fade.in > i{transition-delay:.4s}

  /* [3] 土 → ろくろ → 釉薬 → 登り窯：通りすぎる間に線が進み、印が順に塗られる */
  .proc{display:block;--p:0;--o:clamp(0,(var(--p) - .16) * 2.7,1);padding:0 0 92px}
  .proc ol{position:relative;margin:0;padding:26px 0 0;list-style:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
  .proc ol::before,.proc ol::after{content:"";position:absolute;left:0;right:0;top:5px;height:1px;background:var(--line)}
  .proc ol::after{background:var(--ink);transform-origin:0 50%;scale:var(--o) 1}
  .proc li{position:relative;padding-right:10px;font-size:14px;line-height:1.7;--s:clamp(0,(var(--o) - var(--a)) * 10,1)}
  .proc li:nth-child(1){--a:0}.proc li:nth-child(2){--a:.25}.proc li:nth-child(3){--a:.5}.proc li:nth-child(4){--a:.75}
  .proc li::before{content:"";position:absolute;z-index:1;left:0;top:-26px;width:11px;height:11px;border-radius:50%;border:1px solid var(--ink);background:var(--bg);box-shadow:inset 0 0 0 calc(var(--s) * 6px) var(--ink);scale:calc(.6 + var(--s) * .4)}
  .proc li i{display:block;font:italic 400 15px/1.5 var(--it);letter-spacing:.14em;color:var(--ink-2)}
  .proc li > *{opacity:var(--s);translate:0 calc((1 - var(--s)) * 12px)}
  .proc li span{display:block}

  /* [4] 並んでいるもの：画面に留まったまま、うつわの写真が下から開いて入れ替わる（背の低い画面では留めない） */
  @media (min-height:580px){
    .pin{--p:0;height:calc(100svh + 312svh)}
    .stage{position:sticky;top:0;height:100svh;padding:calc(64px + 2.5svh) 0 62px;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;row-gap:18px}
    .items{margin:0;gap:0;grid-template-columns:minmax(0,1fr);align-self:center}
    .item{grid-area:1/1;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;
      --t:calc(var(--p) * 4 - var(--i));
      --w:clamp(0,(var(--t) + .25) * 4,1);
      --in:clamp(0,(var(--t) + .125) * 8,1);
      --out:clamp(0,(.875 - var(--t)) * 8,1);
      --z:clamp(0,(var(--t) + .25) * .8,1)}
    .item:nth-child(1){--i:0;--w:1;--in:1}
    .item:nth-child(2){--i:1}
    .item:nth-child(3){--i:2}
    .item:nth-child(4){--i:3;--out:1}
    .item .ph{overflow:clip;background:var(--gray);aspect-ratio:3/2;max-height:calc(97.5svh - 440px);clip-path:inset(calc((1 - var(--w)) * 100%) 0 0 0)}
    .item .ph img{width:100%;height:100%;aspect-ratio:auto;scale:calc(1.16 - var(--z) * .16);transform-origin:50% 60%}
    .item > :not(.ph){opacity:min(var(--in),var(--out));translate:0 calc((1 - var(--in)) * 30px - (1 - var(--out)) * 18px)}
    .item .no{margin-top:14px}
    .item > p{margin-top:8px;line-height:1.85}
    .item .spec{margin-top:8px}
    /* 進み具合：番号が1つずつ繰り上がり、線が伸びる */
    .prog{display:flex;align-items:center;gap:14px;font:italic 400 15px/1 var(--it);letter-spacing:.14em;color:var(--ink-2);
      --st:calc(clamp(0,(var(--p) * 4 - .875) * 8,1) + clamp(0,(var(--p) * 4 - 1.875) * 8,1) + clamp(0,(var(--p) * 4 - 2.875) * 8,1))}
    .reel{display:block;height:1.2em;overflow:clip;font-size:28px;line-height:1.2;color:var(--ink)}
    .reel b{display:block;height:1.2em;font-weight:400;translate:0 calc(var(--st) * -1.2em)}
    .bar{position:relative;flex:1;height:1px;background:var(--line)}
    .bar::after{content:"";position:absolute;inset:0;background:var(--ink);transform-origin:0 50%;scale:var(--p) 1}
    @media (min-width:900px){
      .item{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);column-gap:clamp(40px,6vw,84px);grid-template-rows:1fr auto auto auto auto 1fr;align-content:stretch}
      .item .ph{grid-column:1;grid-row:1/-1;align-self:center;aspect-ratio:4/3;max-height:calc(97.5svh - 210px)}
      .item .no{grid-column:2;grid-row:2;margin-top:0;font-size:18px}
      .item .row{grid-column:2;grid-row:3;margin-top:14px;padding-bottom:14px}
      .item > p{grid-column:2;grid-row:4;margin-top:16px;line-height:2.1}
      .item .spec{grid-column:2;grid-row:5;margin-top:14px}
      .item h3{font-size:26px}
      .item .p{font-size:22px}
    }
  }

  /* [5] うつわの列が、横へゆっくり流れつづける（スクロールすると、そのぶん少し先へ進む） */
  .flow{display:block;--p:0;overflow:clip;padding:6px 0 104px}
  .flow-t{display:flex;align-items:flex-start;width:max-content;animation:flow 80s linear infinite;transform:translateX(calc(var(--p) * -140px))}
  @keyframes flow{to{translate:-50% 0}}
  .flow figure{flex:none;margin:0 clamp(22px,3.4vw,48px) 0 0;width:clamp(150px,19vw,250px)}
  .flow figure:nth-child(even){margin-top:clamp(20px,3.2vw,44px)}
  .flow img{width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--gray)}
  .flow figcaption{display:flex;align-items:baseline;gap:10px;margin-top:8px;font-size:12.5px;line-height:1.6;color:var(--ink-2);white-space:nowrap}
  .flow figcaption i{font:italic 400 13px/1 var(--it);letter-spacing:.1em}

  /* [6] 持ち帰り：大事な一文の下線が、左から引かれる */
  .ship b{background-repeat:no-repeat;background-size:0% 100%;transition:background-size 1.5s .7s cubic-bezier(.3,.1,.2,1)}
  .ship .rv.in b{background-size:100% 100%}

  /* [7] 登り窯の写真：細い横長の窓から、通りすぎる間にゆっくり開く */
  .care .ph{--p:0;--o:clamp(0,(var(--p) - .06) * 3.4,1);overflow:clip;clip-path:inset(calc((1 - var(--o)) * 34%) calc((1 - var(--o)) * 7%))}
  .care .ph img{scale:calc(1.22 - var(--o) * .22)}

  /* [8] 場所と時間：表は1行ずつ、支払いの札は1つずつ、地図は上から開く */
  .rows.fade > *{opacity:0;translate:0 14px;transition:opacity .9s ease,translate 1.1s cubic-bezier(.2,.7,.2,1)}
  .rows.fade.in > *{opacity:1;translate:none}
  .rows.fade > :nth-child(n+3){transition-delay:.12s}
  .rows.fade > :nth-child(n+5){transition-delay:.24s}
  .rows.fade > :nth-child(n+7){transition-delay:.36s}
  .rows.fade > :nth-child(n+9){transition-delay:.48s}
  .pay.fade li{opacity:0;scale:.86;transition:opacity .7s ease,scale .9s cubic-bezier(.2,.7,.2,1)}
  .pay.fade.in li{opacity:1;scale:1}
  .pay.fade li:nth-child(2){transition-delay:.1s}
  .pay.fade li:nth-child(3){transition-delay:.2s}
  .pay.fade li:nth-child(4){transition-delay:.3s}
  .map.fade iframe{clip-path:inset(0 0 100% 0);transition:clip-path 1.8s cubic-bezier(.3,.1,.15,1)}
  .map.fade.in iframe{clip-path:inset(0)}
}
"""
s = sub1(s, ".demo b{display:inline-block;margin-right:10px;font:italic 400 13px/1 var(--it);letter-spacing:.12em;color:var(--ink)}\n</style>",
            ".demo b{display:inline-block;margin-right:10px;font:italic 400 13px/1 var(--it);letter-spacing:.12em;color:var(--ink)}\n" + CSS + "</style>")

# ── 3. HTML ──
# 最初の写真：寄りを切り取る枠
s = sub1(s, '<figure class="photo"><img src="img/05-shop.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"><figcaption',
            '<figure class="photo"><div class="ph"><img src="img/05-shop.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></div><figcaption')
# はじめに
s = sub1(s, """  <section class="w intro">
    <div>
      <p class="kiln" data-k="kiln">""", """  <section class="w intro">
    <div class="rv">
      <p class="kiln" data-k="kiln">""")
s = sub1(s, """    <div>
      <p class="t" data-k="intro">""", """    <div class="rv d1">
      <p class="t" data-k="intro">""")
# 工程の線（動きありのときだけ出る）
PROC = """
  <div class="w proc" data-sp>
    <ol>
      <li><i>01</i><span data-k="pr1">土</span></li>
      <li><i>02</i><span data-k="pr2">ろくろ</span></li>
      <li><i>03</i><span data-k="pr3">釉薬</span></li>
      <li><i>04</i><span data-k="pr4">登り窯</span></li>
    </ol>
  </div>
"""
s = sub1(s, """  </section>

  <section class="w sec" id="items">""", """  </section>
""" + PROC + """
  <section class="w sec" id="items">""")
# 見出し4つ
n = s.count('<div class="hd">')
assert n == 4, n
s = s.replace('<div class="hd">', '<div class="hd fade">')
# 並んでいるもの：留める枠
s = sub1(s, '<p class="lede" data-k="items_n">', '<p class="lede rv" data-k="items_n">')
s = sub1(s, '    <ul class="items">\n', '    <div class="pin" data-sp="pin"><div class="stage">\n    <ul class="items">\n')
for i in range(1, 5):
    a = re.search(r'<li class="item"><img src="img/0%d-[a-z]+\.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async">' % i, s)
    assert a, i
    img = a.group(0)[len('<li class="item">'):]
    s = sub1(s, a.group(0), '<li class="item"><div class="ph">' + img + '</div>')
s = sub1(s, """    </ul>
  </section>

  <section class="w sec" id="ship">""", """    </ul>
    <div class="prog" aria-hidden="true"><span class="reel"><b>01</b><b>02</b><b>03</b><b>04</b></span><i>/ 04</i><span class="bar"></span></div>
    </div></div>
  </section>

  <section class="w sec" id="ship">""")
# 持ち帰り
s = sub1(s, '<p class="lede" data-k="ship_lede">', '<p class="lede rv" data-k="ship_lede">')
s = sub1(s, '<div><h3 data-k="ship_t1">', '<div class="rv"><h3 data-k="ship_t1">')
s = sub1(s, '<div><h3 data-k="ship_t2">', '<div class="rv d1"><h3 data-k="ship_t2">')
# 流れる列（動きありのときだけ出る）。同じ8枚を2回並べ、半分ずれたら最初に戻る
names = [("01", "meshi", "i1", "飯碗"), ("02", "yunomi", "i2", "湯呑"), ("03", "sara", "i3", "七寸皿"), ("04", "kyusu", "i4", "急須")]
fig = "".join('<figure><img src="img/%s-%s.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async"><figcaption><i>No. %s</i><span data-k="%s">%s</span></figcaption></figure>' % (no, f, no, k, ja) for no, f, k, ja in names)
FLOW = '\n  <div class="flow" data-sp aria-hidden="true"><div class="flow-t">' + fig * 4 + '</div></div>\n'
s = sub1(s, """  </section>

  <section class="w sec" id="care">""", """  </section>
""" + FLOW + """
  <section class="w sec" id="care">""")
# 使い方
s = sub1(s, '<figure><img src="img/06-kiln.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async"><figcaption data-k="cap_kiln">',
            '<figure><div class="ph" data-sp><img src="img/06-kiln.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async"></div><figcaption class="rv" data-k="cap_kiln">')
s = sub1(s, '<p data-k="care_b">', '<p class="rv d1" data-k="care_b">')
# 場所と時間
s = sub1(s, '<dl class="rows">', '<dl class="rows fade">')
s = sub1(s, '<ul class="pay">', '<ul class="pay fade">')
s = sub1(s, '<a class="btn" href=', '<a class="btn rv" href=')
s = sub1(s, '<div class="map"><iframe', '<div class="map fade"><iframe')
# フッター
s = sub1(s, '<div class="w foot-in">', '<div class="w foot-in rv">')

# ── 4. 辞書（工程の4語） ──
m = re.search(r"^const T=(\{.*\});$", s, re.M)
raw = m.group(1)
T = json.loads(raw)
assert json.dumps(T, ensure_ascii=False, separators=(",", ":")) == raw, "dict roundtrip differs"
ADD = {
    "ja": ["土", "ろくろ", "釉薬", "登り窯"],
    "en": ["Clay", "Wheel", "Glaze", "Climbing kiln"],
    "zh-Hant": ["陶土", "拉坯", "上釉", "登窯"],
    "zh-Hans": ["陶土", "拉坯", "上釉", "登窑"],
    "ko": ["흙", "물레", "유약", "오름가마"],
}
for L, ws in ADD.items():
    for i, w in enumerate(ws, 1):
        T[L]["pr%d" % i] = w
s = s.replace(raw, json.dumps(T, ensure_ascii=False, separators=(",", ":")))

# ── 5. 動きのJS（共通のスクロール連動） ──
PRE_JS = """
/* 動きあり：留める場面の写真は先に読み込んでおく（入れ替わるときに灰色の面を見せないため） */
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){ document.querySelectorAll(".pin img").forEach(i=>{ i.loading="eager"; i.decoding="sync"; }); }
"""
s = sub1(s, "apply(firstLang());\n</script>", "apply(firstLang());\n" + PRE_JS + SP_JS + "</script>")

(STAGE / "inbound" / "demo" / "mashiko-utsuwa" / "index.html").write_text(s, encoding="utf-8", newline="\n")
print("ok", len(s))
