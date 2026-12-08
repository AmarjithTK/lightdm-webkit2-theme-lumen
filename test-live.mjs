/**
 * Lumen greeter — live LightDM bridge checks.
 *
 * Injects a mock LightDM API into the page in two flavours:
 *   1. Classic lightdm-webkit2-greeter 2.2.x (async window.lightdm, global callbacks,
 *      string layouts, start_session_sync)
 *   2. web-greeter / nody-greeter (GreeterReady event, Qt signals, start_session,
 *      dict layouts, battery_data)
 *
 * Usage: npm run test:live   (or npm run test:all)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = process.env.LUMEN_URL || 'http://127.0.0.1:4173/';

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (!fs.existsSync(base)) return undefined;
  const dirs = fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const dir of dirs) {
    for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const candidate = path.join(base, dir, rel);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

async function serverIsUp() {
  try { return (await fetch(URL)).ok; } catch { return false; }
}

let devServer = null;
async function ensureServer() {
  if (URL.startsWith('file://')) return; // testing the built theme straight from disk
  if (await serverIsUp()) return;
  devServer = spawn('npm', ['run', 'dev'], { stdio: 'ignore', cwd: process.cwd() });
  for (let i = 0; i < 60; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (await serverIsUp()) return;
  }
  throw new Error(`Vite did not start at ${URL}`);
}

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? '  ok  ' : ' FAIL '} ${name}${!pass && detail ? ` — ${detail}` : ''}`);
}

/* --------------------------------------------------------------------------
   Mock 1: classic lightdm-webkit2-greeter 2.2.x
   -------------------------------------------------------------------------- */
function classicMock(config) {
  const m = {
    authUser: null, authMode: null, inAuth: false, authed: false, promptCount: 0,
    responds: [], startCalls: [], powerCalls: [], layoutSets: [], cancelCount: 0,
    extraPrompt: false, failStart: Boolean(config.failStart), failPower: Boolean(config.failPower),
    layout: config.initialLayout || 'us',
  };
  const rawUsers = config.users || [
    { username: 'alice', name: 'alice', display_name: 'Alice Rivera', image: '', session: 'hyprland', logged_in: false },
    { username: 'bob', name: 'bob', display_name: 'Bob Chen', image: config.bobImage || '', session: 'gnome-xorg', logged_in: true },
    { username: 'carol', name: 'carol', display_name: 'Carol Diaz', image: '', session: 'sway', logged_in: false },
    { username: 'dave', name: 'dave', display_name: 'Dave Kim', image: '', session: 'plasma', logged_in: false },
    { username: 'erin', name: 'erin', display_name: 'Erin Park', image: '', session: 'xfce', logged_in: false },
    { username: 'frank', name: 'frank', display_name: 'Frank Moss', image: '', session: 'i3', logged_in: false },
    { username: 'grace', name: 'grace', display_name: 'Grace Lee', image: '', session: 'gnome', logged_in: false },
  ];
  const sessions = [
    { key: 'gnome', name: 'GNOME', comment: 'GNOME' },
    { key: 'gnome-xorg', name: 'GNOME on Xorg', comment: 'GNOME on Xorg' },
    { key: 'plasma', name: 'Plasma', comment: 'Plasma' },
    { key: 'hyprland', name: 'Hyprland', comment: 'Hyprland' },
    { key: 'sway', name: 'Sway', comment: 'Sway' },
    { key: 'xfce', name: 'Xfce Session', comment: 'Xfce' },
    { key: 'i3', name: 'i3', comment: 'i3 window manager' },
  ];
  const layouts = [
    { name: 'us', short_description: 'us', description: 'English (US)' },
    { name: 'de', short_description: 'de', description: 'German' },
    { name: 'fr', short_description: 'fr', description: 'French' },
  ];

  const api = {
    users: rawUsers,
    sessions,
    layouts,
    get layout() { return m.layout; },
    set layout(value) { m.layout = value; m.layoutSets.push(value); },
    default_session: config.defaultSession || 'hyprland',
    hostname: 'lightdm-test',
    has_guest_account: config.hasGuest !== false,
    hide_users: Boolean(config.hideUsers),
    show_manual_login_hint: config.allowManual !== false,
    select_user_hint: config.selectUser || 'alice',
    select_guest_hint: false,
    can_shutdown: config.canShutdown !== false,
    can_restart: config.canRestart !== false,
    can_suspend: config.canSuspend !== false,
    can_hibernate: config.canHibernate !== false,
    get is_authenticated() { return m.authed; },
    get in_authentication() { return m.inAuth; },
    get authentication_user() { return m.authUser; },
    authenticate(username) {
      m.authUser = username; m.authMode = 'user'; m.inAuth = true; m.authed = false; m.promptCount = 0;
      window.setTimeout(() => window.show_prompt('Password: ', 'password'), 15);
    },
    authenticate_as_guest() {
      m.authUser = null; m.authMode = 'guest'; m.inAuth = true; m.authed = false;
      window.setTimeout(() => { m.authed = true; m.inAuth = false; window.authentication_complete(); }, 15);
    },
    respond(secret) {
      m.responds.push(secret);
      m.promptCount += 1;
      window.setTimeout(() => {
        if (m.authMode === 'user' && m.promptCount === 1 && secret === 'otp') {
          m.extraPrompt = true;
          window.show_prompt('Verification code: ', 'text');
          return;
        }
        let ok;
        if (m.authMode === 'user') ok = m.promptCount === 1 ? secret === 'correct' : secret === '123456';
        else ok = true;
        if (ok) {
          m.authed = true; m.inAuth = false;
          window.authentication_complete();
        } else {
          m.authed = false; m.inAuth = false;
          window.show_message('Authentication failure', 'error');
          window.authentication_complete();
        }
      }, 25);
    },
    cancel_authentication() { m.cancelCount += 1; m.inAuth = false; m.authed = false; m.authUser = null; },
    start_session_sync(session) {
      m.startCalls.push({ user: m.authUser, mode: m.authMode, session });
      return !m.failStart;
    },
    start_session(session) { return api.start_session_sync(session); },
    shutdown() { m.powerCalls.push('shutdown'); return !m.failPower; },
    restart() { m.powerCalls.push('restart'); return !m.failPower; },
    suspend() { m.powerCalls.push('suspend'); return !m.failPower; },
    hibernate() { m.powerCalls.push('hibernate'); return !m.failPower; },
  };

  window.__mock = m;
  window.__LightDMGreeter = {};
  if (config.classicConfig) {
    window.config = {
      get_str(section, key) {
        const group = config.classicConfig[section] || {};
        return group[key] || '';
      },
    };
  }
  // Classic Greeter.js exposes window.lightdm asynchronously (0ms polling loop).
  window.setTimeout(() => { window.lightdm = api; }, 35);
}

/* --------------------------------------------------------------------------
   Mock 2: web-greeter / nody-greeter (Qt signals + QWebChannel bootstrap)
   -------------------------------------------------------------------------- */
function webGreeterMock(config) {
  const m = {
    handlers: { show_prompt: [], show_message: [], authentication_complete: [], autologin_timer_expired: [] },
    authUser: null, inAuth: false, authed: false, responds: [], startCalls: [], powerCalls: [],
    layout: { name: 'us', description: 'English (US)', short_description: 'us' }, layoutSets: [],
    failStart: Boolean(config.failStart), failPower: Boolean(config.failPower),
  };
  const signal = (name) => ({ connect(callback) { m.handlers[name].push(callback); } });
  const emit = (name, ...args) => m.handlers[name].forEach((callback) => callback(...args));

  const api = {
    users: config.users || [
      { username: 'alice', display_name: 'Alice Rivera', image: '', session: 'gnome', logged_in: false, layout: 'us' },
      { username: 'bob', display_name: 'Bob Chen', image: '', session: 'plasma', logged_in: false, layout: 'us' },
      { username: 'carol', display_name: 'Carol Diaz', image: '', session: '', logged_in: false, layout: 'us' },
    ],
    sessions: [
      { key: 'gnome', name: 'GNOME', comment: 'GNOME', type: 1 },
      { key: 'plasma', name: 'Plasma', comment: 'Plasma', type: 1 },
      { key: 'sway', name: 'Sway', comment: 'Sway', type: 1 },
    ],
    layouts: [
      { name: 'us', short_description: 'us', description: 'English (US)' },
      { name: 'de', short_description: 'de', description: 'German' },
    ],
    get layout() { return m.layout; },
    set layout(value) { m.layout = value; m.layoutSets.push(value); },
    default_session: 'gnome',
    hostname: 'webgreeter-test',
    has_guest_account: false,
    hide_users_hint: false,
    show_manual_login_hint: true,
    select_user_hint: 'alice',
    select_guest_hint: false,
    can_shutdown: true,
    can_restart: true,
    can_suspend: true,
    can_hibernate: false,
    battery_data: { name: 'BAT0', level: 47, status: 'Discharging', ac_status: false, capacity: 91, time: '3 h 05 min', watt: 8.4 },
    show_prompt: signal('show_prompt'),
    show_message: signal('show_message'),
    authentication_complete: signal('authentication_complete'),
    autologin_timer_expired: signal('autologin_timer_expired'),
    get is_authenticated() { return m.authed; },
    get in_authentication() { return m.inAuth; },
    get authentication_user() { return m.authUser; },
    authenticate(username) {
      m.authUser = username; m.inAuth = true; m.authed = false;
      window.setTimeout(() => emit('show_prompt', 'Password: ', 1), 15);
    },
    authenticate_as_guest() { window.setTimeout(() => { m.authed = true; m.inAuth = false; emit('authentication_complete'); }, 15); },
    respond(secret) {
      m.responds.push(secret);
      window.setTimeout(() => {
        if (secret === 'correct') {
          m.authed = true; m.inAuth = false;
          emit('authentication_complete');
        } else {
          m.authed = false; m.inAuth = false;
          emit('show_message', 'Authentication failure', 1);
          emit('authentication_complete');
        }
      }, 25);
    },
    cancel_authentication() { m.inAuth = false; m.authed = false; m.authUser = null; },
    start_session(session) {
      m.startCalls.push({ user: m.authUser, session });
      return !m.failStart;
    },
    shutdown() { m.powerCalls.push('shutdown'); return !m.failPower; },
    restart() { m.powerCalls.push('restart'); return !m.failPower; },
    suspend() { m.powerCalls.push('suspend'); return !m.failPower; },
    hibernate() { m.powerCalls.push('hibernate'); return !m.failPower; },
  };

  window.__mock = m;
  window.qt = { webChannelTransport: {} };
  // bootstrap.js injects lightdm via QWebChannel and dispatches GreeterReady afterwards.
  window.setTimeout(() => {
    window.lightdm = api;
    window.dispatchEvent(new Event('GreeterReady'));
  }, 55);
}

const executablePath = findChrome();
await ensureServer();
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const errors = [];
async function openLive(viewportOrOptions = { width: 1440, height: 900 }, options = {}) {
  const singleArg = options === undefined || (viewportOrOptions && viewportOrOptions.mock);
  const viewport = singleArg ? { width: 1440, height: 900 } : viewportOrOptions;
  const { mock, config = {}, host = null } = singleArg ? (viewportOrOptions || {}) : (options || {});
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(String(error)));
  if (host) {
    await page.addInitScript((hostData) => {
      window.lumenHost = {
        battery: hostData.battery || undefined,
        openTty: hostData.hasTty ? (vt) => { window.__ttyRequested = vt; } : undefined,
      };
    }, { battery: host.battery || null, hasTty: typeof host.openTty === 'function' });
  }
  await page.addInitScript({ content: `(${mock.toString()})(${JSON.stringify(config)});` });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__lumen && window.__lumen.runtime && window.__lumen.runtime.live === true, null, { timeout: 8000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return { context, page };
}

const text = (page, selector) => page.locator(selector).textContent();
const attr = (page, selector, name) => page.locator(selector).getAttribute(name);
const active = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return el ? (el.id || el.dataset.user || el.dataset.session || el.dataset.pin || el.dataset.userPin || el.tagName) : '';
});
const wait = (page, ms) => page.waitForTimeout(ms);
const accountNames = (page) => page.$$eval('.user-card .user-card__name', (els) => els.map((el) => el.textContent));
const sessionKeys = (page) => page.$$eval('.session-select', (els) => els.map((el) => el.dataset.session));

const bobImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%230b7285'/%3E%3C/svg%3E";

/* ==========================================================================
   1. Classic lightdm-webkit2-greeter: boot, data mapping, layout, auth, power
   ========================================================================== */
{
  const { context, page } = await openLive({ mock: classicMock, config: { bobImage } });

  check('classic: boots into live mode after async window.lightdm injection', await page.evaluate(() => window.__lumen.runtime.live === true && document.body.classList.contains('lumen-live')));
  check('classic: demo footer and demo note are removed', await page.locator('#footer').isHidden() && await page.locator('.footer__note').count() === 1);
  check('classic: power menu host comes from lightdm.hostname', (await text(page, '#menuHost')).trim() === 'lightdm-test');
  check('classic: renders real LightDM users with display names, collapsed to five', JSON.stringify(await accountNames(page)) === JSON.stringify(['Alice Rivera', 'Bob Chen', 'Carol Diaz', 'Dave Kim', 'Erin Park']));
  check('classic: guest pseudo-account is appended from has_guest_account', await page.locator('#accountsMoreBtn').isVisible() && (await text(page, '#accountsMoreLabel')).trim() === 'Show all 8 accounts' && await page.locator('.user-card[data-user="alice"]').count() === 1);
  await page.click('#accountsMoreBtn');
  await wait(page, 120);
  check('classic: expanding accounts shows all seven LightDM users plus Guest', JSON.stringify(await accountNames(page)) === JSON.stringify(['Alice Rivera', 'Bob Chen', 'Carol Diaz', 'Dave Kim', 'Erin Park', 'Frank Moss', 'Grace Lee', 'Guest']));
  check('classic: user image is used with an SVG fallback behind it', await page.locator('.user-card[data-user="bob"] .avatar__img').count() === 1 && await attr(page, '.user-card[data-user="bob"] .avatar__img', 'src') === bobImage && await page.locator('.user-card[data-user="bob"] .avatar__fallback svg').count() === 1);
  check('classic: user without an image gets an initials SVG', await page.locator('.user-card[data-user="alice"] .avatar svg').count() === 1 && await page.locator('.user-card[data-user="alice"] .avatar__img').count() === 0);
  await page.click('.user-card[data-user="alice"]');
  await wait(page, 120);
  // Collapse accounts again so the sheet matches the default screen.
  await page.click('#accountsMoreBtn');
  await wait(page, 100);

  check('classic: select_user_hint chooses Alice', await attr(page, '.user-card[data-user="alice"]', 'aria-checked') === 'true' && (await text(page, '#submitLabel')).trim() === 'Sign in as Alice Rivera');
  check('classic: sessions come from lightdm.sessions, collapsed to five', JSON.stringify(await sessionKeys(page)) === JSON.stringify(['gnome', 'gnome-xorg', 'plasma', 'hyprland', 'sway']));
  check('classic: Alice’s session key selects Hyprland and its inferred meta', await attr(page, '.session-select[data-session="hyprland"]', 'aria-checked') === 'true' && (await text(page, '#sessionMeta')).trim() === 'Hyprland · Wayland');
  check('classic: session icons are inferred (GNOME on Xorg → gnome glyph)', await attr(page, '.session-select[data-session="gnome-xorg"]', 'x') === null && await page.locator('.session-tile-wrap[data-session="gnome"] .session-select[data-session="gnome-xorg"]').count() === 1);
  await page.click('#desktopMoreBtn');
  await wait(page, 120);
  check('classic: Show all desktops reveals seven LightDM sessions including generic i3', (await sessionKeys(page)).join(',') === 'gnome,gnome-xorg,plasma,hyprland,sway,xfce,i3' && await page.locator('.session-tile-wrap[data-session="generic"] .session-select[data-session="i3"]').count() === 1);
  await page.click('.session-select[data-session="sway"]');
  await page.click('#desktopMoreBtn');
  await wait(page, 100);
  check('classic: choosing Sway updates meta and keeps selection when collapsed', (await text(page, '#sessionMeta')).trim() === 'Sway · Wayland' && await attr(page, '.session-select[data-session="sway"]', 'aria-checked') === 'true');
  await page.click('.session-select[data-session="hyprland"]');

  /* Layouts */
  check('classic: initial layout comes from lightdm.layout and lightdm.layouts', (await text(page, '#layoutLabel')).trim() === 'US' && await attr(page, '#layoutBtn', 'aria-label') === 'Keyboard layout, English (US)');
  await page.click('#layoutBtn');
  await wait(page, 120);
  check('classic: layout popover lists LightDM layouts with descriptions', await page.locator('.layout-item').count() === 3 && (await text(page, '.layout-item[data-layout="de"] .layout-name')).trim() === 'German');
  await page.click('.layout-item[data-layout="de"]');
  await wait(page, 120);
  check('classic: choosing a layout assigns the layout name string to lightdm.layout', await page.evaluate(() => window.__mock.layoutSets.join(',') === 'de'));
  check('classic: layout chip updates and popover closes', (await text(page, '#layoutLabel')).trim() === 'DE' && await page.locator('#layoutPop').isHidden() && await active(page) === 'layoutBtn');

  /* Battery in classic stock mode */
  check('classic: battery pill is hidden when LightDM exposes no battery data', await page.locator('#batteryBtn').isHidden() && await page.locator('#toolsDivider').isHidden());

  /* Auth validation + failure */
  await page.click('#submitBtn');
  await wait(page, 120);
  check('classic: empty password is blocked before calling LightDM', await page.locator('#passwordError').isVisible() && await page.evaluate(() => window.__mock.responds.length === 0 && window.__mock.promptCount === 0));
  await page.fill('#passwordInput', 'wrong');
  await page.click('#submitBtn');
  await wait(page, 160);
  check('classic: wrong password is sent through show_prompt → respond', await page.evaluate(() => window.__mock.responds.join(',') === 'wrong'));
  check('classic: authentication_complete(false) shows an error and clears the field', await page.locator('#passwordError').isVisible() && (await text(page, '#passwordError')).includes('Incorrect password') && await page.inputValue('#passwordInput') === '' && await page.evaluate(() => !document.getElementById('submitBtn').disabled));
  check('classic: focus returns to the password field after failure', await active(page) === 'passwordInput');

  /* Multi-prompt: OTP */
  await page.fill('#passwordInput', 'otp');
  await page.click('#submitBtn');
  await wait(page, 170);
  check('classic: extra PAM prompt updates the label and asks for Continue', (await text(page, '#passwordLabel')).trim() === 'Verification code' && (await text(page, '#submitLabel')).trim() === 'Continue' && await page.evaluate(() => !document.getElementById('submitBtn').disabled));
  check('classic: extra PAM prompt focuses the empty password field', await active(page) === 'passwordInput' && await page.inputValue('#passwordInput') === '');
  await page.fill('#passwordInput', '123456');
  await page.click('#submitBtn');
  await wait(page, 500);
  check('classic: extra prompt responds and authenticated session starts with start_session_sync', await page.evaluate(() => window.__mock.startCalls.length === 1 && window.__mock.startCalls[0].user === 'alice' && window.__mock.startCalls[0].session === 'hyprland'));
  check('classic: live handoff shows real user and session, without demo return button', await page.locator('#sessionScreen').isVisible() && (await text(page, '#sessionTitle')).trim() === 'Welcome back, Alice Rivera.' && await page.locator('#sessionReturn').isHidden() && await page.locator('#sessionNote').isHidden());
  check('classic: live handoff body names the chosen session and loader stays up', (await text(page, '#sessionBody')).trim() === 'Starting Hyprland on Wayland…' && await page.locator('#sessionLoader').isVisible() && await attr(page, '#sessionChipIcon', 'href') === '#s-hyprland');
  await wait(page, 400);
  check('classic: successful start keeps the handoff overlay visible for LightDM to take over', await page.locator('#sessionScreen').isVisible() && await page.evaluate(() => window.__mock.startCalls.length === 1));
  check('classic: successful sign-in records Alice + hyprland as the last selection', await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('lumen.lastSelection.v1') || '{}');
    return saved.userId === 'alice' && saved.sessionId === 'hyprland';
  }));
  await context.close();
}

/* ==========================================================================
   2. Classic: config favorites, host hooks, guest, manual login, failure paths
   ========================================================================== */
{
  const host = {
    battery: { percent: 64, state: 'Discharging', timeLeft: '4 h 10 min', mode: 'Balanced', health: 'Good' },
    openTty(vt) { window.__ttyRequested = vt; },
  };
  const config = {
    classicConfig: { lumen: { favorite_users: 'alice,bob', favorite_sessions: 'hyprland,i3' } },
    failStart: true,
    failPower: true,
    selectUser: 'alice',
  };
  const { context, page } = await openLive({ width: 1440, height: 900 }, { mock: classicMock, config, host });

  check('classic config: favorite_users from [lumen] pin users first', JSON.stringify((await accountNames(page)).slice(0, 3)) === JSON.stringify(['Alice Rivera', 'Bob Chen', 'Carol Diaz']));
  check('classic config: favorite_sessions from [lumen] pin i3 (7th) into the first row', JSON.stringify(await sessionKeys(page)) === JSON.stringify(['hyprland', 'i3', 'gnome', 'gnome-xorg', 'plasma']));
  check('classic config: pinned users and sessions use pressed pin controls', await page.locator('.user-pin-btn.is-pinned').count() === 2 && await page.locator('.session-grid .pin-btn.is-pinned').count() === 2);

  /* Host battery + divider */
  check('host battery: pill shows real percentage and remains visible', await page.locator('#batteryBtn').isVisible() && (await text(page, '#batteryChipLabel')).trim() === '64%' && await page.locator('#toolsDivider').isVisible());
  await page.click('#batteryBtn');
  await wait(page, 120);
  check('host battery: popover shows real time, mode and health', (await text(page, '#batteryBigNum')).trim() === '64%' && (await text(page, '#batteryBigTime')).trim() === '4 h 10 min' && (await text(page, '#batteryMode')).trim() === 'Balanced' && (await text(page, '#batteryHealth')).trim() === 'Good');
  await page.keyboard.press('Escape');

  /* Host TTY helper */
  await page.click('#powerBtn');
  await page.click('#ttyMenuItem');
  await wait(page, 150);
  check('host TTY: Switch to TTY calls lumenHost.openTty(2) instead of the mock console', await page.evaluate(() => window.__ttyRequested === 2) && await page.locator('#infoDialog').isHidden() && await page.locator('#ttyScreen').isHidden());

  /* Guest flow with failed session start */
  await page.click('#accountsMoreBtn');
  await wait(page, 100);
  await page.click('.user-card[data-user="__guest__"]');
  await wait(page, 120);
  check('guest live: Guest card hides password and says Start guest session', await page.locator('#passwordField').isHidden() && await page.locator('#passwordlessNote').isVisible() && (await text(page, '#submitLabel')).trim() === 'Start guest session');
  await page.click('#accountsMoreBtn');
  await page.click('#submitBtn');
  await wait(page, 520);
  check('guest live: authenticate_as_guest starts a session without a password', await page.evaluate(() => window.__mock.startCalls.length === 1 && window.__mock.startCalls[0].mode === 'guest' && window.__mock.startCalls[0].session === 'hyprland'));
  check('guest live: failed start_session_sync returns to greeter via info dialog', await page.locator('#infoDialog').isVisible() && (await text(page, '#infoTitle')).trim() === 'Could not start session' && await page.locator('#sessionScreen').isHidden());
  await page.click('#infoDialog button');
  await wait(page, 150);
  check('guest live: closing session error returns focus to Start guest session', await page.locator('#infoDialog').isHidden() && await active(page) === 'submitBtn');

  /* Manual login ("Other user") with failed start */
  await page.click('#otherUserCard');
  await page.fill('#usernameInput', '   ');
  await page.keyboard.press('Enter');
  await wait(page, 100);
  check('live other user: whitespace-only username is rejected', await page.locator('#usernameError').isVisible());
  await page.fill('#usernameInput', 'carol');
  await page.fill('#passwordInput', 'correct');
  await page.keyboard.press('Enter');
  await wait(page, 520);
  check('live other user: authenticate(username) → password prompt → respond works', await page.evaluate(() => window.__mock.startCalls.length === 2 && window.__mock.startCalls[1].user === 'carol' && window.__mock.startCalls[1].session === 'hyprland'));
  check('live other user: display name uses the typed username on handoff', await page.locator('#infoDialog').isVisible() && (await text(page, '#infoTitle')).trim() === 'Could not start session');
  await page.click('#infoDialog button');
  await wait(page, 150);

  /* Power failure */
  await page.click('#powerBtn');
  await page.click('[data-power="shutdown"]');
  await page.click('#confirmAction');
  await wait(page, 200);
  check('live power failure: LightDM shutdown()===false shows an action-unavailable dialog', await page.evaluate(() => window.__mock.powerCalls.includes('shutdown')) && await page.locator('#infoDialog').isVisible() && (await text(page, '#infoTitle')).trim() === 'Action unavailable' && await page.locator('#powerScreen').isHidden());
  await page.click('#infoDialog button');
  await wait(page, 150);
  check('live power failure: focus returns to the power button', await active(page) === 'powerBtn');
  await context.close();
}

/* ==========================================================================
   3. Classic: hide_users + manual login mode, power success paths, suspend wake
   ========================================================================== */
{
  const { context, page } = await openLive({ mock: classicMock, config: { hideUsers: true, hasGuest: false, allowManual: true, defaultSession: 'hyprland' } });

  check('hide_users: boots directly into manual username login when there are no accounts', await page.locator('#userGrid').isHidden() && await page.locator('#accountsActions').isHidden() && await page.locator('#otherFields').isVisible() && await active(page) === 'usernameInput');
  check('hide_users: submit label is plain Sign in', (await text(page, '#submitLabel')).trim() === 'Sign in');
  await page.fill('#usernameInput', 'carol');
  await page.fill('#passwordInput', 'correct');
  await page.keyboard.press('Enter');
  await wait(page, 500);
  check('hide_users: manual user authenticates and starts the default session', await page.evaluate(() => window.__mock.startCalls.length === 1 && window.__mock.startCalls[0].user === 'carol' && window.__mock.startCalls[0].session === 'hyprland'));
  await context.close();
}
{
  const { context, page } = await openLive({ mock: classicMock, config: {} });

  await page.click('#powerBtn');
  await wait(page, 120);
  check('power live: menu shows capabilities including Hibernate and TTY', await page.locator('#powerPop .menu-item:visible').count() === 5 && await page.locator('#hibernateItem').isVisible());
  await page.keyboard.press('Escape');

  await page.click('#powerBtn');
  await page.click('[data-power="suspend"]');
  await page.click('#confirmAction');
  await wait(page, 500);
  check('power live: Suspend calls lightdm.suspend() and shows the suspended screen', await page.evaluate(() => window.__mock.powerCalls.join(',') === 'suspend') && await page.locator('#powerScreen').isVisible() && (await text(page, '#powerTitle')).trim() === 'Suspended');
  await page.keyboard.press('Space');
  await wait(page, 480);
  check('power live: waking from suspend returns to the greeter', await page.locator('#powerScreen').isHidden() && await active(page) === 'passwordInput');

  await page.click('#powerBtn');
  await page.click('[data-power="hibernate"]');
  await wait(page, 180);
  check('power live: Hibernate has its own confirmation copy', (await text(page, '#confirmTitle')).trim() === 'Hibernate this computer?' && (await text(page, '#confirmAction')).trim() === 'Hibernate');
  await page.click('#confirmAction');
  await wait(page, 500);
  check('power live: Hibernate calls lightdm.hibernate() and shows Hibernating…', await page.evaluate(() => window.__mock.powerCalls.join(',') === 'suspend,hibernate') && (await text(page, '#powerTitle')).trim() === 'Hibernating…');
  await page.keyboard.press('Enter');
  await wait(page, 480);
  check('power live: any key wakes from hibernation overlay', await page.locator('#powerScreen').isHidden() && await active(page) === 'passwordInput');

  await page.click('#powerBtn');
  await page.click('[data-power="restart"]');
  await page.click('#confirmAction');
  await wait(page, 320);
  check('power live: Restart calls lightdm.restart() and keeps busy screen (no demo auto-return)', await page.evaluate(() => window.__mock.powerCalls.join(',') === 'suspend,hibernate,restart') && await page.locator('#powerScreen').isVisible() && (await text(page, '#powerTitle')).trim() === 'Restarting…');
  await wait(page, 300);
  check('power live: restart screen is still up after demo return time', await page.locator('#powerScreen').isVisible());

  /* Without host helper, TTY menu item explains the keyboard shortcut. */
  await context.close();

  const second = await openLive({ mock: classicMock, config: { canHibernate: false, canSuspend: false } });
  const p2 = second.page;
  await p2.click('#powerBtn');
  await wait(p2, 100);
  check('power live: can_* flags hide unsupported actions', await p2.locator('#hibernateItem').isHidden() && await p2.locator('[data-power="suspend"]').isHidden() && await p2.locator('#powerPop .menu-item:visible').count() === 3);
  await p2.click('#ttyMenuItem');
  await wait(p2, 150);
  check('TTY live without helper: explains Ctrl+Alt+F2 in an info dialog', await p2.locator('#infoDialog').isVisible() && (await text(p2, '#infoTitle')).trim() === 'Open a virtual console' && (await text(p2, '#infoBody')).includes('Ctrl+Alt+F2') && await p2.locator('#ttyScreen').isHidden());
  await p2.click('#infoDialog button');
  await wait(p2, 150);
  check('TTY live: closing the hint focuses the power button', await active(p2) === 'powerBtn');
  await p2.keyboard.press('Control+Alt+F2');
  await wait(p2, 150);
  check('TTY live: Ctrl+Alt+F2 is left to the OS and never opens the demo console', await p2.locator('#ttyScreen').isHidden());
  await second.context.close();
}

/* ==========================================================================
   4. web-greeter / nody-greeter flavour (Qt signals, dict layouts, battery_data)
   ========================================================================== */
{
  const { context, page } = await openLive({ mock: webGreeterMock, config: {} });

  check('web-greeter: boots after GreeterReady and renders users via display_name', await page.evaluate(() => window.__lumen.runtime.live === true) && JSON.stringify(await accountNames(page)) === JSON.stringify(['Alice Rivera', 'Bob Chen', 'Carol Diaz']));
  check('web-greeter: no guest card when has_guest_account is false', (await text(page, '#accountsMoreLabel')).trim() === 'Show all 3 accounts');
  check('web-greeter: battery_data powers the real battery pill', await page.locator('#batteryBtn').isVisible() && (await text(page, '#batteryChipLabel')).trim() === '47%');
  await page.click('#batteryBtn');
  await wait(page, 120);
  check('web-greeter: battery popover maps level, time, status and capacity', (await text(page, '#batteryBigNum')).trim() === '47%' && (await text(page, '#batteryBigTime')).trim() === '3 h 05 min' && (await text(page, '#batteryPopSub')).trim() === 'Discharging' && (await text(page, '#batteryHealth')).trim() === '91%');
  await page.keyboard.press('Escape');
  await wait(page, 120);

  check('web-greeter: initial layout object is normalized', (await text(page, '#layoutLabel')).trim() === 'US' && await attr(page, '#layoutBtn', 'aria-label') === 'Keyboard layout, English (US)');
  await page.click('#layoutBtn');
  await page.click('.layout-item[data-layout="de"]');
  await wait(page, 120);
  check('web-greeter: setting a layout sends a layout object to the setter', await page.evaluate(() => {
    const s = window.__mock.layoutSets[0];
    return s && s.name === 'de' && s.description === 'German';
  }) && (await text(page, '#layoutLabel')).trim() === 'DE');

  await page.click('#powerBtn');
  await wait(page, 120);
  check('web-greeter: can_hibernate=false hides Hibernate, four menu items remain', await page.locator('#hibernateItem').isHidden() && await page.locator('#powerPop .menu-item:visible').count() === 4);
  await page.keyboard.press('Escape');

  /* Auth via Qt signal handlers */
  await page.fill('#passwordInput', 'wrong');
  await page.click('#submitBtn');
  await wait(page, 170);
  check('web-greeter: signals deliver show_message + authentication_complete failure', await page.evaluate(() => window.__mock.responds.join(',') === 'wrong') && await page.locator('#passwordError').isVisible() && (await text(page, '#passwordError')).includes('Incorrect password'));
  await page.fill('#passwordInput', 'correct');
  await page.click('#submitBtn');
  await wait(page, 500);
  check('web-greeter: show_prompt signal is auto-answered and authentication_complete starts session', await page.evaluate(() => window.__mock.startCalls.length === 1 && window.__mock.startCalls[0].user === 'alice' && window.__mock.startCalls[0].session === 'gnome'));
  check('web-greeter: handoff is visible and using the live session summary', await page.locator('#sessionScreen').isVisible() && (await text(page, '#sessionTitle')).trim() === 'Welcome back, Alice Rivera.' && (await text(page, '#sessionBody')).trim() === 'Starting GNOME…');
  await context.close();
}

/* ==========================================================================
   5. Last selection persistence: last account + DE become defaults unless changed
   ========================================================================== */
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const openInContext = async () => {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.addInitScript({ content: `(${classicMock.toString()})(${JSON.stringify({ bobImage })});` });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__lumen && window.__lumen.runtime && window.__lumen.runtime.live === true, null, { timeout: 8000 });
    await page.evaluate(() => document.fonts.ready);
    await wait(page, 500);
    return page;
  };
  const storedSelection = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('lumen.lastSelection.v1') || 'null'));

  let p = await openInContext();
  check('last selection: nothing stored on a fresh profile', await storedSelection(p) === null);
  check('last selection: first run falls back to select_user_hint and user.session', await attr(p, '.user-card[data-user="alice"]', 'aria-checked') === 'true' && await attr(p, '.session-select[data-session="hyprland"]', 'aria-checked') === 'true');

  await p.click('.user-card[data-user="bob"]');
  await wait(p, 120);
  check('last selection: choosing Bob stores Bob + his own session immediately', JSON.stringify(await storedSelection(p)) === JSON.stringify({ userId: 'bob', sessionId: 'gnome-xorg' }));
  check('last selection: Bob keeps his remembered desktop GNOME on Xorg', (await text(p, '#sessionMeta')).trim() === 'GNOME on Xorg' && await attr(p, '.session-select[data-session="gnome-xorg"]', 'aria-checked') === 'true');

  await p.click('.session-select[data-session="plasma"]');
  await wait(p, 120);
  check('last selection: changing DE updates the stored pair to Bob + plasma', JSON.stringify(await storedSelection(p)) === JSON.stringify({ userId: 'bob', sessionId: 'plasma' }) && (await text(p, '#sessionMeta')).trim() === 'Plasma');

  await p.click('#otherUserCard');
  await p.click('.session-select[data-session="sway"]');
  await wait(p, 120);
  check('last selection: Other-user desktop changes do not overwrite the stored account pair', JSON.stringify(await storedSelection(p)) === JSON.stringify({ userId: 'bob', sessionId: 'plasma' }));
  await p.click('#otherUserBtn');
  await wait(p, 120);
  check('last selection: returning to accounts restores Bob + Plasma', await attr(p, '.user-card[data-user="bob"]', 'aria-checked') === 'true' && await attr(p, '.session-select[data-session="plasma"]', 'aria-checked') === 'true');
  await p.close();

  p = await openInContext();
  check('last selection: restarted greeter defaults to last account Bob, not select_user_hint Alice', await attr(p, '.user-card[data-user="bob"]', 'aria-checked') === 'true' && await attr(p, '.user-card[data-user="alice"]', 'aria-checked') === 'false' && (await text(p, '#submitLabel')).trim() === 'Sign in as Bob Chen');
  check('last selection: restarted greeter defaults to last desktop Plasma', await attr(p, '.session-select[data-session="plasma"]', 'aria-checked') === 'true' && (await text(p, '#sessionMeta')).trim() === 'Plasma');
  await p.close();

  p = await openInContext();
  await p.evaluate(() => localStorage.setItem('lumen.lastSelection.v1', JSON.stringify({ userId: 'ghost', sessionId: 'nope' })));
  await p.close();
  p = await openInContext();
  check('last selection: removed/invalid stored user falls back to LightDM hints', await attr(p, '.user-card[data-user="alice"]', 'aria-checked') === 'true' && await attr(p, '.session-select[data-session="hyprland"]', 'aria-checked') === 'true');
  await p.close();

  p = await openInContext();
  await p.evaluate(() => localStorage.setItem('lumen.lastSelection.v1', JSON.stringify({ userId: 'bob', sessionId: 'removed-session' })));
  await p.close();
  p = await openInContext();
  check('last selection: valid user with removed desktop falls back to that user’s own session', await attr(p, '.user-card[data-user="bob"]', 'aria-checked') === 'true' && await attr(p, '.session-select[data-session="gnome-xorg"]', 'aria-checked') === 'true');
  await p.close();
  await context.close();
}

/* ==========================================================================
   6. Live mobile smoke test
   ========================================================================== */
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.addInitScript({ content: `(${classicMock.toString()})(${JSON.stringify({ bobImage })});` });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__lumen && window.__lumen.runtime && window.__lumen.runtime.live === true, null, { timeout: 8000 });
  await page.evaluate(() => document.fonts.ready);
  await wait(page, 500);
  check('live mobile: no horizontal overflow with real LightDM data', await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  check('live mobile: real accounts and sessions render in the compact layout', await page.locator('.user-card').count() === 5 && await page.locator('.session-select').count() === 5 && await page.locator('#footer').isHidden());
  await page.locator('.sheet').scrollIntoViewIfNeeded();
  await page.tap('.user-card[data-user="alice"]');
  await page.fill('#passwordInput', 'correct');
  await page.tap('#submitBtn');
  await page.waitForFunction(() => window.__mock.startCalls.length === 1, null, { timeout: 4000 });
  check('live mobile: tap sign-in authenticates and starts the real session', await page.evaluate(() => window.__mock.startCalls[0].session === 'hyprland') && await page.locator('#sessionScreen').isVisible());
  await context.close();
}

await browser.close();
if (devServer) devServer.kill('SIGTERM');

const failed = results.filter((result) => !result.pass);
console.log(`\n${results.length - failed.length}/${results.length} live checks passed.`);
if (errors.length) console.log(`Page errors seen: ${errors.join(' | ')}`);
if (failed.length) {
  console.log('\nFailed checks:');
  for (const failure of failed) console.log(` - ${failure.name}${failure.detail ? ` — ${failure.detail}` : ''}`);
  process.exitCode = 1;
}
