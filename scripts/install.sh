#!/usr/bin/env sh
# Installs the built Lumen theme into lightdm-webkit2-greeter's theme directory.
# Usage:  sudo ./scripts/install.sh
# Override the destination with LIGHTDM_THEME_DIR=/usr/share/web-greeter/themes/lumen
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
DEST="${LIGHTDM_THEME_DIR:-/usr/share/lightdm-webkit/themes/lumen}"

if [ ! -f "$ROOT/dist/index.html" ]; then
  echo "dist/ is missing. Run: npm run build" >&2
  exit 1
fi

install -d "$DEST"
cp -R "$ROOT/dist/." "$DEST/"
echo "Installed Lumen to $DEST"
echo
echo "Select it as the WebKit2 greeter theme:"
echo "  /etc/lightdm/lightdm-webkit2-greeter.conf"
echo "    [greeter]"
echo "    webkit_theme = lumen"
echo
echo "Then restart LightDM (or reboot) to test it. Keep a TTY open (Ctrl+Alt+F3) while testing."
echo "For web-greeter instead: set theme = lumen in /etc/lightdm/web-greeter.yml (or pass --theme lumen)."
