#!/bin/bash
# usage: gen.sh <name> <size-hint> <prompt...>
export PATH="/c/Users/fumin/AppData/Roaming/npm:/c/Program Files/nodejs:$PATH"
W="C:/Users/fumin/AppData/Local/Temp/claude/4d2e4436aa1a7543/ef7d1e8f-c955-4afe-a745-19e3ffc2de51/scratchpad/stage/work/soba-komorebi"
name="$1"; size="$2"; shift 2
cd "$W" || exit 1
codex exec --skip-git-repo-check -s workspace-write "Generate ONE photorealistic image with your image generation tool and save it into the current working directory as ${name}.png. Aspect: ${size}. It must look like a real photograph taken with a camera (natural light, shallow depth of field where suitable, realistic textures), not an illustration. Absolutely no text, no letters, no signage, no logos, no watermarks, and no recognizable human faces. Subject: $* After saving, print the absolute path of the saved file. Do not create any other files." > "$W/${name}.log" 2>&1
echo "exit $?" >> "$W/${name}.log"
