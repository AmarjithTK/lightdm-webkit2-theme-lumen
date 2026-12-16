<!-- impeccable:product-schema 1 -->
# Product

## Platform

web

## Stack

delegated: plain HTML, CSS, and vanilla JavaScript. Vite only runs the dev server; `npm run build` emits a plain file://-safe LightDM theme folder with classic scripts and WOFF2 fonts inlined as data URIs.

## Users

People signing in at a Linux LightDM greeter on a shared or personal workstation. They need to recognise their account instantly, pick the right desktop session (even when many are installed), sign in, and reach shutdown/restart without hunting through menus.

## Product Purpose

Lumen is a centered, daylight greeter concept. It puts everything that matters in one wide sheet in the middle of the screen — account cards, a desktop picker, password, primary action — and keeps only the essentials in the corners: `lumen.` wordmark and clock on the left, keyboard layout, battery (if real data is available) and power on the right. Success means a first-time viewer knows where to click within seconds, favourites stay reachable regardless of how many desktops are installed, and every visible control works.

## Positioning

A daylight, focused greeter: no dated greeting hero, no fake hardware controls that LightDM cannot deliver. The desktop picker is expandable and pinnable so a user with ten or more installed environments can keep their real favourite in the first row.

## Operating Context

- Prototype review happens in a browser at 1366×768 through 1920×1080 and responsive down to 320px.
- It is now both a browser demo and an installable LightDM WebKit2 greeter theme. In LightDM it detects classic `lightdm-webkit2-greeter` 2.2.x or `web-greeter`/`nody-greeter`, hides all demo chrome, and uses real users, sessions, layouts, authentication, PAM prompt/messages, power capabilities and optional battery/host hooks. It remembers the last chosen account + desktop (`lumen.lastSelection.v1`) as the default pair and, on successful sign-in, starts the session directly while showing "Starting <desktop>…" on the primary button instead of a dark handoff overlay. Verified on a real booted Arch/EndeavourOS LightDM + WebKit2GTK session as well as in browser mocks.
- No network required at runtime.

## Capabilities and Constraints

- Demo accounts (10): Amarjith (pinned owner), Dev, Guest (passwordless), Mira, Priya, Noah, Lena, Sam, Kai, Ada, plus an "Other user" username/password path. The account row shows 5 collapsed, expands to all 10, and supports pinning favorites first with persistence in `localStorage` (`lumen.pinnedUsers.v1`).
- Eleven demo desktops: GNOME 48, KDE Plasma 6.4, Hyprland 0.50, Sway 1.10, Xfce 4.20, COSMIC Epoch 1, Cinnamon 6.4, Budgie 10.9, MATE 1.28, LXQt 2.1, River 0.3.
- Desktop picker shows 5 tiles collapsed, expands to all 11, pins favourites first, and persists pins in `localStorage` for the prototype.
- Top bar has only features that make sense for a real greeter: clock/date, keyboard layout (LightDM native), battery (kept for a real UPower bridge; demo data now), and power (LightDM native: restart, shutdown, suspend, TTY preview). Bottom keyboard hints were removed; only a centered prototype note remains.
- Wi-Fi and audio controls were deliberately removed after checking LightDM capabilities: stock LightDM exposes neither; NetworkManager control needs polkit privileges the greeter does not have and audio belongs to the user session.
- Guest is a passwordless account: selecting it hides the password field, explains that no password is needed, and changes the CTA to “Start guest session”; submitting requires no password. Other accounts require a non-empty password, whitespace-only usernames are rejected and usernames are capped at 32 characters. Any valid submission shows a labelled session-handoff boundary; nothing is authenticated. Power actions are simulated. TTY is a mock console whose login always fails.
- Keyboard accessible, focus-contained overlays, `inert` background, AA contrast, reduced-motion respected.

## Brand Commitments

Working name `lumen.` (with coral period). Visual direction: a centered, shadcn-crisp light interface over an authored sunrise backdrop; huge improvements on the dark centred reference without copying it.

## Evidence on Hand

No real daemon, device data, account photos or backend connected. Names, desktop versions, network, battery figures, host strings and kernel version are illustrative demo content.

## Product Principles

1. Recognition before typing: each account is a visible card.
2. Centre the task. Remove decorative copy that does not help sign-in.
3. Pinned favourites always win over installed order and hidden overflow.
4. Only show controls the platform can honestly support; label anything simulated.
5. Confirm destructive actions; respect keyboard, focus and motion preferences.

## Accessibility & Inclusion

WCAG AA contrast for body text and controls, visible `:focus-visible` rings, roving-tabindex radio groups, tight pin tab order (pinned/selected only), native `<dialog>` with safe Cancel focus, focus containment and `inert` backgrounds, live announcements, reduced-motion mode.
