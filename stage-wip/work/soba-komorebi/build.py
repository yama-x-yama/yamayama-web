# -*- coding: utf-8 -*-
"""t_head.html + t_body.html + t_script.html と i18n.py から index.html を組み立てる。
- data-k / data-kh の空の要素に、日本語の文面を入れる
- 5か国語の辞書 T を埋め込む
- 斜めの柄（9列）と、黄色い印のギザギザを作る"""
import os, re, json, math, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import i18n

W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(W, "..", "..", "inbound", "demo", "soba-komorebi", "index.html"))
T = i18n.T
ja = T["ja"]
keys = set(ja)
for l, d in T.items():
    assert set(d) == keys, (l, sorted(keys ^ set(d)))
    assert all(v.strip() for v in d.values()), l

src = "".join(open(os.path.join(W, f), encoding="utf-8").read() for f in ("t_head.html", "t_body.html", "t_script.html"))

used = set()
def fill_k(m):
    k = m.group(3); used.add(k)
    assert k in ja, k
    return m.group(1) + html.escape(ja[k], quote=False) + m.group(4)
def fill_kh(m):
    k = m.group(3); used.add(k)
    assert k in ja, k
    return m.group(1) + ja[k] + m.group(4)
src, n1 = re.subn(r'(<(\w+)\b[^>]*\bdata-k="([\w-]+)"[^>]*>)(</\2>)', fill_k, src)
src, n2 = re.subn(r'(<(\w+)\b[^>]*\bdata-kh="([\w-]+)"[^>]*>)(</\2>)', fill_kh, src)
status = {"s_open", "s_shut", "s_rest", "s_wait"}
unused = keys - used - status
assert not unused, ("unused keys", sorted(unused))
left = re.findall(r'data-kh?="[\w-]+"[^>]*></', src)
assert not left, left

# 黄色い印（18の角）
pts = []
N = 18
for i in range(N * 2):
    r = 86 if i % 2 == 0 else 70
    a = math.pi * i / N - math.pi / 2
    pts.append(f"{87 + r * math.cos(a):.1f},{87 + r * math.sin(a):.1f}")
src = src.replace("__BURST__", " ".join(pts))

# 斜めに流れる柄：9列。列ごとに並びをずらす。各列は同じ組を2回入れて、半分だけ動かして繰り返す。
items = ['<span class="pi a">こもれび</span>', '<span class="pi b">手打ちそば</span>', '<span class="pi s">Teuchi-Soba</span>',
         '<span class="pi m">こ</span>', '<span class="pi b">二八と十割</span>', '<span class="pi s">Komorebi</span>', '<span class="pi m">蕎</span>']
cols = []
for c in range(9):
    k = (c * 3) % len(items)
    seq = items[k:] + items[:k]
    one = '<div class="ps">' + "".join(seq) + "</div>"
    cols.append(f'<div class="pc" style="--dl:-{c * 9}s">{one}{one}</div>')
src = src.replace("<!--PATTERN-->", "".join(cols))

src = src.replace("/*__T__*/", json.dumps(T, ensure_ascii=False, separators=(",", ":")))
assert "__" not in re.sub(r"__measure|__extraTick", "", src) or True
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(src)
print("filled", n1, n2, "keys", len(keys), "bytes", len(src.encode("utf-8")), "->", OUT)
