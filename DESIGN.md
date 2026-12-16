---
name: Lumen greeter
description: Centered daylight LightDM greeter — one wide paper sheet over a paper-cut sunrise, with pinnable, expandable desktop tiles.
colors:
  ink: "#17251f"
  ink-secondary: "#3e4e47"
  muted: "#5b6a63"
  placeholder: "#606e67"
  surface: "#fcf9f4"
  surface-raised: "#fffcf8"
  sunken: "#f2ede4"
  line: "#e3dbce"
  line-strong: "#bfb5a5"
  coral: "#e75b3a"
  coral-deep: "#b94325"
  coral-soft: "#fcebe3"
  danger: "#a43b23"
  danger-fill: "#b44328"
  cream: "#faf5ec"
  apricot: "#ffb17d"
  butter: "#ffe4a3"
  sky-top: "#b7d0ea"
  sky-base: "#fbf6ed"
  sky-warm: "#f3d3c1"
  sky-cool: "#d8bcd3"
  wave-plum: "#8b4e70"
  wave-apricot: "#ffad78"
  wave-coral: "#e75c3d"
  wave-teal: "#143a33"
  wave-teal-deep: "#0c2722"
  night-surface: "#0e1a16"
  power-surface: "#0c1613"
  tty-surface: "#050706"
  tty-text: "#dcdad1"
  session-gnome: "#ff9d73"
  session-plasma: "#7db9ff"
  session-hyprland: "#58d8cf"
  session-sway: "#94d88c"
  session-xfce: "#8fc0ff"
  session-cosmic: "#c3a7ff"
  session-cinnamon: "#f3b26a"
  session-budgie: "#6fd3ee"
  session-mate: "#7ed9a3"
  session-lxqt: "#c4d1db"
  session-river: "#7db9f0"
typography:
  display-lg:
    fontFamily: "Bricolage Grotesque, Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.65rem, 2.3vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  ui:
    fontFamily: "Onest, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  ui-label:
    fontFamily: "Onest, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  mono:
    fontFamily: "DejaVu Sans Mono, Liberation Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
rounded:
  xs: "6px"
  sm: "10px"
  tile: "13px"
  md: "14px"
  card: "16px"
  lg: "18px"
  dialog: "22px"
  sheet: "28px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "28px"
  gutter: "clamp(22px, 4.2vw, 72px)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    height: "54px"
    padding: "0 8px 0 20px"
  button-ghost:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 20px"
  button-danger:
    backgroundColor: "{colors.danger-fill}"
    textColor: "{colors.cream}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 20px"
  account-card:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.card}"
    height: "160px"
    width: "280px"
  account-card-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.card}"
    height: "160px"
    width: "280px"
  desktop-tile:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.tile}"
    height: "52px"
  desktop-tile-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.tile}"
    height: "52px"
  input:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.md}"
    height: "54px"
    padding: "0 8px 0 15px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "44px 48px 42px"
    width: "min(100%, 1240px)"
  popover:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.lg}"
    padding: "8px"
    width: "312px"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "24px"
    width: "min(440px, calc(100vw - 32px))"
  tool-pill:
    backgroundColor: "#fdf9f3"
    textColor: "{colors.ink}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.pill}"
    height: "38px"
    padding: "0 10px 0 12px"
  power-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    size: "38px"
---

## Overview

Lumen is now a **single centred composition**: a 1240px paper sheet over a huge sun, with pinnable account cards and desktop tiles, with quiet corners. The big greeting hero and host chip were removed — they were noise before sign-in. `Who's signing in?` is the only heading on the page and it is centered inside the sheet.

The memorable image is the luminous sun rising behind the wide paper sheet, with coloured ribbons flowing along the bottom. Everything else is disciplined shadcn-like craft: ink-black selections, warm hairlines, one coral accent, generous spacing and pin controls that make a long list of desktops manageable.

## Colors

Restrained strategy: warm neutral paper, pine-black ink, one living coral accent, plus the sunrise palette in the illustration only.

- **Ink `#17251f`** — primary text, selected cards/tiles, primary button, power button.
- **Surface `#fcf9f4` / raised `#fffcf8`** — sheet, popovers, dialog.
- **Sunken `#f2ede4`** — unselected cards, tiles, fields; hover warms to `#f6f2ea`.
- **Muted `#5b6a63`**, **placeholder `#606e67`** — ≥ 4.5:1 on paper/sunken surfaces.
- **Coral `#e75b3a`** — brand period, check discs, primary hover arrow. **Coral-deep `#b94325`** — focus rings, danger text, active pins on light tiles.
- **Apricot `#ffb17d`** — pinned pin when its tile is ink-selected, footer dot.
- **Danger `#a43b23` / `#b44328`** — validation and destructive confirmation.
- **Backdrop** — sky gradient (`#fbf6ed → #f9ecdf → #f3d3c1 → #d8bcd3`) with a sky-blue corner, a centred radial sun (`#fff5d6 → #ffc583 → #f37a55`) and four ribbons (plum, apricot, coral, deep teal). Ribbon colors never appear as chrome.
- **Session lights on ink** — GNOME `#ff9d73`, Plasma `#7db9ff`, Hyprland `#58d8cf`, Sway `#94d88c`, Xfce `#8fc0ff`, COSMIC `#c3a7ff`, Cinnamon `#f3b26a`, Budgie `#6fd3ee`, MATE `#7ed9a3`, LXQt `#c4d1db`, River `#7db9f0`.
- **Dark states** — session handoff `#0e1a16` + session glow; power `#0c1613`; TTY `#050706` with `#dcdad1`.

## Typography

- **Bricolage Grotesque**: sheet title `clamp(1.65rem, 2.3vw, 2rem)` / 600 / `-.03em`; dialog titles `1.45rem`, handoff title up to `4.6rem`, power title up to `2.8rem`, battery numeral `2.45rem`, `lumen.` wordmark `1.5rem` / 700. No longer used for a hero greeting.
- **Onest**: everything functional — card names 16px/600, metadata 12.5px/450, labels 13px/600, desktop tiles 13px/600, fields 15px/450, primary button 15.5px/600, footer/clock 12.5–13px, popover body 13.5–14px. Tabular numerals for clock, volume-like meta and battery.
- **System monospace** only inside the TTY.

## Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│ [mark] lumen. | 14:10 Wednesday, 16 December      ( ⌨ US  🔋 92%  ⏻ ) │
│                                                                      │
│              ╭─────────────── sun rising behind ───────────────╮     │
│              │        ┌──────────────────────────────────┐     │     │
│              │        │        Who's signing in?         │     │     │
│              │        │ [Amarjith] [Dev] [Guest] [Mira]  │     │     │
│              │        │            ( Other user )        │     │     │
│              │        │ Desktop          GNOME 48 · Wayland│    │     │
│              │        │ [GNOME📌][Hyprland📌][Plasma][Sway][Xfce]│ │
│              │        │           Show all 11 desktops   │     │     │
│              │        │ Password [                    ]  │     │     │
│              │        │ [ Sign in as Amarjith        → ] │     │     │
│              │        └──────────────────────────────────┘     │     │
│              ╰─────────────────────────────────────────────────╯     │
│  kbd hints                                    prototype note         │
└──────────────────────────────────────────────────────────────────────┘
```

- `.page` max 1920px, gutter `clamp(22px, 4.2vw, 72px)`, flex column min-height 100dvh.
- Top bar: left = brand + clock/date separated by a hairline; right = frosted tool pill bar (keyboard layout, battery, divider, circular power).
- Stage: flex centred. Sheet `min(100%, 1240px)`, padding `44px 48px 42px`, radius 34px. Short windows step down through two roomy vertical rhythms (≤920px tall: 38/40/34 padding, 156px cards; ≤800px tall: 26/34/24 padding, 124px cards) so the sheet stays broad, tall and uncramped.
- Accounts: flex-wrap centred, five cards per row on desktop (`flex: 0 1 calc((100% - 64px) / 5)`, 160px tall; 156px at 1440×900, 124px at 1366×768, 118px mobile 2-up). Five are visible collapsed; **Show all 10 accounts** reveals the rest in rows of five. Each `.user-card-wrap` holds a radio button plus a top-right pin control (pinned/selected pins are tabbable); the coral selected check sits top-left. Pinned accounts come first and survive reload via `lumen.pinnedUsers.v1`. Other user and the account expand control share a centred action row beneath at 40px height.
- Desktop grid: 5 equal columns, 9px gap, wrapper tiles 52px tall with a select button and a 32px pin button. More button centered below (32px).
- Compact desktop mode (`min-width: 901px and max-height: 820px`): sheet padding 22/28/21, title 1.65rem, cards 101px, tiles 47px, fields 50px, submit 50px. Collapsed sheet fits 1366×768 with room to spare; expanded fits comfortably at 1440×900.
- ≤ 900px: gutter 24px, sheet full width, desktop grid 3 columns (last odd tile spans the row).
- ≤ 640px: gutter 14px; clock date hides; tool labels hide (36px icon buttons); user cards 2-up (108px); desktop grid 2 columns; sheet padding 20/16/18; footer hints hide, demo note centres.
- ≤ 360px: tighter tile padding/gaps and pin width 26px.

## Elevation & Depth

- **Sheet**: white inner border + `0 0 0 1px rgba(23,37,31,.085)` hairline + `0 34px 72px -34px rgba(92,44,24,.5)` + `0 12px 26px -18px rgba(92,44,24,.24)` + top inset highlight; backdrop blur 22px lets the sun gently bleed through.
- **Popovers**: `#fffcf8`, hairline border, `0 34px 64px -30px` + `0 10px 22px -14px`; enter with 6px rise and .975 scale.
- **Selected account card**: ink border doubled with inset ring + compact shadow. Hover lifts 1px.
- **Selected desktop tile**: ink fill + session-colored glyph, compact shadow; the pin turns apricot.
- **Dialog**: native modal with blurred dark backdrop; panel enters from 10px below and .97 scale.
- **Sun**: the only chromatic halo — illustration, not interface elevation.
- **Focus**: 2.5px coral-deep outline, 2px offset (3px on cards, primary button); dark surfaces use `#ffc29f`.

## Shapes

- Radii: tiles 13px, fields/buttons 14px, account cards 16px, popovers 18px, dialog 22px, sheet 28px, pills 999px.
- Avatars are rounded squares: 48px/14px on cards, 44px/13px mobile, 92px/26px in handoff. Flat original vector portraits, no photos.
- Session glyphs use a 24px grid, 1.75 stroke with filled marks where needed. New glyphs: COSMIC orbit, Cinnamon spiral, Budgie bird, MATE M-square, LXQt Q-square, River waves.
- No gradient text, no hard offset shadows, no one-sided accent bars, no decorative grids or noise texture.

## Components

- **Account card** (`role=radio`): vertical avatar/name/role, top-right coral check disc. Selected white paper + ink ring. Click selects and focuses password; keyboard keeps focus on the card. Roving tabindex.
- **Other user pill**: dashed border, user-plus icon; switches to a 420px-centred username form with a subtle **Back to accounts** text button. No header button in the sheet.
- **Desktop tile**: wrapper contains `.session-select` (`role=radio`) and a sibling `.pin-btn`. Unpinned pins rest at 55% opacity and appear on hover/focus. Pin buttons are tabbable only when pinned or when their tile is selected, keeping Tab tight. Icons use the tile's off-color when unselected and bright on-color on ink.
- **Show all / Show fewer**: 32px ghost text button with chevron; hidden when all desktops already fit or everything is pinned. Selected desktop is guaranteed visible when collapsed (swaps into the last slot if needed).
- **Fields**: 54px, sunken fill, transparent 1.5px border → ink + 3px soft coral ring on focus. Invalid: danger border, blush fill, `.34s` nudge, inline error; typing clears it.
- **Primary button**: ink, full width, label left, 38px arrow tile right; hover coral arrow tile and 2px arrow nudge; disabled arrow pulses while signing in.
- **Tool pill bar**: layout and battery pills + circular power button; active trigger flips to ink/cream. Keyboard layout popover lists six layouts with 28px code badges; battery popover shows 92% demo, meter and facts.
- **Power menu / confirmation dialog / session handoff / power screen / TTY**: carried over from the first build; menu has Restart, Shut down, Suspend, Switch to TTY; dialog icon sits inline beside the title; handoff and power screens trap Tab; TTY keeps full console styling and an exit button.

## Live LightDM mode

When `window.lightdm` is detected (classic or web-greeter), Lumen keeps the exact same visual world and swaps only its data and side effects: the footer demo note and prototype boundary copy disappear, real user images replace demo portraits (an initials-SVG fallback sits underneath every photo), live sessions map to the closest session light `data-session="<glyph>"` (or the neutral `generic` slate), and the top bar shows only what LightDM can honestly provide. Battery hides unless `battery_data` or `window.lumenHost.battery` exists; LightDM has no layouts → the layout pill hides; unsupported power capabilities are removed from the menu. Destructive states stay identical; a live start-session or power failure opens the neutral info dialog (same panel, sunken info icon) rather than a demo error. Live sign-in stays on the greeter and shows **Starting <desktop>…** on the primary button while LightDM hands over — there is no dark welcome overlay to flash before the desktop loads. The last account + DE pair is remembered (`lumen.lastSelection.v1`) and preselected next time unless changed or invalid.

## Do's and Don'ts

- **Do** keep the centred sheet, the corner-only chrome and the sun-behind-paper image. Add new greeter features inside this composition, not as side panels or hero sections.
- **Do** keep pinned favourites first in every state; when implementing with real config, read `favorite_sessions` and preserve user order.
- **Do** keep labels on simulated behaviour until wired to LightDM/UPower/helper.
- **Do** keep Wi-Fi and audio out unless a real, privileged backend exists; use keyboard layout, battery (conditional) and power in the top bar.
- **Don't** reintroduce a big greeting, lede, host chip or “greeter” tag in the top-left.
- **Don't** let demo-only notes, mock TTY, battery mock or “any password works” leak into live mode; hide them behind the runtime flag.
- **Don't** add a second accent, gradient text, glass on cards, neon glows, nested cards, uppercase kicker labels or icon-tile-above-heading blocks.
- **Don't** replace SVG icons with emoji, or remove focus trapping, `inert`, reduced-motion handling or the AA color pairs.
