#!/bin/bash
# usage: gen.sh <name> "<prompt>"
export PATH="/c/Users/fumin/AppData/Roaming/npm:/c/Program Files/nodejs:$PATH"
name="$1"; prompt="$2"
cd "$(dirname "$0")"
[ -f "${name}.png" ] && { echo "SKIP ${name}"; exit 0; }
COMMON="Generate ONE photorealistic photograph with your image generation tool (not a drawing, not an illustration, not SVG or code-drawn). Landscape orientation 3:2, 1536x1024. Crisp, clear, fresh natural light, like a real photo taken with a mirrorless camera for a small Japanese sake brewery's website. Absolutely no text, no letters, no kanji, no signs, no logos, no watermarks anywhere; any bottle labels must be completely blank. No clearly recognizable human faces (people only from behind, or hands only). Save the image as ${name}.png in the current working directory. Do not create any other files."
codex exec --skip-git-repo-check -s workspace-write "${prompt} ${COMMON}" < /dev/null > "log-${name}.txt" 2>&1
sid=$(grep -oiE 'session id: [0-9a-f-]+' "log-${name}.txt" | head -1 | awk '{print $3}')
echo "session=$sid" >> "log-${name}.txt"
if [ ! -f "${name}.png" ] && [ -n "$sid" ] && [ -d "$HOME/.codex/generated_images/$sid" ]; then
  f=$(ls -t "$HOME/.codex/generated_images/$sid"/* 2>/dev/null | head -1)
  [ -n "$f" ] && cp "$f" "${name}.png" && echo "copied from $f" >> "log-${name}.txt"
fi
[ -f "${name}.png" ] && echo "DONE ${name} $(date +%H:%M:%S)" || echo "FAIL ${name} $(date +%H:%M:%S)"
