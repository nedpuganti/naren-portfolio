#!/usr/bin/env bash
# Renders public/favicon.svg to PNG sizes and a multi-size favicon.ico with headless Chrome.
# Usage: bash share/build-favicons.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

render() { # <size> <out.png>
  cat > "$tmp/icon.html" <<EOF
<!doctype html><html><body style="margin:0;background:transparent">
<img src="file://$root/public/favicon.svg" width="$1" height="$1" style="display:block">
</body></html>
EOF
  "$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --window-size="$1,$1" \
    --screenshot="$2" "file://$tmp/icon.html" >/dev/null 2>&1
}

for size in 16 32 48; do render "$size" "$tmp/$size.png"; done
render 192 "$root/public/favicon.png"
render 512 "$root/public/icon-512.png"

# favicon.ico: an ICO container holding the 16, 32 and 48 px PNGs.
python3 - "$tmp" "$root/public/favicon.ico" <<'PY'
import struct, sys, pathlib
tmp, out = pathlib.Path(sys.argv[1]), sys.argv[2]
images = [(s, (tmp / f"{s}.png").read_bytes()) for s in (16, 32, 48)]
header = struct.pack("<HHH", 0, 1, len(images))
offset = 6 + 16 * len(images)
entries, data = b"", b""
for size, png in images:
    entries += struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(png), offset + len(data))
    data += png
open(out, "wb").write(header + entries + data)
PY

echo "Wrote public/favicon.png, public/icon-512.png and public/favicon.ico"
