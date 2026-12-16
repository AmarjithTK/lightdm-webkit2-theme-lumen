#!/bin/sh
# Installs the built Lumen theme and configures LightDM / lightdm-webkit2-greeter.
#
# Usage:
#   sudo ./scripts/install.sh                  # install theme, configure LightDM, switch to it
#   sudo ./scripts/install.sh --no-switch-dm   # configure everything but keep current display manager
#   sudo ./scripts/install.sh --theme-only     # only copy dist/ into the theme directory
#   sudo ./scripts/install.sh --session plasma # also set LightDM's default user-session key
#   sudo ./scripts/install.sh --skip-packages  # do not install missing packages with pacman
#
# For web-greeter / nody-greeter:
#   LIGHTDM_THEME_DIR=/usr/share/web-greeter/themes/lumen sudo -E ./scripts/install.sh
#   (setting LIGHTDM_THEME_DIR to a non-default path implies --theme-only)
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
DEFAULT_THEME_DIR="/usr/share/lightdm-webkit/themes/lumen"
DEST="${LIGHTDM_THEME_DIR:-$DEFAULT_THEME_DIR}"
CONF_DIR="${LIGHTDM_CONF_DIR:-/etc/lightdm}"
GREETER_CONF="$CONF_DIR/lightdm-webkit2-greeter.conf"
LIGHTDM_CONF="$CONF_DIR/lightdm.conf"

THEME_ONLY=0
SWITCH_DM=1
INSTALL_PACKAGES=1
SESSION_KEY=""

if [ "$DEST" != "$DEFAULT_THEME_DIR" ]; then
  THEME_ONLY=1
fi

while [ $# -gt 0 ]; do
  case "$1" in
    --theme-only) THEME_ONLY=1 ;;
    --no-switch-dm) SWITCH_DM=0 ;;
    --switch-dm) SWITCH_DM=1 ;;
    --skip-packages) INSTALL_PACKAGES=0 ;;
    --session)
      [ $# -ge 2 ] || { echo "--session needs a session key (e.g. plasma, plasmax11)" >&2; exit 2; }
      SESSION_KEY="$2"
      shift
      ;;
    -h|--help)
      sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 2
      ;;
  esac
  shift
done

info() { printf '==> %s\n' "$*"; }
warn() { printf 'WARNING: %s\n' "$*" >&2; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

# Back up a config file once per run before modifying it.
backup_file() {
  file="$1"
  [ -f "$file" ] || return 0
  suffix="$(date +%Y%m%d%H%M%S)"
  cp -a "$file" "$file.lumen-backup-$suffix"
  info "Backed up $file → $file.lumen-backup-$suffix"
}

# Set key = value inside [section], preserving the rest of the INI file.
set_ini_key() {
  file="$1"
  section="$2"
  key="$3"
  value="$4"
  touch "$file"
  tmp="${file}.lumen.$$"
  awk -v section="$section" -v key="$key" -v value="$value" '
    function ltrim(s) { sub(/^[ \t]+/, "", s); return s }
    function rtrim(s) { sub(/[ \t]+$/, "", s); return s }
    BEGIN { in_section = 0; section_found = 0; key_set = 0 }
    {
      line = $0
      t = ltrim(rtrim(line))
      if (t ~ /^\[.*\]$/) {
        if (in_section && !key_set) {
          print key " = " value
          key_set = 1
        }
        in_section = (t == "[" section "]")
        if (in_section) section_found = 1
        print line
        next
      }
      if (in_section && t ~ ("^" key "[ \t]*=")) {
        if (!key_set) {
          print key " = " value
          key_set = 1
        }
        next
      }
      print line
    }
    END {
      if (!section_found) {
        if (NR > 0) print ""
        print "[" section "]"
        print key " = " value
      } else if (!key_set) {
        print key " = " value
      }
    }
  ' "$file" > "$tmp"
  mv "$tmp" "$file"
}

ini_has_key() {
  file="$1"
  section="$2"
  key="$3"
  [ -f "$file" ] || return 1
  awk -v section="$section" -v key="$key" '
    function ltrim(s) { sub(/^[ \t]+/, "", s); return s }
    function rtrim(s) { sub(/[ \t]+$/, "", s); return s }
    BEGIN { in_section = 0; found = 0 }
    {
      t = ltrim(rtrim($0))
      if (t ~ /^\[.*\]$/) {
        in_section = (t == "[" section "]")
        next
      }
      if (in_section && t ~ ("^" key "[ \t]*=")) found = 1
    }
    END { exit(found ? 0 : 1) }
  ' "$file"
}

# Read a key from an INI file (first match inside section), stripping spaces.
ini_get_key() {
  file="$1"
  section="$2"
  key="$3"
  [ -f "$file" ] || return 1
  awk -v section="$section" -v key="$key" '
    function ltrim(s) { sub(/^[ \t]+/, "", s); return s }
    function rtrim(s) { sub(/[ \t]+$/, "", s); return s }
    BEGIN { in_section = 0; found = 0 }
    {
      line = $0
      sub(/[ \t]*#.*$/, "", line)
      t = ltrim(rtrim(line))
      if (t ~ /^\[.*\]$/) {
        in_section = (t == "[" section "]")
        next
      }
      if (in_section && t ~ ("^" key "[ \t]*=")) {
        sub(("^[ \t]*" key "[ \t]*=[ \t]*"), "", line)
        sub(/[ \t]*$/, "", line)
        print line
        found = 1
        exit
      }
    }
    END { exit(found ? 0 : 1) }
  ' "$file"
}

# ---------------------------------------------------------------------------
# 1. Install theme files
# ---------------------------------------------------------------------------
if [ ! -f "$ROOT/dist/index.html" ]; then
  info "dist/ is missing; building theme"
  if command -v npm >/dev/null 2>&1; then
    (cd "$ROOT" && npm run build)
  elif command -v node >/dev/null 2>&1; then
    (cd "$ROOT" && node scripts/build-theme.mjs)
  else
    die "dist/ is missing and neither npm nor node is available. Run 'npm run build' first."
  fi
fi

if [ "$THEME_ONLY" -eq 1 ]; then
  [ "$(id -u)" -eq 0 ] || die "Run as root (sudo) to install into $DEST"
  info "Installing Lumen theme files into $DEST"
  install -d -m 755 "$DEST"
  cp -R "$ROOT/dist/." "$DEST/"
  chmod -R a+rX "$DEST"
  info "Theme installed to $DEST"
  exit 0
fi

[ "$(id -u)" -eq 0 ] || die "Run as root (sudo) to configure LightDM"

if [ "$INSTALL_PACKAGES" -eq 1 ]; then
  if ! command -v lightdm >/dev/null 2>&1 || ! command -v lightdm-webkit2-greeter >/dev/null 2>&1; then
    if command -v pacman >/dev/null 2>&1; then
      info "Installing lightdm and lightdm-webkit2-greeter with pacman"
      pacman -S --needed --noconfirm lightdm lightdm-webkit2-greeter
    else
      warn "lightdm or lightdm-webkit2-greeter is missing; install them with your package manager."
    fi
  fi
fi

info "Installing Lumen theme files into $DEST"
install -d -m 755 "$DEST"
cp -R "$ROOT/dist/." "$DEST/"
chmod -R a+rX "$DEST"

# ---------------------------------------------------------------------------
# 2. Configure greeter and LightDM
# ---------------------------------------------------------------------------
[ -d "$CONF_DIR" ] || die "$CONF_DIR does not exist. Is lightdm installed?"
[ -f "$CONF_DIR/Xsession" ] || die "$CONF_DIR/Xsession is missing. Install lightdm (on Arch it provides /etc/lightdm/Xsession) before enabling LightDM."

THEME_NAME="$(basename "$DEST")"
info "Configuring $GREETER_CONF (webkit_theme = $THEME_NAME)"
backup_file "$GREETER_CONF"
if [ ! -f "$GREETER_CONF" ]; then
  cat > "$GREETER_CONF" <<'EOF'
[greeter]
debug_mode          = false
detect_theme_errors = true
screensaver_timeout = 300
secure_mode         = true
time_format         = LT
time_language       = auto
EOF
fi
set_ini_key "$GREETER_CONF" greeter webkit_theme "$THEME_NAME"

# Work out which session to select by default if the config doesn't have one yet.
if [ -z "$SESSION_KEY" ] && ! ini_has_key "$LIGHTDM_CONF" "Seat:*" "user-session"; then
  if [ -f /etc/sddm.conf ]; then
    SESSION_KEY="$(ini_get_key /etc/sddm.conf Autologin Session 2>/dev/null || true)"
  fi
  if [ -z "$SESSION_KEY" ] && [ -f /usr/share/wayland-sessions/plasma.desktop ]; then
    SESSION_KEY="plasma"
  fi
  if [ -z "$SESSION_KEY" ]; then
    for f in /usr/share/wayland-sessions/*.desktop /usr/share/xsessions/*.desktop; do
      [ -f "$f" ] || continue
      SESSION_KEY="$(basename "$f" .desktop)"
      break
    done
  fi
fi

info "Configuring $LIGHTDM_CONF"
backup_file "$LIGHTDM_CONF"
set_ini_key "$LIGHTDM_CONF" "Seat:*" greeter-session "lightdm-webkit2-greeter"
# Critical on Arch: lightdm's compiled-in default wrapper is "lightdm-session",
# which the Arch package does not ship; using /etc/lightdm/Xsession prevents
# successful logins from immediately exiting.
set_ini_key "$LIGHTDM_CONF" "Seat:*" session-wrapper "$CONF_DIR/Xsession"
if [ -n "$SESSION_KEY" ]; then
  set_ini_key "$LIGHTDM_CONF" "Seat:*" user-session "$SESSION_KEY"
fi

if command -v lightdm >/dev/null 2>&1; then
  info "LightDM effective configuration"
  lightdm --show-config || true
fi

# Refuse to continue if the wrapper we just configured is somehow not visible.
if ! lightdm --show-config 2>&1 | grep -Eq "^[[:space:]]*A[[:space:]]+session-wrapper[[:space:]]*=[[:space:]]*$CONF_DIR/Xsession[[:space:]]*$"; then
  warn "Could not verify session-wrapper in lightdm --show-config output."
fi

# ---------------------------------------------------------------------------
# 3. Switch display manager to LightDM
# ---------------------------------------------------------------------------
if [ "$SWITCH_DM" -eq 1 ] && command -v systemctl >/dev/null 2>&1; then
  info "Switching display manager to LightDM (current session is left running until reboot)"
  for dm in sddm gdm gdm3 ly; do
    if systemctl is-enabled --quiet "$dm.service" 2>/dev/null; then
      systemctl disable "$dm.service" || true
    fi
  done
  systemctl enable lightdm.service
  echo "    lightdm: $(systemctl is-enabled lightdm.service 2>/dev/null || true)"
  echo "    display-manager: $(readlink -f /etc/systemd/system/display-manager.service 2>/dev/null || true)"
fi

info "Done. Reboot to test the Lumen greeter. Keep a TTY (Ctrl+Alt+F3) available as a fallback."
