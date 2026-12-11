#!/bin/bash
# usage: gen.sh <name> <size-hint> <prompt...>   → gen/<name>.png
export PATH="/c/Users/fumin/AppData/Roaming/npm:/c/Program Files/nodejs:$PATH"
W="$(cd "$(dirname "$0")" && pwd)"
name="$1"; shift
prompt="$*"
cd "$W/gen" || exit 1
mkdir -p "run-$name" && cd "run-$name" || exit 1
codex exec --skip-git-repo-check -s workspace-write "Generate ONE photorealistic image with your image generation tool and save it in the current directory as ${name}.png. Do not write any other files. The image: ${prompt} Strict rules: it must look like a real photograph; absolutely no text, letters, characters, signs, logos, labels or watermarks anywhere; no recognizable human faces." > "../${name}.log" 2>&1
sid=$(grep -oiE 'session id: [0-9a-f-]+' "../${name}.log" | head -1 | awk '{print $3}')
if [ -f "${name}.png" ]; then cp "${name}.png" "../${name}.png"; echo "$name OK (workdir) sid=$sid" >> ../status.txt
else
  d="$HOME/.codex/generated_images/$sid"
  f=$(ls -t "$d"/* 2>/dev/null | head -1)
  if [ -n "$sid" ] && [ -n "$f" ]; then cp "$f" "../${name}.png"; echo "$name OK (from $d) " >> ../status.txt
  else echo "$name FAILED sid=$sid" >> ../status.txt; fi
fi
