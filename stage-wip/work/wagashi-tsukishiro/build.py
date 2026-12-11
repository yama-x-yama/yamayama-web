# -*- coding: utf-8 -*-
# template.html に 5か国語の辞書と日本語の初期文面を差し込み、index.html を作る。
import json, re, html, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from i18n import T
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.normpath(os.path.join(here, "..", "..", "inbound", "demo", "wagashi-tsukishiro", "index.html"))
src = open(os.path.join(here, "template.html"), encoding="utf-8").read()
ja = T["ja"]
used = set()
def fill_text(m):
    k = m.group(2); used.add(k); return m.group(1) + html.escape(ja[k], quote=False) + m.group(3)
def fill_html(m):
    k = m.group(2); used.add(k); return m.group(1) + ja[k] + m.group(3)
src = re.sub(r'(<[^<>]*\sdata-k="(\w+)"[^<>]*>)(</)', fill_text, src)
src = re.sub(r'(<[^<>]*\sdata-kh="(\w+)"[^<>]*>)(</)', fill_html, src)
for m in re.finditer(r'data-k-aria="(\w+)"', src): used.add(m.group(1))
src = re.sub(r'(data-k-aria="(\w+)")', lambda m: m.group(1) + ' aria-label="' + html.escape(ja[m.group(2)]) + '"', src)
lines = ["{"] + [json.dumps(l, ensure_ascii=False) + ":" + json.dumps(T[l], ensure_ascii=False, separators=(",", ":")) + ("," if i < len(T) - 1 else "") for i, l in enumerate(T)] + ["}"]
src = src.replace("__T__", "\n".join(lines))
js_keys = {k for k in ja if re.match(r"(i\d_[nps]|s_(open|shut|rest|wait))$", k)}
unused = set(ja) - used - js_keys
if unused: print("UNUSED KEYS:", sorted(unused))
open(out, "w", encoding="utf-8", newline="\n").write(src)
print("wrote", out, len(src.encode("utf-8")), "bytes")
