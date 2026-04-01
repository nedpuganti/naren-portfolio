#!/usr/bin/env bash
# Renders the link-preview image and touch icon into public/ with headless Chrome.
# Usage: bash share/build.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

shot() { # <html> <out.png> <width> <height>
  "$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=8000 --window-size="$3,$4" \
    --screenshot="$2" "file://$1" >/dev/null 2>&1
}

shot "$root/share/og-card.html" "$root/public/og-image.png" 1200 630
shot "$root/share/icon.html" "$root/public/apple-touch-icon.png" 180 180
shot "$root/share/avatar.html" "$root/share/github-avatar.png" 1000 1000
echo "Wrote public/og-image.png, public/apple-touch-icon.png and share/github-avatar.png"
