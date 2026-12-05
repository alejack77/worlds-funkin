#!/bin/bash
# Creates the public GitHub repo alejack77/worlds-funkin and turns on GitHub Pages (main branch, root).
set -e; cd "$(dirname "$0")/.."
gh repo create alejack77/worlds-funkin --public --source=. --remote=origin --push --description "WORLDS FUNKIN' - Glubbb Week: an FNF-style rhythm mod for WORLDS"
gh api -X POST repos/alejack77/worlds-funkin/pages -f 'source[branch]=main' -f 'source[path]=/' || true
echo "Live in ~1 min at: https://alejack77.github.io/worlds-funkin/"
