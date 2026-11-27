/**
 * Lumen greeter — end-to-end checks.
 *
 * Usage:
 *   npm run dev        # in one terminal
 *   npm test           # in another (test.mjs starts Vite itself if needed)
 *
 * Set CHROME=/path/to/chrome to use a specific Chromium binary.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = process.env.LUMEN_URL || 'http://127.0.0.1:4173/';
const STORAGE_KEY = 'lumen.pinnedSessions.v1';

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
  try {
    const response = await fetch(URL);
    return response.ok;
  } catch {
    return false;
  }
}

let devServer = null;
async function ensureServer() {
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
  const mark = pass ? '  ok  ' : ' FAIL ';
  console.log(`${mark} ${name}${!pass && detail ? ` — ${detail}` : ''}`);
}

const executablePath = findChrome();
await ensureServer();
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const errors = [];
async function openPage(viewport = { width: 1440, height: 900 }, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra });
  const page = await context.newPage();
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1050);
  return { context, page };
}

const text = (page, selector) => page.locator(selector).textContent();
const attr = (page, selector, name) => page.locator(selector).getAttribute(name);
const active = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return el ? (el.id || el.dataset.user || el.dataset.session || el.dataset.pin || el.tagName) : '';
});
const sessionNames = (page) => page.$$eval('.session-select .session-name', (els) => els.map((el) => el.textContent));
const accountNames = (page) => page.$$eval('.user-card .user-card__name', (els) => els.map((el) => el.textContent));

/* ==========================================================================
   Desktop: layout, content, top bar
   ========================================================================== */
{
  const { context, page } = await openPage();

  check('page has no console errors', errors.length === 0, errors.join(' | '));
  check('title carries the clock', /^\d{2}:\d{2} · Lumen$/.test(await page.title()), await page.title());
  check('self-hosted fonts are active', await page.evaluate(() =>
    document.fonts.check('600 32px "Bricolage Grotesque"') && document.fonts.check('500 15px Onest')));
  check('clock and date live in the top-left corner', await page.evaluate(() => {
    const clock = document.querySelector('.clock').getBoundingClientRect();
    return clock.left < 320 && clock.top < 80;
  }));
  check('date is formatted with weekday, day and month', /^[A-Z][a-z]+day, \d{1,2} [A-Z][a-z]+$/.test(await text(page, '#clockDate')), await text(page, '#clockDate'));
  check('brand is just the lumen. wordmark, no “greeter” tag', (await text(page, '.brand__word')).trim() === 'lumen.' && await page.locator('.brand__tag').count() === 0);
  check('old greeting hero is gone', await page.locator('.hello, .hello__title, .hello__lede, .hello__chip').count() === 0);
  check('sheet title is Who’s signing in?', (await text(page, '#sheetTitle')).trim() === "Who's signing in?");
  check('sheet is centered, wide and tall (1240px class at 1440)', await page.evaluate(() => {
    const sheet = document.querySelector('.sheet').getBoundingClientRect();
    return sheet.width >= 1200 && sheet.height >= 640 && Math.abs((sheet.left + sheet.right) / 2 - innerWidth / 2) <= 1;
  }));
  check('bottom keyboard hints are removed and only the centered note remains', await page.locator('.footer__hints, .hint, .footer kbd').count() === 0 && await page.evaluate(() => {
    const note = document.querySelector('.footer__note').getBoundingClientRect();
    return Math.abs((note.left + note.right) / 2 - innerWidth / 2) <= 1;
  }));
  check('sheet title is centered within the sheet', await page.evaluate(() => {
    const h = document.querySelector('#sheetTitle').getBoundingClientRect();
    const s = document.querySelector('.sheet').getBoundingClientRect();
    return Math.abs((h.left + h.right) / 2 - (s.left + s.right) / 2) <= 1;
  }));
  check('no horizontal overflow at 1440×900', await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  check('sheet ends above the footer at 1440×900', await page.evaluate(() => {
    const sheet = document.querySelector('.sheet').getBoundingClientRect();
    const footer = document.querySelector('.footer').getBoundingClientRect();
    return sheet.bottom <= footer.top && footer.bottom <= innerHeight;
  }));

  check('Wi-Fi and sound controls are removed from the top bar', await page.locator('#wifiBtn, #soundBtn, #wifiPop, #soundPop').count() === 0);
  check('top bar keeps layout, battery and power', await page.locator('#layoutBtn').isVisible() && await page.locator('#batteryBtn').isVisible() && await page.locator('#powerBtn').isVisible());
  check('keyboard layout button reports the active layout', await attr(page, '#layoutBtn', 'aria-label') === 'Keyboard layout, English (US)' && (await text(page, '#layoutLabel')).trim() === 'US');

  /* ---- Accounts -------------------------------------------------------- */
  check('collapsed account row shows five cards', await page.locator('.user-card').count() === 5);
  check('account cards use the wide, tall layout', await page.evaluate(() => {
    const card = document.querySelector('.user-card');
    const box = card.getBoundingClientRect();
    return getComputedStyle(card).flexDirection === 'column' && box.width >= 210 && box.height >= 150;
  }));
  check('Amarjith is selected initially', await attr(page, '.user-card[data-user="amarjith"]', 'aria-checked') === 'true');
  check('primary action names the account', (await text(page, '#submitLabel')).trim() === 'Sign in as Amarjith');
  check('Other user is a visible action below the account cards', await page.locator('#otherUserCard').isVisible() && (await text(page, '#otherUserCard')).trim() === 'Other user');
  check('avatars are authored inline, not external images', await page.locator('.user-card .avatar svg').count() === 5 && await page.locator('img').count() === 0);

  /* ---- Account pinning + expansion (10 accounts) ----------------------- */
  check('accounts start with pinned Amarjith, then installed order', JSON.stringify(await accountNames(page)) === JSON.stringify(['Amarjith', 'Dev', 'Guest', 'Mira', 'Priya']));
  check('Amarjith is pinned by default and other accounts are not', await attr(page, '.user-pin-btn[data-user-pin="amarjith"]', 'aria-pressed') === 'true' && await attr(page, '.user-pin-btn[data-user-pin="dev"]', 'aria-pressed') === 'false');
  check('accounts have their own expand button with the full count', (await text(page, '#accountsMoreLabel')).trim() === 'Show all 10 accounts' && await attr(page, '#accountsMoreBtn', 'aria-expanded') === 'false');

  await page.click('#accountsMoreBtn');
  await page.waitForTimeout(120);
  check('expanding accounts reveals all ten accounts', await page.locator('.user-card').count() === 10 && (await text(page, '#accountsMoreLabel')).trim() === 'Show fewer accounts' && await attr(page, '#accountsMoreBtn', 'aria-expanded') === 'true');
  check('all ten demo accounts have distinct names and avatars', JSON.stringify(await accountNames(page)) === JSON.stringify(['Amarjith', 'Dev', 'Guest', 'Mira', 'Priya', 'Noah', 'Lena', 'Sam', 'Kai', 'Ada']) && await page.locator('.user-card .avatar svg').count() === 10);

  await page.click('.user-pin-btn[data-user-pin="ada"]');
  await page.waitForTimeout(120);
  check('pinning Ada (10th account) moves her right behind pinned Amarjith', JSON.stringify((await accountNames(page)).slice(0, 4)) === JSON.stringify(['Amarjith', 'Ada', 'Dev', 'Guest']));
  check('pinning an account updates the control and keeps focus on it', await attr(page, '.user-pin-btn[data-user-pin="ada"]', 'aria-pressed') === 'true' && await page.evaluate(() => document.activeElement?.dataset?.userPin === 'ada'));
  check('account pin order is persisted to localStorage', await page.evaluate(() => localStorage.getItem('lumen.pinnedUsers.v1')) === '["amarjith","ada"]');

  await page.click('#accountsMoreBtn');
  await page.waitForTimeout(120);
  check('collapsing keeps pinned accounts in the first row', JSON.stringify(await accountNames(page)) === JSON.stringify(['Amarjith', 'Ada', 'Dev', 'Guest', 'Mira']));

  await page.click('#accountsMoreBtn');
  await page.waitForTimeout(100);
  await page.click('.user-card[data-user="kai"]');
  await page.click('#accountsMoreBtn');
  await page.waitForTimeout(120);
  check('a selected account stays visible when the list collapses', (await accountNames(page)).includes('Kai') && await attr(page, '.user-card[data-user="kai"]', 'aria-checked') === 'true');
  check('selected Kai restores his River desktop and CTA', (await text(page, '#sessionMeta')).trim() === 'River 0.3 · Wayland' && (await text(page, '#submitLabel')).trim() === 'Sign in as Kai');

  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);
  check('pinned accounts survive a reload', JSON.stringify(await page.$$eval('.user-pin-btn.is-pinned', (els) => els.map((el) => el.dataset.userPin))) === JSON.stringify(['amarjith', 'ada']) && JSON.stringify((await accountNames(page)).slice(0, 3)) === JSON.stringify(['Amarjith', 'Ada', 'Dev']));

  await page.click('.user-pin-btn[data-user-pin="ada"]');
  await page.waitForTimeout(120);
  check('unpinning Ada returns accounts to installed order', JSON.stringify(await accountNames(page)) === JSON.stringify(['Amarjith', 'Dev', 'Guest', 'Mira', 'Priya']));
  await page.evaluate(() => { localStorage.removeItem('lumen.pinnedUsers.v1'); localStorage.removeItem('lumen.pinnedSessions.v1'); });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);

  /* ---- Desktop defaults, pinning, expansion ---------------------------- */
  check('collapsed desktop list shows five tiles', await page.locator('.session-tile-wrap').count() === 5);
  check('pinned favorites come first (GNOME, Hyprland)', JSON.stringify(await sessionNames(page)) === JSON.stringify(['GNOME', 'Hyprland', 'KDE Plasma', 'Sway', 'Xfce']));
  check('pinned tiles carry pressed pin controls', await attr(page, '.pin-btn[data-pin="gnome"]', 'aria-pressed') === 'true' && await attr(page, '.pin-btn[data-pin="hyprland"]', 'aria-pressed') === 'true' && await attr(page, '.pin-btn[data-pin="plasma"]', 'aria-pressed') === 'false');
  check('expand button announces the full desktop count', (await text(page, '#desktopMoreLabel')).trim() === 'Show all 11 desktops' && await attr(page, '#desktopMoreBtn', 'aria-expanded') === 'false');

  await page.click('#desktopMoreBtn');
  check('expanding shows every installed desktop', await page.locator('.session-tile-wrap').count() === 11 && (await text(page, '#desktopMoreLabel')).trim() === 'Show fewer desktops' && await attr(page, '#desktopMoreBtn', 'aria-expanded') === 'true');
  check('all eleven desktops have names and glyphs', (await sessionNames(page)).join(',') === 'GNOME,Hyprland,KDE Plasma,Sway,Xfce,COSMIC,Cinnamon,Budgie,MATE,LXQt,River' && await page.locator('.session-tile-wrap .session-icon').count() === 11);
  check('pinned GNOME is still the selected desktop', await attr(page, '.session-select[data-session="gnome"]', 'aria-checked') === 'true' && (await text(page, '#sessionMeta')).trim() === 'GNOME 48 · Wayland');

  await page.click('.pin-btn[data-pin="river"]');
  check('pinning the 11th desktop moves it to third place', JSON.stringify((await sessionNames(page)).slice(0, 4)) === JSON.stringify(['GNOME', 'Hyprland', 'River', 'KDE Plasma']));
  check('pinning updates the pin control and keeps focus on it', await attr(page, '.pin-btn[data-pin="river"]', 'aria-pressed') === 'true' && await active(page) === 'river');
  check('pin order is persisted to localStorage', await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]').join(','), STORAGE_KEY) === 'gnome,hyprland,river');

  await page.click('#desktopMoreBtn');
  check('collapsing keeps all pinned favorites in the first row', JSON.stringify(await sessionNames(page)) === JSON.stringify(['GNOME', 'Hyprland', 'River', 'KDE Plasma', 'Sway']));
  check('collapse restores the Show all label', (await text(page, '#desktopMoreLabel')).trim() === 'Show all 11 desktops' && await attr(page, '#desktopMoreBtn', 'aria-expanded') === 'false');

  await page.click('#desktopMoreBtn');
  await page.click('.session-select[data-session="cosmic"]');
  check('choosing COSMIC updates the session summary', (await text(page, '#sessionMeta')).trim() === 'COSMIC Epoch 1 · Wayland' && await attr(page, '.session-select[data-session="cosmic"]', 'aria-checked') === 'true');
  await page.click('#desktopMoreBtn');
  check('a selected desktop stays visible when the list collapses', (await sessionNames(page)).includes('COSMIC') && await attr(page, '.session-select[data-session="cosmic"]', 'aria-checked') === 'true');

  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);
  check('pinned favorites survive a reload', JSON.stringify(await page.$$eval('.session-grid .pin-btn.is-pinned', (els) => els.map((el) => el.dataset.pin))) === JSON.stringify(['gnome', 'hyprland', 'river']));
  check('reload keeps the pinned favorites first', JSON.stringify((await sessionNames(page)).slice(0, 3)) === JSON.stringify(['GNOME', 'Hyprland', 'River']));

  await page.click('.pin-btn[data-pin="river"]');
  check('unpinning River returns it to installed order and removes it from the collapsed row', JSON.stringify(await sessionNames(page)) === JSON.stringify(['GNOME', 'Hyprland', 'KDE Plasma', 'Sway', 'Xfce']));
  check('unpinning is persisted and focus falls back to the selected tile', await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY) === '["gnome","hyprland"]' && await active(page) === 'gnome');
  await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);

  /* ---- Account selection + per-account desktop memory ------------------ */
  await page.click('.user-card[data-user="dev"]');
  await page.waitForTimeout(150);
  check('clicking Dev selects the card', await attr(page, '.user-card[data-user="dev"]', 'aria-checked') === 'true');
  check('Dev restores the last-used Hyprland desktop', (await text(page, '#sessionMeta')).trim() === 'Hyprland 0.50 · Wayland' && await attr(page, '.session-select[data-session="hyprland"]', 'aria-checked') === 'true');
  check('clicking a card moves focus to the password field', await active(page) === 'passwordInput');
  check('primary action updates to Dev', (await text(page, '#submitLabel')).trim() === 'Sign in as Dev');

  await page.click('.session-select[data-session="sway"]');
  check('choosing Sway updates the session summary', (await text(page, '#sessionMeta')).trim() === 'Sway 1.10 · Wayland');
  await page.click('.user-card[data-user="mira"]');
  check('Mira restores Plasma', (await text(page, '#sessionMeta')).trim() === 'KDE Plasma 6.4 · Wayland');
  await page.click('.user-card[data-user="dev"]');
  check('Dev remembers the newly chosen Sway', (await text(page, '#sessionMeta')).trim() === 'Sway 1.10 · Wayland');

  /* ---- Keyboard: account cards + desktop tiles ------------------------- */
  await page.focus('.user-card[data-user="dev"]');
  await page.keyboard.press('ArrowRight');
  check('ArrowRight on cards selects the next account', await attr(page, '.user-card[data-user="guest"]', 'aria-checked') === 'true' && await active(page) === 'guest');
  check('keyboard card selection keeps focus on the card', await page.evaluate(() => document.activeElement.classList.contains('user-card')));
  await page.keyboard.press('Home');
  check('Home on cards jumps to the first account', await attr(page, '.user-card[data-user="amarjith"]', 'aria-checked') === 'true' && await active(page) === 'amarjith');

  await page.focus('.session-select[data-session="gnome"]');
  await page.keyboard.press('End');
  check('End on desktops jumps to the last visible desktop', (await text(page, '#sessionMeta')).trim() === 'Xfce 4.20 · X11' && await active(page) === 'xfce');
  await page.keyboard.press('Home');
  check('Home on desktops returns to GNOME', (await text(page, '#sessionMeta')).trim() === 'GNOME 48 · Wayland' && await active(page) === 'gnome');
  await page.keyboard.press('ArrowRight');
  check('ArrowRight on desktops selects the next pinned favorite', (await text(page, '#sessionMeta')).trim() === 'Hyprland 0.50 · Wayland' && await active(page) === 'hyprland');
  await page.keyboard.press('Home');

  /* ---- Password field -------------------------------------------------- */
  await page.fill('#passwordInput', 'typed');
  await page.click('#revealBtn');
  check('reveal button shows the password', await attr(page, '#passwordInput', 'type') === 'text' && await attr(page, '#revealBtn', 'aria-pressed') === 'true');
  await page.click('#revealBtn');
  check('reveal button hides it again', await attr(page, '#passwordInput', 'type') === 'password' && await attr(page, '#revealBtn', 'aria-label') === 'Show password');
  await page.click('.user-card[data-user="mira"]');
  check('changing account clears the typed password and resets reveal', await page.inputValue('#passwordInput') === '' && await attr(page, '#passwordInput', 'type') === 'password');

  /* ---- Validation ------------------------------------------------------ */
  await page.click('#submitBtn');
  await page.waitForTimeout(120);
  check('empty password shows an inline error', await page.locator('#passwordError').isVisible() && (await text(page, '#passwordError')).includes('Enter your password'));
  check('invalid field is marked for assistive tech', await attr(page, '#passwordInput', 'aria-invalid') === 'true' && await active(page) === 'passwordInput');
  await page.type('#passwordInput', 'x');
  check('typing clears the error', await page.locator('#passwordError').isHidden() && await attr(page, '#passwordInput', 'aria-invalid') === null);
  await page.fill('#passwordInput', '');

  /* ---- Edge case: guest account needs no password ----------------------- */
  await page.click('.user-card[data-user="guest"]');
  await page.waitForTimeout(150);
  check('Guest is passwordless: the password field hides and a note explains', await page.locator('#passwordField').isHidden() && await page.locator('#passwordlessNote').isVisible() && await page.evaluate(() => document.querySelector('.password-block').classList.contains('is-passwordless')));
  check('Guest primary action says Start guest session', (await text(page, '#submitLabel')).trim() === 'Start guest session');
  check('selecting Guest moves focus straight to the primary action', await active(page) === 'submitBtn');
  await page.click('#submitBtn');
  await page.waitForTimeout(650);
  check('Guest signs in with no password and gets guest wording', await page.locator('#sessionScreen').isVisible() && (await text(page, '#sessionTitle')).trim() === 'Welcome back, Guest.' && (await text(page, '#sessionBody')).includes('temporary guest session'));
  await page.waitForTimeout(1650);
  check('Guest handoff still resolves at the LightDM boundary', await page.locator('#sessionReturn').isVisible() && (await text(page, '#sessionBody')).includes('LightDM takes over'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(420);
  check('Escape returns from guest handoff with focus on the guest CTA', await page.locator('#sessionScreen').isHidden() && await active(page) === 'submitBtn' && await page.locator('#passwordField').isHidden());

  await page.click('#otherUserCard');
  await page.waitForTimeout(150);
  check('Other user started from Guest shows a required password field', await page.locator('#passwordField').isVisible() && await page.locator('#passwordlessNote').isHidden() && await active(page) === 'usernameInput');
  check('username input caps runaway names at 32 characters', await attr(page, '#usernameInput', 'maxlength') === '32');
  await page.fill('#usernameInput', 'alex');
  await page.click('#submitBtn');
  await page.waitForTimeout(120);
  check('Other user from Guest still requires a password', await page.locator('#passwordError').isVisible());
  await page.click('#otherUserBtn');
  await page.waitForTimeout(150);
  await page.click('.user-card[data-user="mira"]');
  await page.waitForTimeout(150);
  check('choosing a password account restores the required password field', await page.locator('#passwordField').isVisible() && await page.locator('#passwordlessNote').isHidden() && await page.inputValue('#passwordInput') === '' && await active(page) === 'passwordInput');

  /* ---- Other user mode ------------------------------------------------- */
  await page.click('#otherUserCard');
  await page.waitForTimeout(120);
  check('Other user hides cards and focuses the username field', await page.locator('#userGrid').isHidden() && await page.locator('#otherUserCard').isHidden() && await page.locator('#otherFields').isVisible() && await active(page) === 'usernameInput');
  check('other-user mode shows Back to accounts and Sign in', await page.locator('#otherUserBtn').isVisible() && (await text(page, '#submitLabel')).trim() === 'Sign in');
  check('other-user form sits centered in a 540px column', await page.evaluate(() => {
    const f = document.querySelector('.other-fields').getBoundingClientRect();
    const s = document.querySelector('.sheet').getBoundingClientRect();
    return Math.abs((f.left + f.right) / 2 - (s.left + s.right) / 2) <= 1 && f.width <= 542 && f.width >= 520;
  }));
  await page.click('#submitBtn');
  await page.waitForTimeout(120);
  check('empty username shows an inline error', await page.locator('#usernameError').isVisible() && await active(page) === 'usernameInput');
  await page.fill('#usernameInput', '   ');
  await page.click('#submitBtn');
  await page.waitForTimeout(120);
  check('whitespace-only username is rejected', await page.locator('#usernameError').isVisible() && await page.locator('#userGrid').isHidden());
  await page.fill('#usernameInput', 'alex');
  await page.click('#otherUserBtn');
  await page.waitForTimeout(150);
  check('Back to accounts restores cards and the selected account', await page.locator('#userGrid').isVisible() && await page.locator('#otherUserCard').isVisible() && await page.locator('#otherFields').isHidden() && await active(page) === 'mira');
  check('returning from other-user keeps Mira’s desktop', (await text(page, '#sessionMeta')).trim() === 'KDE Plasma 6.4 · Wayland');

  /* ---- Sign in as another user ---------------------------------------- */
  await page.click('#otherUserCard');
  await page.fill('#usernameInput', 'alex');
  await page.fill('#passwordInput', 'secret');
  await page.click('#submitBtn');
  await page.waitForTimeout(650);
  check('sign-in opens the session handoff', await page.locator('#sessionScreen').isVisible() && (await text(page, '#sessionTitle')).trim() === 'Welcome back, alex.');
  check('greeter underneath is inert while handing off', await page.evaluate(() => document.querySelector('.page').inert === true));
  await page.waitForTimeout(1650);
  check('handoff resolves to the desktop boundary state', await page.locator('#sessionReturn').isVisible() && (await text(page, '#sessionBody')).includes('LightDM takes over') && await active(page) === 'sessionReturn');
  check('session chip names Plasma on Wayland', (await text(page, '#sessionChipText')).trim() === 'KDE Plasma 6.4 · Wayland' && await attr(page, '#sessionChipIcon', 'href') === '#s-plasma');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(420);
  check('Escape returns to a clean greeter', await page.locator('#sessionScreen').isHidden() && await page.locator('#userGrid').isVisible() && await page.inputValue('#passwordInput') === '' && await active(page) === 'passwordInput');
  check('greeter is interactive again after handoff', await page.evaluate(() => document.querySelector('.page').inert === false));
  check('Mira remains the selected account', await attr(page, '.user-card[data-user="mira"]', 'aria-checked') === 'true' && (await text(page, '#submitLabel')).trim() === 'Sign in as Mira');

  /* ---- Sign in with a named account ----------------------------------- */
  await page.fill('#passwordInput', 'demo');
  await page.press('#passwordInput', 'Enter');
  await page.waitForTimeout(2250);
  check('named account shows its own avatar and title on handoff', (await text(page, '#sessionTitle')).trim() === 'Welcome back, Mira.' && await page.locator('#sessionAvatar svg').count() === 1);
  await page.click('#sessionReturn');
  await page.waitForTimeout(400);

  /* ---- Top bar: keyboard layout + battery popovers --------------------- */
  await page.click('#layoutBtn');
  await page.waitForTimeout(120);
  check('keyboard layout button opens a popover with six layouts', await page.locator('#layoutPop').isVisible() && await page.locator('.layout-item').count() === 6 && await attr(page, '#layoutBtn', 'aria-expanded') === 'true');
  await page.click('.layout-item[data-layout="de"]');
  await page.waitForTimeout(120);
  check('choosing a layout updates the chip and closes the popover', (await text(page, '#layoutLabel')).trim() === 'DE' && await attr(page, '#layoutBtn', 'aria-label') === 'Keyboard layout, German' && await page.locator('#layoutPop').isHidden() && await active(page) === 'layoutBtn');
  await page.click('#layoutBtn');
  check('the chosen layout is marked in the list', await attr(page, '.layout-item[data-layout="de"]', 'aria-pressed') === 'true' && await page.locator('.layout-item.is-active .layout-check').count() === 1);
  await page.click('#batteryBtn');
  check('battery button switches popovers instead of stacking them', await page.locator('#batteryPop').isVisible() && await page.locator('#layoutPop').isHidden());
  await page.keyboard.press('Escape');
  check('Escape closes the battery popover and restores trigger focus', await page.locator('#batteryPop').isHidden() && await active(page) === 'batteryBtn');

  /* ---- Popovers: power menu ------------------------------------------- */
  await page.click('#powerBtn');
  await page.waitForTimeout(120);
  check('power button opens a menu and reports expanded', await page.locator('#powerPop').isVisible() && await attr(page, '#powerBtn', 'aria-expanded') === 'true');
  check('power menu focuses its first item', await page.evaluate(() => document.activeElement?.dataset?.power === 'restart'));
  check('power menu lists restart, shutdown, suspend and TTY', await page.locator('#powerPop .menu-item:visible').count() === 4 && await page.locator('#ttyMenuItem').isVisible() && await page.locator('#hibernateItem').isHidden());
  await page.keyboard.press('ArrowDown');
  check('ArrowDown moves through the power menu', await page.evaluate(() => document.activeElement?.dataset?.power === 'shutdown'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  check('Escape closes the menu and restores trigger focus', await page.locator('#powerPop').isHidden() && await attr(page, '#powerBtn', 'aria-expanded') === 'false' && await active(page) === 'powerBtn');
  await page.click('#layoutBtn');
  await page.mouse.click(1000, 700);
  check('clicking outside closes a popover', await page.locator('#layoutPop').isHidden());

  /* ---- Confirm dialog: cancel + shutdown ------------------------------- */
  await page.click('#powerBtn');
  await page.locator('[data-power="restart"]').click();
  await page.waitForTimeout(250);
  check('Restart opens a confirmation dialog', await page.evaluate(() => document.getElementById('confirmDialog').open) && (await text(page, '#confirmTitle')).trim() === 'Restart this computer?');
  check('confirmation dialog starts on the safe action', await page.evaluate(() => document.activeElement?.textContent?.trim() === 'Cancel'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  check('cancelling the dialog does not start a power action', await page.evaluate(() => !document.getElementById('confirmDialog').open) && await page.locator('#powerScreen').isHidden());
  check('focus returns to the power button after cancel', await active(page) === 'powerBtn');

  await page.click('#powerBtn');
  await page.locator('[data-power="shutdown"]').click();
  await page.waitForTimeout(200);
  check('Shut down dialog uses danger styling and copy', await attr(page, '#confirmAction', 'data-tone') === 'danger' && (await text(page, '#confirmTitle')).trim() === 'Shut down this computer?');
  await page.click('#confirmAction');
  await page.waitForTimeout(300);
  check('confirming shutdown opens the power screen', await page.locator('#powerScreen').isVisible() && (await text(page, '#powerTitle')).trim() === 'Powering off…');
  check('focus moves onto the power screen while busy', await active(page) === 'powerScreen' && await page.evaluate(() => document.querySelector('.page').inert === true));
  await page.waitForTimeout(2250);
  check('shutdown completes into Powered off with return button focused', (await text(page, '#powerTitle')).trim() === 'Powered off' && await page.locator('#powerReturn').isVisible() && await active(page) === 'powerReturn');
  await page.click('#powerReturn');
  await page.waitForTimeout(420);
  check('returning from Powered off unlocks the greeter', await page.locator('#powerScreen').isHidden() && await page.evaluate(() => document.querySelector('.page').inert === false) && await active(page) === 'passwordInput');

  /* ---- Restart + suspend ------------------------------------------------ */
  await page.click('#powerBtn');
  await page.locator('[data-power="restart"]').click();
  await page.click('#confirmAction');
  await page.waitForTimeout(300);
  check('restart enters the restarting state', (await text(page, '#powerTitle')).trim() === 'Restarting…');
  await page.waitForTimeout(2350);
  check('restart returns to the greeter on its own', await page.locator('#powerScreen').isHidden() && await active(page) === 'passwordInput' && await page.evaluate(() => document.querySelector('.page').inert === false));

  await page.click('#powerBtn');
  await page.locator('[data-power="suspend"]').click();
  await page.click('#confirmAction');
  await page.waitForTimeout(520);
  check('suspend shows the suspended state', await page.locator('#powerScreen').isVisible() && (await text(page, '#powerTitle')).trim() === 'Suspended' && await page.locator('#powerReturn').isHidden());
  await page.keyboard.press('Space');
  await page.waitForTimeout(450);
  check('any key wakes from suspend', await page.locator('#powerScreen').isHidden() && await active(page) === 'passwordInput');

  /* ---- TTY --------------------------------------------------------------- */
  await page.keyboard.press('Control+Alt+F2');
  await page.waitForTimeout(300);
  check('Ctrl+Alt+F2 opens the TTY', await page.locator('#ttyScreen').isVisible() && (await text(page, '#ttyLog')).includes('(tty2)') && await active(page) === 'ttyInput');
  check('greeter is inert behind the TTY', await page.evaluate(() => document.querySelector('.page').inert === true));
  await page.keyboard.press('Tab');
  const firstTab = await active(page);
  await page.keyboard.press('Tab');
  const secondTab = await active(page);
  check('Tab stays inside the TTY surface', ['ttyExit', 'ttyInput'].includes(firstTab) && ['ttyExit', 'ttyInput'].includes(secondTab) && firstTab !== secondTab, `${firstTab} → ${secondTab}`);
  await page.focus('#ttyInput');
  await page.keyboard.type('amarjith');
  await page.keyboard.press('Enter');
  check('TTY switches to a masked Password prompt', (await text(page, '#ttyPrompt')).trim() === 'Password:' && await attr(page, '#ttyInput', 'type') === 'password');
  await page.keyboard.type('not-the-password');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  check('TTY rejects the prototype login and resets the prompt', (await text(page, '#ttyLog')).includes('Login incorrect') && (await text(page, '#ttyPrompt')).trim() === 'lumen-greeter login:' && await active(page) === 'ttyInput');
  await page.keyboard.press('Control+Alt+F1');
  await page.waitForTimeout(300);
  check('Ctrl+Alt+F1 returns to the greeter and restores focus', await page.locator('#ttyScreen').isHidden() && await active(page) === 'powerBtn' && await page.evaluate(() => document.querySelector('.page').inert === false));

  await page.click('#powerBtn');
  await page.click('#ttyMenuItem');
  await page.waitForTimeout(250);
  check('TTY is reachable from the power menu', await page.locator('#ttyScreen').isVisible() && await active(page) === 'ttyInput');
  await page.click('#ttyExit');
  await page.waitForTimeout(250);
  check('Return to greeter button closes the TTY', await page.locator('#ttyScreen').isHidden() && await active(page) === 'powerBtn');

  await context.close();
}

/* ==========================================================================
   Mobile: layout + key flows at 390×844
   ========================================================================== */
{
  const { context, page } = await openPage({ width: 390, height: 844 }, { deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  check('mobile: no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  check('mobile: tool labels collapse to icons', await page.locator('#layoutLabel').isHidden() && await page.locator('.tool--compact .tool__label').first().isHidden());
  check('mobile: date collapses, clock time remains', await page.locator('#clockDate').isHidden() && await page.locator('#clockTime').isVisible());
  check('mobile: bottom keyboard hints are gone, the note remains', await page.locator('.footer__hints, .hint, .footer kbd').count() === 0 && await page.locator('.footer__note').isVisible());
  check('mobile: account cards are 2 across and vertically stacked', await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.user-card-wrap')].map((c) => c.getBoundingClientRect());
    return getComputedStyle(document.querySelector('.user-card')).flexDirection === 'column' && Math.abs(cards[0].top - cards[1].top) < 2 && cards[1].left > cards[0].right;
  }));
  check('mobile: desktop chooser is two columns', await page.evaluate(() => getComputedStyle(document.querySelector('.session-grid')).gridTemplateColumns.split(' ').length === 2));

  await page.tap('#accountsMoreBtn');
  check('mobile: Show all expands to ten accounts', await page.locator('.user-card').count() === 10);
  await page.tap('#accountsMoreBtn');

  await page.tap('#desktopMoreBtn');
  check('mobile: Show all expands to eleven desktops', await page.locator('.session-tile-wrap').count() === 11);
  await page.tap('#desktopMoreBtn');

  await page.tap('#powerBtn');
  await page.waitForTimeout(250);
  const pop = await page.locator('#powerPop').boundingBox();
  check('mobile: power menu fits inside the viewport', Boolean(pop) && pop.x >= 0 && pop.x + pop.width <= 390 && pop.y >= 0, JSON.stringify(pop));
  await page.tap('#ttyMenuItem');
  await page.waitForTimeout(250);
  check('mobile: TTY opens full screen with input focused', await page.locator('#ttyScreen').isVisible() && await active(page) === 'ttyInput');
  await page.tap('#ttyExit');
  await page.waitForTimeout(250);

  await page.locator('.sheet').scrollIntoViewIfNeeded();
  await page.tap('.user-card[data-user="dev"]');
  await page.fill('#passwordInput', 'mobile-demo');
  await page.tap('#submitBtn');
  await page.waitForTimeout(2300);
  check('mobile: sign-in reaches the handoff screen', await page.locator('#sessionScreen').isVisible() && (await text(page, '#sessionTitle')).trim() === 'Welcome back, Dev.');
  const sessionBox = await page.locator('#sessionCore').boundingBox();
  check('mobile: handoff content fits the viewport', Boolean(sessionBox) && sessionBox.x >= 0 && sessionBox.x + sessionBox.width <= 390, JSON.stringify(sessionBox));
  await page.tap('#sessionReturn');
  await page.waitForTimeout(350);
  check('mobile: Back to greeter returns and clears the password', await page.locator('#sessionScreen').isHidden() && await page.inputValue('#passwordInput') === '');
  await context.close();
}

/* ==========================================================================
   Wider + reduced-motion + keyboard-only checks
   ========================================================================== */
{
  const { context, page } = await openPage({ width: 1920, height: 1080 });
  check('desktop 1920×1080: sheet and footer fit without scrolling', await page.evaluate(() => {
    const sheet = document.querySelector('.sheet').getBoundingClientRect();
    const footer = document.querySelector('.footer').getBoundingClientRect();
    return document.documentElement.scrollHeight === innerHeight && sheet.bottom < footer.top && sheet.right <= innerWidth && sheet.width === 1240;
  }));
  await context.close();
}
{
  const { context, page } = await openPage({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  check('reduced motion stops ambient backdrop animation', await page.evaluate(() => getComputedStyle(document.querySelector('.backdrop__sun')).animationName === 'none'));
  check('reduced motion still renders the greeter', await page.locator('.sheet').isVisible() && await page.locator('.user-card').count() === 5);
  await context.close();
}
{
  const { context, page } = await openPage();
  await page.focus('.user-card[data-user="amarjith"]');
  await page.keyboard.press('ArrowRight');
  check('keyboard-only: ArrowRight selects Dev and his remembered Hyprland session', await attr(page, '.user-card[data-user="dev"]', 'aria-checked') === 'true' && (await text(page, '#sessionMeta')).trim() === 'Hyprland 0.50 · Wayland');
  await page.keyboard.press('Tab');
  check('keyboard-only: Tab from the chosen card reaches its own pin control', await page.evaluate(() => document.activeElement.classList.contains('user-pin-btn') && document.activeElement.dataset.userPin === 'dev'));
  await page.keyboard.press('Tab');
  check('keyboard-only: next Tab moves to Other user', await active(page) === 'otherUserCard');
  await page.keyboard.press('Tab');
  check('keyboard-only: next Tab moves to Show all accounts', await active(page) === 'accountsMoreBtn');
  await page.keyboard.press('Tab');
  check('keyboard-only: next Tab visits the pinned desktop’s unpin control', await page.evaluate(() => document.activeElement.dataset?.pin === 'gnome' && document.activeElement.classList.contains('pin-btn')));
  await page.keyboard.press('Tab');
  check('keyboard-only: next Tab lands on the selected Hyprland tile', await active(page) === 'hyprland' && await page.evaluate(() => document.activeElement.classList.contains('session-select')));
  await page.keyboard.press('ArrowRight');
  check('keyboard-only: arrow keys change desktop without a pointer', (await text(page, '#sessionMeta')).trim() === 'KDE Plasma 6.4 · Wayland' && await active(page) === 'plasma');
  let tabs = 0;
  while (tabs < 12 && await active(page) !== 'passwordInput') {
    await page.keyboard.press('Tab');
    tabs += 1;
  }
  check('keyboard-only: Tab reaches the password field through the selected pin and Show all', await active(page) === 'passwordInput' && tabs <= 4, `after ${tabs} tabs`);
  await page.keyboard.type('demo');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2300);
  check('keyboard-only: Enter signs in and the handoff takes focus', await page.locator('#sessionScreen').isVisible() && await active(page) === 'sessionReturn');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  check('keyboard-only: Enter on Back to greeter restores the password field', await page.locator('#sessionScreen').isHidden() && await active(page) === 'passwordInput');
  await context.close();
}

await browser.close();
if (devServer) devServer.kill('SIGTERM');

const failed = results.filter((result) => !result.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (errors.length) console.log(`Console errors seen: ${errors.join(' | ')}`);
if (failed.length) {
  console.log('\nFailed checks:');
  for (const failure of failed) console.log(` - ${failure.name}${failure.detail ? ` — ${failure.detail}` : ''}`);
  process.exitCode = 1;
}
