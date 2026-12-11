# salon-kuon に「動きあり」の層を足す。index.orig.html（元の写し）から毎回作り直す。
import sys, re, json, pathlib, importlib.util
here=pathlib.Path(__file__).resolve().parent
stage=here.parent.parent
spec=importlib.util.spec_from_file_location("lib", stage/"ref"/"motion"/"lib.py"); lib=importlib.util.module_from_spec(spec); spec.loader.exec_module(lib)
sub1=lib.sub1
s=(here/"index.orig.html").read_text(encoding="utf-8")
css=(here/"motion.css").read_text(encoding="utf-8")
js=(here/"motion.js").read_text(encoding="utf-8")

# CSS
s=sub1(s,"</style>\n</head>", css.lstrip("\n").rstrip("\n")+"\n</style>\n</head>")
s=sub1(s,"   スクロールしても何も動かない。 */","   「動きなし」ではスクロールしても何も動かない。「動きあり」の層はこの style の最後に足してある。 */")

# 最初の画面：写真を包む
s=sub1(s,'<div class="frame"><img src="img/01-interior.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></div>',
         '<div class="frame"><div class="ph"><img src="img/01-interior.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></div></div>')

# 節：線を引くきっかけ（.fade）、見出しと文（.rv）
for i in ("talk","menu","staff","rules","visit"):
    s=sub1(s,f'<section class="sec" id="{i}">',f'<section class="sec fade" id="{i}">')
for k in ("h_talk","h_menu","h_staff","h_rules","h_visit"):
    s=sub1(s,f'<h2 data-k="{k}">',f'<h2 class="rv" data-k="{k}">')
s=sub1(s,'<div class="talk">','<div class="talk rv">')
for k in ("menu_n","staff_n"):
    s=sub1(s,f'<p class="lede" data-k="{k}">',f'<p class="lede rv" data-k="{k}">')

# 髪の長さ：画面に留める入れ子と、大きな図
FIG='''<div class="len fade" data-sp="pin" data-step="0">
      <div class="len-in">
        <div class="fig" aria-hidden="true">
          <svg viewBox="0 0 100 120"><path class="dr" pathLength="1" d="M4 14V116M2.4 14h3.2M2.4 70h3.2M2.4 94h3.2M2.4 112h3.2" fill="none" stroke="#b8a48e" stroke-width=".3"/><path class="dr" pathLength="1" d="M20 120 Q50 92 80 120" fill="none" stroke="#3c3835" stroke-width=".45"/><g class="hr"><path id="lenHair" d="M27 40 Q29 14 50 14 Q71 14 73 40 L74 70 L26 70Z" fill="#3c3835"/><line id="lenLine" x1="4" y1="70" x2="96" y2="70" stroke="#b8a48e" stroke-width=".4" stroke-dasharray="1.4 1.4"/><path id="lenCut" pathLength="1" d="M30 96 l6 -6 m4 6 l6 -6 m4 6 l6 -6 m4 6 l6 -6" fill="none" stroke="#3c3835" stroke-width=".45"/></g><path class="dr" pathLength="1" d="M50 22a17 22 0 1 1 0 44a17 22 0 1 1 0 -44Z" fill="#fff" stroke="#3c3835" stroke-width=".45"/></svg>
        </div>
        <div class="cnt" aria-hidden="true"><b id="lenN">01</b><span>/ 04</span></div>
      <ul class="heads">'''
s=sub1(s,'      <ul class="heads">',"      "+FIG)
s=sub1(s,'''<b data-k="l4">そのまま</b><small data-k="l4_s">TRIM ONLY</small></li>
      </ul>''','''<b data-k="l4">そのまま</b><small data-k="l4_s">TRIM ONLY</small></li>
      </ul>
      </div>
      </div>''')

# 料金・決まり：行ごとに現れる
n=s.count('        <li><b data-k="m'); assert n==6,n
s=s.replace('        <li><b data-k="m','        <li class="rv"><b data-k="m')
n=s.count('        <li><b data-k="u'); assert n==4,n
s=s.replace('        <li><b data-k="u','        <li class="rv"><b data-k="u')

# 担当
n=s.count('<div class="person">'); assert n==3,n
s=s.replace('<div class="person">','<div class="person fade">')

# 大きな英字の帯（料金と担当の間）。「動きなし」では出さない
MQ='KUON — HAIR SALON — UTSUNOMIYA — ORION-DORI —'
s=sub1(s,'''  <section class="sec fade" id="staff">''',f'''  <div class="mq" data-sp aria-hidden="true"><p><span data-k="mq">{MQ}</span><span data-k="mq">{MQ}</span></p></div>

  <section class="sec fade" id="staff">''')

# 場所：写真を包む、表・地図・案内
old=re.search(r'<div class="strip">(.*?)</div>\n',s,re.S); assert old
imgs=re.findall(r'<img [^>]+>',old.group(1)); assert len(imgs)==3
s=sub1(s,old.group(0),'<div class="strip fade" data-sp>'+"".join(f'<span class="pc">{i}</span>' for i in imgs)+'</div>\n')
s=sub1(s,'<dl class="rows">','<dl class="rows rv">')
s=sub1(s,'<div class="map">','<div class="map rv">')
s=sub1(s,'<div class="cta">','<div class="cta rv">')

# 辞書：帯の英字を5か国語すべてに入れる
m=re.search(r'^const T=(\{.*\});?$',s,re.M); assert m
T=json.loads(m.group(1))
assert json.dumps(T,ensure_ascii=False,separators=(",",":"))==m.group(1), "dictionary round trip differs"
for l in T: T[l]["mq"]=MQ
s=s[:m.start(1)]+json.dumps(T,ensure_ascii=False,separators=(",",":"))+s[m.end(1):]

# JS
s=sub1(s,"apply(firstLang());\n</script>","apply(firstLang());\n"+js.strip("\n")+"\n"+lib.SP_JS.strip("\n")+"\n</script>")

out=stage/"inbound"/"demo"/"salon-kuon"/"index.html"
out.write_bytes(s.replace("\r\n","\n").replace("\n","\r\n").encode("utf-8"))  # 元の写しと同じ CRLF
print("written",out,len(s))
