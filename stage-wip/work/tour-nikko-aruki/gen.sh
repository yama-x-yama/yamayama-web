#!/usr/bin/env bash
# usage: gen.sh <name> "<subject>"   → 1枚ぶんを Codex に頼む（作業フォルダ gen/ に <name>.png を保存させる）
export PATH="/c/Users/fumin/AppData/Roaming/npm:/c/Program Files/nodejs:$PATH"
NAME="$1"; SUBJECT="$2"; SIZE="${3:-landscape 3:2, about 1536x1024 pixels}"
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/gen" || exit 1
date +"%H:%M:%S start $NAME" >> "$HERE/gen.log"
codex exec --skip-git-repo-check -s workspace-write "Generate exactly one image with your image generation tool and save it in the current folder as ${NAME}.png. It must look like a real photograph (photorealistic, natural light, full-frame camera, ${SIZE}). Subject: ${SUBJECT} Strict rules: no text, no letters, no characters, no signboards, no plaques with writing, no logos, no watermarks; no recognizable human faces (people only from behind or far away). Do not create any other files and do not do anything else." > "$HERE/gen/${NAME}.log" 2>&1
date +"%H:%M:%S end $NAME rc=$?" >> "$HERE/gen.log"
