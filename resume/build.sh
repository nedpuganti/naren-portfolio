#!/usr/bin/env bash
# Renders resume/resume.html to src/assets/Naren_Edpuganti_CV.pdf with headless Chrome.
# Usage: bash resume/build.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

"$chrome" \
  --headless \
  --disable-gpu \
  --no-pdf-header-footer \
  --virtual-time-budget=8000 \
  --print-to-pdf="$root/src/assets/Naren_Edpuganti_CV.pdf" \
  "file://$root/resume/resume.html"

echo "Wrote src/assets/Naren_Edpuganti_CV.pdf"
