# Lumen greeter

**A centered, daylight LightDM WebKit2 greeter theme — now with a live LightDM bridge and an installable plain-file theme build.**

Lumen replaces the usual dark login form with a luminous paper-cut sunrise and one wide, calm sign-in sheet: account cards with pinning + expansion, a desktop picker with pinned favorites + expansion, keyboard layout, conditional battery, power controls and a TTY route. Opened in a normal browser it runs as a full interactive demo; loaded by `lightdm-webkit2-greeter` (or `web-greeter` / `nody-greeter`) it switches to **live mode** and talks to the real greeter API.

![Lumen greeter — sign-in sheet over a paper-cut sunrise](docs/screenshot.png)

---

## Quick start (browser demo)

```bash
npm install
npm run dev        # http://127.0.0.1:4173
```

```bash
npm run build      # plain LightDM theme in dist/ (fonts inlined, no bundler)
npm run preview    # serve dist/ at http://127.0.0.1:4174
npm test           # 155 demo-mode checks (starts Vite if needed)
npm run test:live  # 84 live-mode checks with mock LightDM APIs
npm run test:all   # both suites
```

No network is needed at runtime.

---

## Install as a LightDM WebKit2 theme

```bash
sudo ./scripts/install.sh
```

The installer is idempotent and does the full setup:

- installs `lightdm` + `lightdm-webkit2-greeter` with `pacman` if missing
- builds `dist/` automatically if needed
- copies the theme to `/usr/share/lightdm-webkit/themes/lumen/`
- sets `webkit_theme = lumen` in `/etc/lightdm/lightdm-webkit2-greeter.conf`
- configures `/etc/lightdm/lightdm.conf` with:
  - `greeter-session=lightdm-webkit2-greeter`
  - `session-wrapper=/etc/lightdm/Xsession`
  - `user-session=<detected session>` (e.g. `plasma`)
- enables `lightdm.service` and disables `sddm` / `gdm` / `ly` if they were enabled
- backs up any config it changes (`*.lumen-backup-*`)

Options:

```bash
sudo ./scripts/install.sh --no-switch-dm    # configure LightDM but keep current display manager
sudo ./scripts/install.sh --session plasma  # choose the default LightDM session key explicitly
sudo ./scripts/install.sh --theme-only      # only copy dist/ into the theme directory
sudo ./scripts/install.sh --skip-packages   # do not install missing packages
```

> **Arch note:** LightDM's compiled-in default `session-wrapper` is `lightdm-session`, but the Arch package ships `/etc/lightdm/Xsession` instead. Without `session-wrapper=/etc/lightdm/Xsession`, authentication succeeds and the session immediately exits with code 1. The installer always sets and verifies this.

Restart LightDM (or reboot) to test. **Keep a TTY open (`Ctrl+Alt+F3`) while trying a new greeter theme** so you can always switch back if something goes wrong.

If a login returns to the greeter, check `/var/log/lightdm/lightdm.log` and `/var/log/lightdm/seat0-greeter.log`, then restore the latest `*.lumen-backup-*` config if needed.

For **web-greeter / nody-greeter** instead:

```bash
LIGHTDM_THEME_DIR=/usr/share/web-greeter/themes/lumen sudo -E ./scripts/install.sh
```

Setting `LIGHTDM_THEME_DIR` to a non-default path implies `--theme-only`. Then choose `lumen` in the web-greeter config (`theme = ...` in `/etc/lightdm/web-greeter.yml` or `web-greeter.toml`, depending on version) or pass `--theme /usr/share/web-greeter/themes/lumen`.

### What `dist/` is

`npm run build` runs `scripts/build-theme.mjs`, which produces a **plain, file://-safe theme folder**:

```text
dist/
├── index.html        classic <script> tags — no ES modules needed under file://
├── styles.css        all four WOFF2 fonts inlined as data URIs (no font CORS issues)
├── app.js            demo + live LightDM bridge
├── theme-config.js   favourite users / sessions + optional host hooks
└── index.theme       theme metadata for greeters that read it
```

Classic `lightdm-webkit2-greeter` loads `file:///usr/share/lightdm-webkit/themes/<name>/index.html` directly, so the build deliberately avoids bundlers, module scripts and external runtime requests.

---

## Live mode: what changes inside LightDM

When the page boots it looks for a real greeter API in this order:

1. `window.lightdm` already defined (web-greeter / nody-greeter or synchronous injection).
2. `window.__LightDMGreeter` / `window.__GreeterConfig` markers → waits for classic `Greeter.js` to expose `window.lightdm`.
3. `window.qt.webChannelTransport` → waits for the `GreeterReady` event emitted by `web-greeter`'s `bootstrap.js`.
4. Otherwise it runs the bundled **demo** mode.

Supported APIs:

| Capability | Classic `lightdm-webkit2-greeter` 2.2.x | `web-greeter` / `nody-greeter` |
|---|---|---|
| Event delivery | global `window.show_prompt`, `show_message`, `authentication_complete` | Qt signals via `lightdm.show_prompt.connect(...)` etc. |
| Start session | `lightdm.start_session_sync(key)` (falls back to `start_session`) | `lightdm.start_session(key)` |
| Layout value | `lightdm.layout` is a string; assign layout name | `lightdm.layout` is an object; assign `{name, description, short_description}` |
| Battery | not exposed by stock greeter → pill hidden | `lightdm.battery_data` → real battery pill |
| Users | `username` / `name`, `display_name`, `image`, `session`, `logged_in` | `username`, `display_name`, `image`, `session`, `logged_in` |
| Sessions | `key`, `name`, `comment` | `key`, `name`, `comment`, `type` |
| Layout list | `name`, `short_description`, `description` | same fields as objects |

In live mode:

- The demo footer note, prototype boundary text, mock TTY and "any password works" behaviour are **removed/disabled**.
- Account cards come from `lightdm.users`; avatars use the user's `image` with an authored initials-SVG fallback underneath (broken images are removed so the fallback shows).
- An extra **Guest** card appears when `lightdm.has_guest_account` is true and authenticates with `lightdm.authenticate_as_guest()` — no password field.
- `lightdm.hide_users` hides the account list; if no guest exists either, the greeter opens directly on manual username login.
- `select_user_hint` / `select_guest_hint` pick the initial account; each user's last `session` (or `lightdm.default_session`) picks the initial desktop.
- Sessions render from `lightdm.sessions`. Icons are inferred from key/name/comment (GNOME, KDE Plasma, Hyprland, Sway, Xfce, COSMIC, Cinnamon, Budgie, MATE, LXQt, River) and fall back to a generic session glyph.
- Layouts render from `lightdm.layouts`; if there are none, the layout pill hides.
- Hitting **Sign in**:
  1. Validates empty fields first (no LightDM call).
  2. Calls `authenticate(username)` (or `authenticate_as_guest()`), waits for `show_prompt`, answers the first prompt with the typed password via `respond()`.
  3. Handles additional PAM prompts (OTP, token, password change) by updating the field label and CTA to **Continue**, then responding on the next submit.
  4. `show_message` text appears above the password field; `authentication_complete` with `is_authenticated === false` shows **Incorrect password. Try again.**, clears the field and returns focus.
  5. On success, the greeter stays on screen (no extra dark welcome overlay to flash before the desktop loads): the primary button changes to **Starting <desktop>…** and `start_session_sync(key)` / `start_session(key)` runs after one short paint frame, handing straight over to the desktop’s own splash. If LightDM returns `false` or throws, the button resets and an info dialog explains the failure.
- **Power menu** follows `can_shutdown`, `can_restart`, `can_suspend`, `can_hibernate`. Confirming calls `shutdown()` / `restart()` / `suspend()` / `hibernate()`. On failure the busy screen closes and an **Action unavailable** dialog explains the problem. Shutdown/restart leave the busy overlay for LightDM to take over; suspend/hibernate wake on any key or click.
- **TTY**: `Ctrl+Alt+F2` is left entirely to the OS in live mode (it never opens the demo console). The menu item calls `window.lumenHost.openTty(2)` if a host helper exists; otherwise it shows an honest dialog explaining `Ctrl+Alt+F2` / `Ctrl+Alt+F1`.
- **Battery**: shows only with real data (`web-greeter`'s `battery_data` or the optional `lumenHost.battery` hook); hidden in stock classic mode.
- **Keyboard layout** pill calls the API in the correct shape for the detected greeter; errors are logged and non-fatal.
- **Last account + desktop become the defaults:** choosing another account or desktop immediately stores the pair in `lumen.lastSelection.v1` (local storage). On the next greeter start the remembered account and DE are preselected unless they no longer exist or the user changes them again; only then is the stored pair updated. Successful sign-in also records the pair. Other-user manual logins do not overwrite the remembered account pair. Invalid remembered users fall back to LightDM hints; a removed desktop falls back to that user’s own session.
- **Pins** work as in the demo and persist in the greeter's local storage when available; for guaranteed defaults, pre-pin from config (next section). WebKitGTK stores this under `/var/lib/lightdm/.local/share/lightdm-webkit2-greeter/localstorage/` on the installed Arch/EndeavourOS setup (verified present).

---

## Configuration

### `theme-config.js`

Edit the theme's `theme-config.js` (source and/or installed copy):

```js
window.LUMEN_CONFIG = {
  favoriteUsers: ['alice', 'bob'],       // LightDM usernames (or "__guest__")
  favoriteSessions: ['hyprland', 'sway'] // LightDM session keys (.desktop filename without extension)
};
```

Pinned users and sessions always render first in pinned order and stay visible when collapsed. Pinned entries are validated against what LightDM actually reports.

### Classic greeter config section (optional)

In `/etc/lightdm/lightdm-webkit2-greeter.conf` you can also pre-pin via a `[lumen]` section; values are comma-separated:

```ini
[lumen]
favorite_users = alice,bob
favorite_sessions = hyprland,i3
```

These are merged with `theme-config.js`. Pin/unpin actions inside the greeter write to local storage (`lumen.pinnedUsers.v1`, `lumen.pinnedSessions.v1`); whether that survives across greeter restarts depends on WebKit's storage profile.

### Optional host hooks (`window.lumenHost`)

Stock `lightdm-webkit2-greeter` blocks D-Bus/TTY helpers from the WebKit page, so battery and TTY stay hidden/hinted by default. If you control the greeter host (custom build, injected user script, or a greeter that provides a bridge), inject `window.lumenHost` before `app.js` runs:

```js
window.lumenHost = {
  openTty(vt) {
    // e.g. logind ActivateSession / helper that runs `chvt <vt>`
  },
  battery: {
    percent: 87, state: 'Discharging', timeLeft: '4 h 10 min',
    mode: 'Balanced', health: 'Good'
  }
};
```

If `openTty` exists, **Power → Switch to TTY** calls `openTty(2)`. If `battery` exists, the battery pill renders real values.

---

## Features (demo + live)

- **Centered 1240px sheet** with generous padding and three vertical rhythms (1080p, 1440×900, 1366×768) so it stays wide, tall and uncramped.
- **Account cards:** 10 demo accounts in demo mode, collapsed to 5; live mode uses real users + optional Guest. **Show all / Show fewer accounts**, pin/unpin at the top-right, selected check at the top-left, pinned accounts first, selected account never disappears, per-account desktop memory.
- **Passwordless Guest** edge case (demo Guest and live guest pseudo-account): field hides, note explains, CTA becomes **Start guest session**, submits without a password; Other user / password accounts restore the required field.
- **11 demo desktops / real LightDM sessions:** collapsed to 5, **Show all desktops**, pins persisted and pinned first. In live mode any number of sessions work; the selected session is always visible.
- **Password field:** show/hide, Caps Lock hint, inline validation, auth messages, multi-prompt PAM support (live).
- **Other user:** manual username + password; whitespace-only usernames rejected; max 32 chars.
- **Top bar:** `lumen.` + clock/date left; keyboard layout, battery (demo mock or live when data exists), power right. Footer keyboard hints removed; demo note hidden in live mode.
- **Power menu:** Restart, Shut down, Suspend, Hibernate (when supported), Switch to TTY — each with confirmation, success state, wake handling for suspend/hibernate, and error dialogs if LightDM refuses.
- **Accessibility:** roving-tabindex radio groups, tight pin tab order (pinned/selected pins only), native dialogs, focus containment and `inert` greeter underneath overlays, live announcements, reduced-motion support, AA contrast.

---

## Project structure

```text
lightdm-webkit2-theme-lumen/
├── index.html          theme markup + icon/session sprite + inline SVG backdrop
├── styles.css          tokens, layout, components, responsive, motion
├── app.js              demo + live LightDM bridge, auth, power, TTY, pins
├── theme-config.js     favoriteUsers / favoriteSessions + host hook docs
├── index.theme         theme metadata
├── assets/fonts/       Bricolage Grotesque + Onest (WOFF2, self-hosted)
├── scripts/
│   ├── build-theme.mjs plain-file build into dist/ (inlines fonts)
│   └── install.sh      install theme + configure greeter/LightDM (safe, idempotent)
├── test.mjs            demo-mode Playwright checks (155)
├── test-live.mjs       live-mode checks with classic + web-greeter mocks (84)
├── PRODUCT.md / DESIGN.md
├── package.json
└── vite.config.js
```

---

## Verification

- `npm test` — **155/155** demo checks: layout, 10 accounts, pinning/expansion, 11 desktops, guest passwordless flow, validation, other-user flow, power dialogs/states, TTY focus trap, mobile, 1920×1080, reduced motion, keyboard-only flow.
- `npm run test:live` — **84/84** live checks using two mock LightDM implementations plus last-selection persistence checks:
  - classic `lightdm-webkit2-greeter`: delayed `window.lightdm`, global callbacks, `start_session_sync`, string layouts, classic config `[lumen]` favorites, hide_users/manual mode, guest auth, OTP multi-prompt, wrong password, failed session/power, suspend/hibernate/restart, capability filtering, host battery/TTY hooks.
  - `web-greeter`: async `GreeterReady`, Qt signal handlers, `start_session`, object layouts, `battery_data`.
  - last-selection memory: fresh fallback, update on user change, update on DE change, Other-user isolation, restore after greeter restart, invalid-user and removed-DE fallbacks; live success shows Starting <desktop>… with no handoff overlay.
- `npm run build` then tests against `dist/` over `file://` pass 84/84 live checks with zero page errors (fonts inlined → no file:// CORS failures).
- **Not yet verified on a real booted LightDM/WebKitGTK session in this environment** — only against faithful API mocks and `file://` loading in Chromium. Always keep a TTY open while testing on real hardware.

### Known limitations

- Stock classic `lightdm-webkit2-greeter` provides no battery data and no TTY-switch API; both stay hidden/hinted unless `window.lumenHost` or `battery_data` is supplied.
- User roles (`Owner`, `Administrator`) are demo-only; live user cards show `Account` / `Signed in`.
- `autologin_timer_expired` is accepted but there is no autologin countdown UI.
- Strings are English-only.
- Persisted pins and last-selection memory rely on greeter local storage; use `theme-config.js` for deterministic pin defaults. LightDM's `user-session` (currently `xfce`) is only the first-run fallback until a choice is remembered.
- Very old WebKitGTK builds may not support `@starting-style`, `backdrop-filter` or `inert`; content remains visible without the progressive entry animation and the dialog/power overlays still work, but test on your distro's WebKit version.

## Credits

- **Bricolage Grotesque** by Mathieu Triay — SIL Open Font License 1.1.
- **Onest** — SIL Open Font License 1.1.
- Icons, desktop glyphs and demo portraits are authored inline SVG for this project.
- API references: lightdm-webkit2-greeter 2.2.5 source (`Antergos/lightdm-webkit2-greeter` tag `2.2.5`), `web-greeter` bootstrap/bridge source, and the lightdm-webkit2-greeter man page.
