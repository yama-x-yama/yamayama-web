# tpl-head.html + tpl-body.html + i18n/*.json -> index.html
import json, re, sys, html, os
work, out = sys.argv[1], sys.argv[2]
langs = ["ja", "en", "zh-Hant", "zh-Hans", "ko"]
T = {l: json.load(open(os.path.join(work, "i18n", l + ".json"), encoding="utf-8")) for l in langs}
keys = set(T["ja"])
for l in langs:
    assert set(T[l]) == keys, (l, keys ^ set(T[l]))
    for k, v in T[l].items():
        assert isinstance(v, str) and v.strip(), (l, k)
src = open(os.path.join(work, "tpl-head.html"), encoding="utf-8").read() + open(os.path.join(work, "tpl-body.html"), encoding="utf-8").read()
used = set()
def fill(m):
    kind, key = m.group(2), m.group(3)
    assert key in keys, "unknown key " + key
    used.add(key)
    v = T["ja"][key]
    return m.group(1) + (v if kind == "h" else html.escape(v, quote=False)) + m.group(4)
src2 = re.sub(r'(<[a-z0-9]+\b[^>]*?\sdata-k(h?)="([^"]+)"[^>]*>)(</[a-z0-9]+>)', fill, src)
status = {"s_open", "s_shut", "s_rest", "s_wait"}
unused = keys - used - status
assert not unused, "unused keys: " + ", ".join(sorted(unused))
n_attr = len(re.findall(r'\sdata-kh?="', src))
assert n_attr == len(re.findall(r'\sdata-kh?="[^"]+"[^>]*>[^<]', src2)), "some data-k elements were not filled"
js = json.dumps(T, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
assert "/*__T__*/" in src2
src2 = src2.replace("/*__T__*/", js)
open(out, "w", encoding="utf-8", newline="\n").write(src2)
print("built", out, len(src2.encode("utf-8")), "bytes;", len(keys), "keys;", n_attr, "elements")
