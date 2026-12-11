# index.orig.html（公開中の写し）から、動きの層を足した index.html を作る。何度流しても同じ結果になる。
import sys, pathlib, re
HERE=pathlib.Path(__file__).parent
STAGE=HERE.parent.parent
sys.path.insert(0,str(STAGE/"ref"/"motion"))
from lib import SP_JS
src=(HERE/"index.orig.html").read_bytes().decode("utf-8").replace("\r\n","\n")
css=(HERE/"motion.css").read_text(encoding="utf-8").replace("\r\n","\n")
js=(HERE/"motion.js").read_text(encoding="utf-8").replace("\r\n","\n")
def sub(s,old,new,n=1):
    if s.count(old)!=n: sys.exit(f"MATCH {s.count(old)} (want {n}): {old[:80]!r}")
    return s.replace(old,new)
s=src
# 1. CSS：元の「動き」の章を差し替える
s=sub(s,"""/* 動き */
@media (prefers-reduced-motion:no-preference){
  .copy{animation:rise .9s .2s cubic-bezier(.2,.7,.2,1) both}
  @keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
}
""",css)
# 2. 左のパネル：入れ替わる写真と英字
s=sub(s,"""<img src="img/01-hero.webp" alt="" width="1536" height="1024"><a class="logo\"""",
 """<img src="img/01-hero.webp" alt="" width="1536" height="1024"><div class="sl-ph">"""
 +"".join(f'<img data-ph="{k}" src="img/{f}.webp" alt="" width="1536" height="{h}" loading="lazy" decoding="async">' for k,f,h in
   [("gindara","02-gindara",1152),("sashimi","03-sashimi",1152),("yakitori","04-yakitori",1152),("sake","05-sake",1152),("counter","06-counter",1024),("table","07-table",1024)])
 +"""</div><a class="logo\"""")
s=sub(s,"""<span>IZAKAYA DAIMATSU</span></a></div>""","""<span>IZAKAYA DAIMATSU</span></a><p class="sl-lab"><span></span></p></div>""")
# 3. 流れる帯（1本目）
g1='<div class="mq-g"><b data-k="mq_k">乾杯！</b><i></i><span data-k="mq_a">IZAKAYA DAIMATSU</span><i></i><b data-k="place">東京・新橋　1978年創業</b><i></i><span data-k="mq_b">CHARCOAL GRILL &amp; SASHIMI</span><i></i></div>'
s=sub(s,"""  </section>

  <section class="sec" id="toku">
    <div class="hd">""",f"""  </section>

  <div class="mq mq1" aria-hidden="true" data-sp><div class="mq-t">{g1}{g1}</div></div>

  <section class="sec" id="toku">
    <div class="hd rv">""")
s=sub(s,'<article class="card">','<article class="card rv">',3)
# 4. 店内：提灯、写真の開き
s=sub(s,"""<section class="sec band" id="inside">
    <div class="hd">""","""<section class="sec band" id="inside">
    <div class="lanterns" aria-hidden="true"><i>居</i><i>酒</i><i>屋</i><i>大</i><i>松</i></div>
    <div class="hd rv">""")
s=sub(s,'<figure style="margin-top:0">','<figure style="margin-top:0" data-sp>')
s=sub(s,'    <figure><img','    <figure data-sp><img',2)
# 5. 流れる帯（2本目・品名）と、品書きを留める入れ子
names=[("i3","まぐろ赤身"),("i4","〆さば"),("i6","銀だら西京焼"),("i10","つくね"),("i12","鶏の唐揚げ"),("i16","枝豆"),("i18","だし巻き玉子"),("i22","鯛茶漬け"),("d3","ハイボール"),("d7","梅酒")]
for k,v in names:
    if f'data-k="{k}">{v}</span>' not in src: sys.exit("JA mismatch "+k)
g2='<div class="mq-g">'+"".join(f'<b data-k="{k}">{v}</b><i></i>' for k,v in names)+'</div>'
s=sub(s,"""  <section class="sec" id="menu">
    <div class="menuhd">""",f"""  <div class="mq mq2" aria-hidden="true" data-sp><div class="mq-t">{g2}{g2}</div></div>

  <section class="sec" id="menu">
    <div class="menuhd rv">""")
s=sub(s,"""    <div class="tabs" role="tablist" id="tabs"></div>
""","""    <div class="mpin" data-sp="pin"><div class="mstage">
    <div class="tabs" role="tablist" id="tabs"></div>
    <div class="mprog" aria-hidden="true"><b>01</b><i></i><span>06</span></div>
    <div class="mview">
""")
s=sub(s,"""    <p class="mnote" data-k="menu_note">""","""    </div>
    <div class="mghost" aria-hidden="true">01</div>
    </div></div>
    <p class="mnote" data-k="menu_note">""")
# 6. 宴会・情報・初めての方へ・フッター：順に出す印
s=sub(s,'<div class="box" id="access">','<div class="box rv" id="access">')
s=sub(s,"""<section class="sec" id="faq" style="padding-top:8px">
    <div class="hd">""","""<section class="sec" id="faq" style="padding-top:8px">
    <div class="hd rv">""")
s=sub(s,'      <div><dt data-k="q','      <div class="rv"><dt data-k="q',6)
s=sub(s,'<p class="mk2">','<p class="mk2 rv">')
# 7. 辞書：流れる帯の語（日本語はページの文面から拾われる）
def ex(s,code,old_tail,add):
    return sub(s,old_tail,old_tail[:-1]+","+add+"}")
s=sub(s,'n0:"Signature",n5:"Before you visit"}','n0:"Signature",n5:"Before you visit",mq_k:"Kanpai! Cheers!",mq_a:"IZAKAYA DAIMATSU",mq_b:"CHARCOAL GRILL & SASHIMI"}')
s=sub(s,'n0:"招牌菜",n5:"初次光臨"}','n0:"招牌菜",n5:"初次光臨",mq_k:"乾杯！",mq_a:"IZAKAYA DAIMATSU",mq_b:"CHARCOAL GRILL & SASHIMI"}')
s=sub(s,'n0:"招牌菜",n5:"初次光临"}','n0:"招牌菜",n5:"初次光临",mq_k:"干杯！",mq_a:"IZAKAYA DAIMATSU",mq_b:"CHARCOAL GRILL & SASHIMI"}')
s=sub(s,'n0:"대표 메뉴",n5:"처음 오시는 분께"}','n0:"대표 메뉴",n5:"처음 오시는 분께",mq_k:"건배!",mq_a:"IZAKAYA DAIMATSU",mq_b:"CHARCOAL GRILL & SASHIMI"}')
# 8. JS：動きの層と、共通のスクロール連動
s=sub(s,"""showCat("c1");
apply(firstLang());
</script>""","""showCat("c1");
apply(firstLang());
"""+js+SP_JS+"</script>")
out=STAGE/"inbound"/"demo"/"izakaya-daimatsu"/"index.html"
out.write_bytes(s.replace("\n","\r\n").encode("utf-8"))
print("OK",len(src),"->",len(s))
