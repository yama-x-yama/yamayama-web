# usage: py patch.py <file> <patchfile>   patchfile: blocks of "<<<<\nold\n====\nnew\n>>>>"
import sys, re
f, pf = sys.argv[1], sys.argv[2]
s = open(f, encoding="utf-8").read()
p = open(pf, encoding="utf-8").read()
blocks = re.findall(r'<<<<\n(.*?)\n====\n(.*?)\n>>>>', p, flags=re.S)
assert blocks, "no blocks"
for old, new in blocks:
    n = s.count(old)
    assert n == 1, "expected 1 match, got %d for: %s" % (n, old[:80])
    s = s.replace(old, new)
open(f, "w", encoding="utf-8", newline="\n").write(s)
print("patched", len(blocks))
