(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Demo data. In the real greeter these come from LightDM / AccountsService
     (see README: what LightDM actually provides).
     ------------------------------------------------------------------------ */
  const DEMO_USERS = [
    { id: 'amarjith', name: 'Amarjith', meta: 'Owner', session: 'gnome' },
    { id: 'dev', name: 'Dev', meta: 'Standard', session: 'hyprland' },
    { id: 'guest', name: 'Guest', meta: 'Guest session', session: 'gnome', passwordless: true },
    { id: 'mira', name: 'Mira', meta: 'Administrator', session: 'plasma' },
    { id: 'priya', name: 'Priya', meta: 'Standard', session: 'cosmic' },
    { id: 'noah', name: 'Noah', meta: 'Standard', session: 'sway' },
    { id: 'lena', name: 'Lena', meta: 'Standard', session: 'xfce' },
    { id: 'sam', name: 'Sam', meta: 'Standard', session: 'cinnamon' },
    { id: 'kai', name: 'Kai', meta: 'Standard', session: 'river' },
    { id: 'ada', name: 'Ada', meta: 'Administrator', session: 'lxqt' },
  ];

  const DEMO_SESSIONS = [
    { id: 'gnome', label: 'GNOME', full: 'GNOME 48', meta: 'GNOME 48 · Wayland' },
    { id: 'plasma', label: 'KDE Plasma', full: 'KDE Plasma 6.4', meta: 'KDE Plasma 6.4 · Wayland' },
    { id: 'hyprland', label: 'Hyprland', full: 'Hyprland 0.50', meta: 'Hyprland 0.50 · Wayland' },
    { id: 'sway', label: 'Sway', full: 'Sway 1.10', meta: 'Sway 1.10 · Wayland' },
    { id: 'xfce', label: 'Xfce', full: 'Xfce 4.20', meta: 'Xfce 4.20 · X11' },
    { id: 'cosmic', label: 'COSMIC', full: 'COSMIC Epoch 1', meta: 'COSMIC Epoch 1 · Wayland' },
    { id: 'cinnamon', label: 'Cinnamon', full: 'Cinnamon 6.4', meta: 'Cinnamon 6.4 · X11' },
    { id: 'budgie', label: 'Budgie', full: 'Budgie 10.9', meta: 'Budgie 10.9 · Wayland' },
    { id: 'mate', label: 'MATE', full: 'MATE 1.28', meta: 'MATE 1.28 · X11' },
    { id: 'lxqt', label: 'LXQt', full: 'LXQt 2.1', meta: 'LXQt 2.1 · Wayland' },
    { id: 'river', label: 'River', full: 'River 0.3', meta: 'River 0.3 · Wayland' },
  ];

  const DEMO_LAYOUTS = [
    { code: 'us', short: 'US', label: 'English (US)' },
    { code: 'gb', short: 'UK', label: 'English (UK)' },
    { code: 'de', short: 'DE', label: 'German' },
    { code: 'fr', short: 'FR', label: 'French' },
    { code: 'es', short: 'ES', label: 'Spanish' },
    { code: 'jp', short: 'JP', label: 'Japanese' },
  ];

  // Demo defaults. In a live LightDM session these lists come from theme-config.js
  // (favoriteUsers / favoriteSessions) plus optional [lumen] classic greeter config.
  const DEFAULT_PINNED = ['gnome', 'hyprland'];
  const DEFAULT_PINNED_USERS = ['amarjith'];
  const COLLAPSED_SLOTS = 5;
  const ACCOUNT_COLLAPSED_SLOTS = 5;
  const PIN_STORAGE_KEY = 'lumen.pinnedSessions.v1';
  const USER_PIN_STORAGE_KEY = 'lumen.pinnedUsers.v1';
  const LAST_SELECTION_STORAGE_KEY = 'lumen.lastSelection.v1';
  const GUEST_ID = '__guest__';

  /* Active data. Demo values are replaced by normalizeLiveGreeter() when window.lightdm exists. */
  let USERS = DEMO_USERS.map((user) => ({ ...user }));
  let SESSIONS = DEMO_SESSIONS.map((session) => ({ ...session, icon: session.id }));
  let LAYOUTS = DEMO_LAYOUTS.map((layout) => ({ ...layout }));

  /* Runtime state: demo (plain browser) or live (inside LightDM). */
  let runtime = {
    live: false,
    hostname: 'studio',
    allowManualLogin: true,
    caps: { shutdown: true, restart: true, suspend: true, hibernate: false },
  };
  let liveAuth = { phase: 'idle', secret: null, user: null, displayName: '', generation: 0 };

  function letterAvatar(letter, bg, shape, accent) {
    return `
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect width="64" height="64" fill="${bg}"/>
        <circle cx="51" cy="12" r="18" fill="${shape}"/>
        <circle cx="9" cy="57" r="17" fill="${accent}" opacity=".6"/>
        <text x="32" y="42" text-anchor="middle" font-family="Bricolage Grotesque, Onest, sans-serif" font-size="30" font-weight="700" fill="#FBF6ED">${letter}</text>
      </svg>`;
  }

  const AVATARS = {
    amarjith: `
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect width="64" height="64" fill="#F5A27B"/>
        <circle cx="50" cy="12" r="15" fill="#FFE3A4"/>
        <path d="M26 38h12v12H26z" fill="#9A5538"/>
        <path d="M5 64c2-9 9-14 19-15l8 8 8-8c10 1 17 6 19 15H5Z" fill="#1E4A40"/>
        <path d="M27 49l5 7 5-7" fill="none" stroke="#F8E9D2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M19.4 28.6c0-9.5 5.1-17.6 12.8-17.6 7.7 0 12.8 7.6 12.8 17.5 0 9.5-5.5 16.2-12.7 16.2-7.2 0-12.9-6.7-12.9-16.1Z" fill="#BE7650"/>
        <path d="M19 29.6c-1-12.2 5.2-20 13.5-20 8 0 13.4 5 13.8 13.8-3.6-4.2-8-5.2-14.2-3.8-4.8 1.1-8.6 4.5-13.1 10Z" fill="#221815"/>
        <circle cx="19.8" cy="34" r="2.2" fill="#BE7650"/>
        <circle cx="44.2" cy="34" r="2.2" fill="#BE7650"/>
        <path d="M26.8 30.8h2.2M35 30.8h2.2" fill="none" stroke="#2A1A14" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M29.6 37c1.6 1.2 3.2 1.2 4.8 0" fill="none" stroke="#7A3E2A" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="19.3" cy="39.6" r="1.4" fill="#FFE3A4"/>
      </svg>`,
    dev: `
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect width="64" height="64" fill="#3F7BD9"/>
        <circle cx="14" cy="13" r="15" fill="#8FC0FF"/>
        <path d="M26 38h12v12H26z" fill="#7A4A32"/>
        <path d="M5 64c2-9 9-14 19-15l8 8 8-8c10 1 17 6 19 15H5Z" fill="#FFD36E"/>
        <path d="M27 49l5 7 5-7" fill="none" stroke="#2A3F66" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="32" cy="28.5" rx="12.3" ry="15.5" fill="#8B5A3C"/>
        <path d="M19.7 27c-1-10.7 5-18.3 12.8-18.3 7.7 0 13 5.8 12.8 15.8-3.5-3-7.2-4.2-11.4-3.7-5 .6-9.2 2.7-14.2 6.2Z" fill="#1E1716"/>
        <circle cx="26.6" cy="30.2" r="4.4" fill="none" stroke="#17251F" stroke-width="1.7"/>
        <circle cx="37.4" cy="30.2" r="4.4" fill="none" stroke="#17251F" stroke-width="1.7"/>
        <path d="M31 30.2h1.9" fill="none" stroke="#17251F" stroke-width="1.7"/>
        <path d="M29.4 37.3c1.6 1.3 3.4 1.3 5.1 0" fill="none" stroke="#5A2F1E" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`,
    guest: `
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect width="64" height="64" fill="#D6EC7F"/>
        <circle cx="50" cy="13" r="16" fill="#F7F2D9"/>
        <path d="M5 64c2-9 9-14 19-15l8 8 8-8c10 1 17 6 19 15H5Z" fill="#2F7C57"/>
        <path d="M26 37h12v12H26z" fill="#D99E78"/>
        <circle cx="15.5" cy="13" r="7" fill="#8B4B7A"/>
        <circle cx="32" cy="28.5" r="14.5" fill="#F3CFAE"/>
        <path d="M17.6 25.5c1-9 7-14.5 15-14.5 9 0 13.5 5.2 14.2 14.5-4-3.2-8.2-4.2-14.2-4.2-6 0-10.7 1.2-15 4.2Z" fill="#8B4B7A"/>
        <circle cx="26.6" cy="30" r="1.5" fill="#2A1D22"/>
        <circle cx="37.4" cy="30" r="1.5" fill="#2A1D22"/>
        <circle cx="22.2" cy="34.8" r="2.2" fill="#F0A489" opacity=".7"/>
        <circle cx="41.8" cy="34.8" r="2.2" fill="#F0A489" opacity=".7"/>
        <path d="M28 36.4c2.4 1.9 5.6 1.9 8 0" fill="none" stroke="#9C513B" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`,
    mira: `
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect width="64" height="64" fill="#AF98E8"/>
        <circle cx="14" cy="48" r="18" fill="#CDBBF6"/>
        <path d="M26 38h12v12H26z" fill="#D99B76"/>
        <path d="M5 64c2-9 9-14 19-15l8 8 8-8c10 1 17 6 19 15H5Z" fill="#F2B544"/>
        <path d="M27 49l5 7 5-7" fill="none" stroke="#5A3B1C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="32" cy="9.6" r="6.6" fill="#3B234A"/>
        <ellipse cx="32" cy="29" rx="12" ry="15.5" fill="#F0C5A4"/>
        <path d="M19 30c-1.5-12 5-20 13.5-19.5C40 11 45 17 44.7 30c-2.5-3-4.5-6-5.8-10-4.5 4.3-10.7 7.3-19.9 10Z" fill="#3B234A"/>
        <circle cx="26.5" cy="30" r="1.4" fill="#2A1A22"/>
        <circle cx="37.5" cy="30" r="1.4" fill="#2A1A22"/>
        <path d="M28 36.5c2.4 1.9 5.2 1.9 7.6 0" fill="none" stroke="#A65F4C" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="19.8" cy="36.2" r="1.8" fill="#FFE29A"/>
        <circle cx="44.2" cy="36.2" r="1.8" fill="#FFE29A"/>
      </svg>`,
    priya: letterAvatar('P', '#74455F', '#A26A82', '#F0B36A'),
    noah: letterAvatar('N', '#2C6B5D', '#509482', '#F2C46B'),
    lena: letterAvatar('L', '#A8662A', '#D48F4A', '#F6D08F'),
    sam: letterAvatar('S', '#345F9B', '#5E8BCA', '#F2B56B'),
    kai: letterAvatar('K', '#A84C62', '#D07488', '#F5C7A6'),
    ada: letterAvatar('A', '#566F3E', '#7F9B5C', '#F2D58A'),
  };

  const POWER_COPY = {
    restart: {
      icon: '#i-rotate',
      title: 'Restart this computer?',
      body: 'The system will restart and come back to this sign-in screen.',
      confirm: 'Restart',
      tone: 'default',
      busyTitle: 'Restarting…',
      busyText: 'Lumen will be back in a moment.',
    },
    shutdown: {
      icon: '#i-power',
      title: 'Shut down this computer?',
      body: 'All users are signed out. The system will power off safely.',
      confirm: 'Shut down',
      tone: 'danger',
      busyTitle: 'Powering off…',
      busyText: 'Closing applications and services.',
    },
    suspend: {
      icon: '#i-moon',
      title: 'Suspend this computer?',
      body: 'Everything is locked while suspended. Press any key or click to wake.',
      confirm: 'Suspend',
      tone: 'default',
      busyTitle: 'Suspended',
      busyText: 'Click anywhere or press any key to wake.',
    },
    hibernate: {
      icon: '#i-moon',
      title: 'Hibernate this computer?',
      body: 'The current state is saved to disk and the computer powers off. Press the power button to resume.',
      confirm: 'Hibernate',
      tone: 'default',
      busyTitle: 'Hibernating…',
      busyText: 'Saving the session to disk. The greeter will return when you wake the computer.',
    },
  };

  const TTY_BANNER = [
    'Fedora Linux 42 (Workstation Edition)',
    'Kernel 6.16.4-200.fc42.x86_64 on an x86_64 (tty2)',
    '',
    '',
  ].join('\n');

  /* ------------------------------------------------------------------------
     Element lookup
     ------------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);

  const el = {
    layoutBtn: $('layoutBtn'), layoutLabel: $('layoutLabel'), layoutPop: $('layoutPop'), layoutList: $('layoutList'),
    batteryBtn: $('batteryBtn'), batteryPop: $('batteryPop'),
    powerBtn: $('powerBtn'), powerPop: $('powerPop'), ttyMenuItem: $('ttyMenuItem'),

    footer: $('footer'), toolsDivider: $('toolsDivider'), infoDialog: $('infoDialog'), infoTitle: $('infoTitle'), infoBody: $('infoBody'),
    passwordLabel: $('passwordLabel'), authMessage: $('authMessage'),
    menuHost: $('menuHost'), hibernateItem: $('hibernateItem'),
    batteryChipLabel: $('batteryChipLabel'), batteryPopSub: $('batteryPopSub'), batteryBigNum: $('batteryBigNum'),
    batteryBigTime: $('batteryBigTime'), batteryMeter: $('batteryMeter'), batteryMeterFill: $('batteryMeterFill'),
    batteryMode: $('batteryMode'), batteryHealth: $('batteryHealth'),

    loginForm: $('loginForm'), userGrid: $('userGrid'), accountsActions: $('accountsActions'),
    otherUserCard: $('otherUserCard'), otherUserBtn: $('otherUserBtn'),
    accountsMoreBtn: $('accountsMoreBtn'), accountsMoreLabel: $('accountsMoreLabel'), accountsMoreIcon: $('accountsMoreIcon'),
    otherFields: $('otherFields'), usernameInput: $('usernameInput'), usernameField: $('usernameField'),
    usernameError: $('usernameError'), sessionGrid: $('sessionGrid'), sessionMeta: $('sessionMeta'),
    desktopMoreBtn: $('desktopMoreBtn'), desktopMoreLabel: $('desktopMoreLabel'), desktopMoreIcon: $('desktopMoreIcon'),
    passwordBlock: document.querySelector('.password-block'), passwordInput: $('passwordInput'),
    passwordField: $('passwordField'), passwordError: $('passwordError'),
    capsHint: $('capsHint'), revealBtn: $('revealBtn'), revealIcon: $('revealIcon'),
    submitBtn: $('submitBtn'), submitLabel: $('submitLabel'),

    confirmDialog: $('confirmDialog'), confirmIcon: $('confirmIcon'), confirmTitle: $('confirmTitle'),
    confirmBody: $('confirmBody'), confirmAction: $('confirmAction'),

    ttyScreen: $('ttyScreen'), ttyLog: $('ttyLog'), ttyForm: $('ttyForm'), ttyPrompt: $('ttyPrompt'),
    ttyInput: $('ttyInput'), ttyExit: $('ttyExit'),

    sessionScreen: $('sessionScreen'), sessionCore: $('sessionCore'), sessionAvatar: $('sessionAvatar'),
    sessionChipIcon: $('sessionChipIcon'), sessionChipText: $('sessionChipText'), sessionTitle: $('sessionTitle'),
    sessionBody: $('sessionBody'), sessionLoader: $('sessionLoader'), sessionReturn: $('sessionReturn'), sessionNote: $('sessionNote'),

    powerScreen: $('powerScreen'), powerRing: $('powerRing'), powerScreenIcon: $('powerScreenIcon'),
    powerTitle: $('powerTitle'), powerText: $('powerText'), powerReturn: $('powerReturn'),

    clockTime: $('clockTime'), clockDate: $('clockDate'), announcer: $('announcer'),
    page: document.querySelector('.page'),
  };

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  function loadPinned(key, validIds, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return [...fallback];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id, index, list) => validIds.includes(id) && list.indexOf(id) === index);
      }
    } catch {
      /* Storage can be unavailable in kiosk WebKit profiles; fall back to defaults. */
    }
    return [...fallback];
  }

  function savePinned(key, list) {
    try {
      window.localStorage.setItem(key, JSON.stringify(list));
    } catch {
      /* Non-fatal in the prototype. */
    }
  }

  function loadLastSelection() {
    try {
      const raw = window.localStorage.getItem(LAST_SELECTION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object'
        && typeof parsed.userId === 'string' && typeof parsed.sessionId === 'string') {
        return { userId: parsed.userId, sessionId: parsed.sessionId };
      }
    } catch {
      /* Storage may be unavailable in locked-down WebKit profiles. */
    }
    return null;
  }

  function rememberLastSelection() {
    if (!runtime.live || !state) return;
    try {
      window.localStorage.setItem(LAST_SELECTION_STORAGE_KEY, JSON.stringify({
        userId: state.userId || '',
        sessionId: state.sessionId || '',
      }));
    } catch {
      /* Non-fatal: LightDM hints and AccountsService still provide fallbacks. */
    }
  }

  let state;

  const ttyState = { step: 'login', login: '' };

  let openPopoverName = null;
  let signInTimer = null;
  let ttyTimer = null;
  let announceTimer = null;
  let sessionTimers = [];
  let powerTimers = [];

  const getCurrentUser = () => USERS.find((user) => user.id === state.userId) || USERS[0] || null;
  const getSession = (id = state.sessionId) => SESSIONS.find((session) => session.id === id)
    || SESSIONS[0]
    || { id: 'default', key: '', label: 'Default session', full: 'Default session', meta: 'Default session', icon: 'generic' };
  const getLayout = (code = state.layoutCode) => LAYOUTS.find((layout) => layout.code === code) || LAYOUTS[0] || null;

  const POPOVERS = {
    layout: { btn: el.layoutBtn, pop: el.layoutPop },
    battery: { btn: el.batteryBtn, pop: el.batteryPop },
    power: { btn: el.powerBtn, pop: el.powerPop },
  };

  /* ------------------------------------------------------------------------
     LightDM bridge
     Supports classic lightdm-webkit2-greeter 2.2.x (global callbacks, file://
     scripts, string layouts) and web-greeter / nody-greeter (Qt signals,
     start_session, dict layouts, battery_data).
     ------------------------------------------------------------------------ */
  let infoReturnFocus = null;

  function greeterConfig() {
    return (window.LUMEN_CONFIG && typeof window.LUMEN_CONFIG === 'object') ? window.LUMEN_CONFIG : {};
  }

  function toList(value) {
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
    if (typeof value === 'string') return value.split(/[,\s]+/).map((item) => item.trim()).filter(Boolean);
    return [];
  }

  function uniqueList(list) {
    return list.filter((item, index) => list.indexOf(item) === index);
  }

  function readClassicConfig(key) {
    try {
      const cfg = window.config || window.greeter_config;
      if (cfg && typeof cfg.get_str === 'function') return cfg.get_str('lumen', key) || '';
    } catch { /* Not the classic greeter config object. */ }
    return '';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function normalizeLiveUser(raw, index) {
    const username = String(raw.username || raw.name || '').trim();
    const displayName = String(raw.display_name || raw.real_name || username || 'User').trim();
    const image = typeof raw.image === 'string' ? raw.image.trim() : '';
    return {
      id: username || `user-${index + 1}`,
      username: username || `user-${index + 1}`,
      name: displayName || username || 'User',
      meta: raw.logged_in ? 'Signed in' : 'Account',
      session: raw.session || '',
      image,
      guest: false,
      passwordless: false,
    };
  }

  function inferSessionIcon(raw) {
    const hay = `${raw.key || ''} ${raw.name || ''} ${raw.comment || ''}`.toLowerCase();
    if (/gnome|ubuntu/.test(hay)) return 'gnome';
    if (/plasma|kde/.test(hay)) return 'plasma';
    if (/hyprland/.test(hay)) return 'hyprland';
    if (/sway/.test(hay)) return 'sway';
    if (/xfce/.test(hay)) return 'xfce';
    if (/cosmic/.test(hay)) return 'cosmic';
    if (/cinnamon/.test(hay)) return 'cinnamon';
    if (/budgie/.test(hay)) return 'budgie';
    if (/\bmate\b/.test(hay)) return 'mate';
    if (/lxqt|lxde/.test(hay)) return 'lxqt';
    if (/river/.test(hay)) return 'river';
    return 'generic';
  }

  function liveSessionMeta(raw, label) {
    const comment = String(raw.comment || '').trim();
    const hay = `${raw.key || ''} ${raw.name || ''} ${raw.comment || ''}`.toLowerCase();
    let hint = '';
    if (/wayland|wlroots|hyprland|sway|river|cosmic/.test(hay)) hint = 'Wayland';
    else if (/xorg|x11|xsession/.test(hay)) hint = 'X11';

    const labelHasHint = hint === 'Wayland' ? /wayland/i.test(label)
      : hint === 'X11' ? /xorg|x11/i.test(label) : false;

    if (comment && comment.toLowerCase() !== label.toLowerCase() && !labelHasHint) {
      return hint && !new RegExp(hint, 'i').test(comment) ? `${comment} · ${hint}` : comment;
    }
    if (hint && !labelHasHint) return `${label} · ${hint}`;
    return label;
  }

  function normalizeLiveSession(raw, index) {
    const key = String(raw.key || raw.id || `session-${index + 1}`);
    const name = String(raw.name || key).trim() || key;
    return {
      id: key,
      key,
      label: name,
      full: name,
      meta: liveSessionMeta(raw, name),
      icon: inferSessionIcon(raw),
    };
  }

  function normalizeLiveLayouts(lightdm) {
    const rawLayouts = Array.isArray(lightdm.layouts) ? lightdm.layouts : [];
    return rawLayouts.filter(Boolean).map((raw, index) => {
      const name = String(raw.name || raw.short_description || `layout-${index + 1}`);
      const label = String(raw.description || raw.short_description || raw.name || name);
      const code = (name.replace(/[^a-z0-9]/gi, '').slice(0, 2) || label.replace(/[^a-z0-9]/gi, '').slice(0, 2) || 'KB').toUpperCase();
      return { code: name, short: code, label, raw };
    });
  }

  function currentLiveLayoutName(lightdm) {
    try {
      const current = lightdm.layout;
      if (current && typeof current === 'object') return String(current.name || '');
      return String(current || '');
    } catch { return ''; }
  }

  function normalizeLiveGreeter(lightdm) {
    const hideUsers = Boolean(lightdm.hide_users === true || lightdm.hide_users_hint === true);
    let allowManualLogin = lightdm.show_manual_login_hint !== false;

    runtime = {
      live: true,
      lightdm,
      hostname: String(lightdm.hostname || 'localhost'),
      allowManualLogin,
      caps: {
        shutdown: lightdm.can_shutdown === true,
        restart: lightdm.can_restart === true,
        suspend: lightdm.can_suspend === true,
        hibernate: lightdm.can_hibernate === true,
      },
    };

    const rawUsers = Array.isArray(lightdm.users) ? lightdm.users.slice() : [];
    let liveUsers = rawUsers.map(normalizeLiveUser).filter((user) => user.username);
    if (hideUsers) liveUsers = liveUsers.filter((user) => user.guest);
    if (lightdm.has_guest_account === true) {
      liveUsers.push({
        id: GUEST_ID, username: '', name: 'Guest', meta: 'Guest session', session: '',
        image: '', guest: true, passwordless: true,
      });
    }
    USERS = liveUsers;
    if (!USERS.length) {
      runtime.allowManualLogin = true;
      allowManualLogin = true;
    }

    const rawSessions = Array.isArray(lightdm.sessions) ? lightdm.sessions.slice() : [];
    let liveSessions = rawSessions.map(normalizeLiveSession);
    if (!liveSessions.length) {
      const fallbackKey = String(lightdm.default_session || '');
      liveSessions = [{
        id: fallbackKey || 'default',
        key: fallbackKey,
        label: fallbackKey ? 'Default session' : 'Session',
        full: fallbackKey || 'System default session',
        meta: fallbackKey ? `${fallbackKey} · System default` : 'System default session',
        icon: 'generic',
      }];
    }
    SESSIONS = liveSessions;
    LAYOUTS = normalizeLiveLayouts(lightdm);
  }

  function setupDemoRuntime() {
    runtime = {
      live: false,
      lightdm: null,
      hostname: 'studio',
      allowManualLogin: true,
      caps: { shutdown: true, restart: true, suspend: true, hibernate: false },
    };
    USERS = DEMO_USERS.map((user) => ({ ...user }));
    SESSIONS = DEMO_SESSIONS.map((session) => ({ ...session, icon: session.id }));
    LAYOUTS = DEMO_LAYOUTS.map((layout) => ({ ...layout }));
  }

  function buildInitialState() {
    const config = greeterConfig();
    const live = runtime.live;
    const validUserIds = USERS.map((user) => user.id);
    const validSessionIds = SESSIONS.map((session) => session.id);
    const lastSelection = live ? loadLastSelection() : null;

    const configUsers = uniqueList([...toList(config.favoriteUsers), ...toList(readClassicConfig('favorite_users'))])
      .filter((id) => validUserIds.includes(id));
    const configSessions = uniqueList([...toList(config.favoriteSessions), ...toList(readClassicConfig('favorite_sessions'))])
      .filter((id) => validSessionIds.includes(id));

    const defaultPinnedUsers = live
      ? configUsers
      : (configUsers.length ? configUsers : DEFAULT_PINNED_USERS.filter((id) => validUserIds.includes(id)));
    const defaultPinnedSessions = live
      ? configSessions
      : (configSessions.length ? configSessions : DEFAULT_PINNED.filter((id) => validSessionIds.includes(id)));

    const pinnedUsers = loadPinned(USER_PIN_STORAGE_KEY, validUserIds, defaultPinnedUsers)
      .filter((id) => validUserIds.includes(id));
    const pinnedSessions = loadPinned(PIN_STORAGE_KEY, validSessionIds, defaultPinnedSessions)
      .filter((id) => validSessionIds.includes(id));

    const preferred = live && runtime.lightdm ? String(runtime.lightdm.default_session || '') : '';
    const defaultSessionId = SESSIONS.some((session) => session.id === preferred) ? preferred : SESSIONS[0].id;

    const userSessions = {};
    USERS.forEach((user) => {
      userSessions[user.id] = user.session && validSessionIds.includes(user.session) ? user.session : defaultSessionId;
    });

    let userId = '';
    let sessionId = defaultSessionId;

    if (live && runtime.lightdm) {
      const ldm = runtime.lightdm;
      // The last account + desktop chosen in this greeter win over LightDM hints,
      // as long as both still exist on the system.
      const rememberedUser = lastSelection && validUserIds.includes(lastSelection.userId)
        ? lastSelection.userId : null;

      if (rememberedUser) {
        userId = rememberedUser;
      } else {
        const guestSelected = (ldm.select_guest_hint === true || ldm.select_guest === true)
          && USERS.some((user) => user.id === GUEST_ID);
        if (guestSelected) {
          userId = GUEST_ID;
        } else {
          const wanted = String(ldm.select_user_hint || ldm.select_user || '');
          const match = USERS.find((user) => user.id === wanted && !user.guest)
            || USERS.find((user) => !user.guest)
            || USERS[0];
          userId = match ? match.id : '';
        }
      }

      const rememberedSession = lastSelection
        && lastSelection.userId === userId
        && validSessionIds.includes(lastSelection.sessionId)
        ? lastSelection.sessionId : null;
      sessionId = rememberedSession || userSessions[userId] || defaultSessionId;
    } else {
      userId = USERS.some((user) => user.id === 'amarjith') ? 'amarjith' : (USERS[0] ? USERS[0].id : '');
      sessionId = userSessions[userId] || defaultSessionId;
    }

    // Keep the pair consistent within this greeter session too (per-account desktop memory).
    if (userId) userSessions[userId] = sessionId;

    let layoutCode = LAYOUTS[0] ? LAYOUTS[0].code : '';
    if (live && runtime.lightdm) {
      const current = currentLiveLayoutName(runtime.lightdm);
      const found = LAYOUTS.find((layout) => layout.code === current);
      if (found) layoutCode = found.code;
    }

    return {
      userId,
      sessionId,
      userSessions,
      pinnedUsers,
      userExpanded: false,
      pinnedSessions,
      desktopExpanded: false,
      layoutCode,
      mode: USERS.length ? 'accounts' : 'other',
      signingIn: false,
      passwordVisible: false,
      pendingPower: null,
      powerAction: null,
      powerSettled: false,
    };
  }

  /* ---------- Avatar helpers (live LightDM user images with SVG fallback) ---------- */
  function fallbackAvatar(user, displayName) {
    if (!runtime.live && user && AVATARS[user.id]) return AVATARS[user.id];
    return initialAvatar((user && (user.name || user.username)) || displayName || 'User');
  }

  function avatarMarkup(user, displayName) {
    const fallback = fallbackAvatar(user, displayName);
    if (user && user.image) {
      return `<span class="avatar__fallback">${fallback}</span><img class="avatar__img" src="${escapeHtml(user.image)}" alt="" data-avatar-img>`;
    }
    return fallback;
  }

  function bindAvatarErrors(container) {
    if (!container) return;
    container.querySelectorAll('img[data-avatar-img]').forEach((img) => {
      img.addEventListener('error', () => img.remove(), { once: true });
    });
  }

  /* ---------- Live backend primitives ---------- */
  function backendStartSession(session) {
    const ldm = runtime.lightdm;
    if (!ldm) return false;
    const fn = ldm.start_session_sync || ldm.start_session;
    if (typeof fn !== 'function') return false;
    const key = session && (session.key || session.id);
    try {
      return fn.call(ldm, key || null) !== false;
    } catch (error) {
      console.error('Lumen: LightDM could not start the session', error);
      return false;
    }
  }

  function backendPower(action) {
    const ldm = runtime.lightdm;
    if (!ldm || typeof ldm[action] !== 'function') return false;
    try {
      return ldm[action]() !== false;
    } catch (error) {
      console.error(`Lumen: LightDM ${action} failed`, error);
      return false;
    }
  }

  function backendSetLayout(layout) {
    const ldm = runtime.lightdm;
    if (!ldm || !layout) return;
    try {
      const current = ldm.layout;
      if (current && typeof current === 'object') {
        const raw = layout.raw || {};
        ldm.layout = {
          name: raw.name || layout.code,
          description: raw.description || layout.label,
          short_description: raw.short_description || layout.code,
        };
      } else {
        ldm.layout = layout.code;
      }
    } catch (error) {
      console.warn('Lumen: could not change the keyboard layout', error);
    }
  }

  function cancelLiveAuthentication() {
    if (!runtime.live) return;
    const wasActive = liveAuth.phase !== 'idle';
    liveAuth = { phase: 'idle', secret: null, user: null, displayName: '', generation: liveAuth.generation + 1 };
    try {
      if (wasActive && runtime.lightdm && typeof runtime.lightdm.cancel_authentication === 'function') {
        runtime.lightdm.cancel_authentication();
      }
    } catch (error) {
      console.warn('Lumen: cancel_authentication failed', error);
    }
  }

  function resetLivePromptUi() {
    el.passwordLabel.textContent = 'Password';
    el.passwordInput.placeholder = 'Enter your password';
    el.passwordInput.removeAttribute('aria-label');
    el.revealBtn.hidden = false;
  }

  function clearAuthMessage() {
    el.authMessage.hidden = true;
    el.authMessage.textContent = '';
    el.authMessage.classList.remove('is-error');
  }

  function failLiveAuth(message) {
    liveAuth.phase = 'idle';
    liveAuth.secret = null;
    setSubmitting(false);
    resetLivePromptUi();
    resetPasswordReveal();
    el.passwordInput.value = '';
    setFieldError('password', message || 'Authentication failed. Try again.');
    el.passwordInput.focus({ preventScroll: true });
  }

  function handleShowPrompt(text, type) {
    if (!runtime.live) return;
    const prompt = String(text == null ? '' : text).trim() || 'Password:';

    if (liveAuth.phase === 'starting') {
      // First PAM prompt after authenticate(): answer automatically with the typed password.
      liveAuth.phase = 'authenticating';
      const secret = liveAuth.secret == null ? '' : liveAuth.secret;
      liveAuth.secret = null;
      try {
        runtime.lightdm.respond(secret);
      } catch (error) {
        console.error('Lumen: respond failed', error);
        failLiveAuth('Authentication failed. Try again.');
      }
      return;
    }

    if (liveAuth.phase === 'authenticating' || liveAuth.phase === 'extra') {
      // A second/additional PAM prompt (OTP, token, password change…). Ask the user and respond on next submit.
      liveAuth.phase = 'extra';
      const label = prompt.replace(/[:：]\s*$/, '') || 'Response';
      el.passwordLabel.textContent = label;
      el.passwordInput.placeholder = `Enter ${label.toLowerCase()}`;
      el.passwordInput.setAttribute('aria-label', label);
      el.passwordInput.value = '';
      clearErrors();
      setSubmitting(false);
      el.submitBtn.disabled = false;
      el.submitLabel.textContent = 'Continue';
      el.passwordInput.focus({ preventScroll: true });
      announce(`${label}. Enter your response.`);
    }
  }

  function handleShowMessage(text, type) {
    if (!runtime.live) return;
    const message = String(text == null ? '' : text).trim();
    if (!message) return;
    const kind = String(type == null ? '' : type).toLowerCase();
    el.authMessage.textContent = message;
    el.authMessage.classList.toggle('is-error', kind === 'error' || kind === 'warning');
    el.authMessage.hidden = false;
  }

  function beginLiveSession(auth) {
    const session = getSession();
    if (auth && auth.user) rememberLastSelection();

    // No separate full-screen welcome overlay in live mode: it would flash dark for a
    // moment before the desktop's own splash/compositor appears. Keep the greeter
    // visible and show progress on the primary button while LightDM takes over.
    setSubmitting(true);
    el.submitLabel.textContent = `Starting ${session.label}…`;
    el.sessionScreen.hidden = true;
    syncBodyLock();
    announce(`Starting ${session.meta}.`);

    // Give the browser one frame to paint the button state before start_session blocks.
    sessionTimers.push(window.setTimeout(() => {
      const started = backendStartSession(session);
      if (started === false) {
        setSubmitting(false);
        const target = state.mode === 'other'
          ? el.usernameInput
          : isPasswordless() ? el.submitBtn : el.passwordInput;
        showInfo('Could not start session', `LightDM could not start ${session.full}. Try choosing another desktop or sign in again.`, target);
      }
      // On success LightDM stops/switches away from the greeter; nothing else to paint.
    }, 60));
  }

  function handleLiveAuthComplete() {
    if (!runtime.live) return;
    if (liveAuth.phase === 'idle') return; // e.g. completion caused by cancel_authentication()

    const authenticated = Boolean(runtime.lightdm && runtime.lightdm.is_authenticated);
    if (authenticated) {
      const auth = liveAuth;
      liveAuth = { phase: 'idle', secret: null, user: null, displayName: '', generation: liveAuth.generation + 1 };
      clearErrors();
      clearAuthMessage();
      beginLiveSession(auth);
      return;
    }

    liveAuth.phase = 'idle';
    liveAuth.secret = null;
    resetLivePromptUi();
    resetPasswordReveal();
    el.passwordInput.value = '';
    clearAuthMessage();
    setSubmitting(false);
    setFieldError('password', 'Incorrect password. Try again.');
    el.passwordInput.focus({ preventScroll: true });
    announce('Authentication failed. Try again.');
  }

  function installLightdmCallbacks() {
    // Classic lightdm-webkit2-greeter calls these globals directly.
    window.show_prompt = handleShowPrompt;
    window.show_message = handleShowMessage;
    window.authentication_complete = handleLiveAuthComplete;
    window.autologin_timer_expired = function () {};

    // web-greeter / nody-greeter expose Qt-style signals with .connect().
    const ldm = runtime.lightdm;
    if (!ldm) return;
    const connect = (signal, handler) => {
      try {
        if (signal && typeof signal.connect === 'function') signal.connect(handler);
      } catch (error) {
        console.warn('Lumen: could not connect LightDM signal', error);
      }
    };
    connect(ldm.show_prompt, (text, type) => handleShowPrompt(text, type));
    connect(ldm.show_message, (text, type) => handleShowMessage(text, type));
    connect(ldm.authentication_complete, () => handleLiveAuthComplete());
    connect(ldm.autologin_timer_expired, () => {});
    // web-greeter emits `reset` when a greeter reused after a session should return to its sign-in state.
    connect(ldm.reset, () => {
      window.setTimeout(() => {
        if (state && state.signingIn) returnToGreeter({ focus: true });
      }, 80);
    });
  }

  function handleLiveSubmit() {
    clearAuthMessage();

    // Responding to an additional PAM prompt (OTP, token, password change…).
    if (liveAuth.phase === 'extra') {
      if (!el.passwordInput.value) {
        setFieldError('password', 'Enter your response to continue.');
        el.passwordInput.focus();
        return;
      }
      clearErrors();
      const value = el.passwordInput.value;
      el.passwordInput.value = '';
      resetPasswordReveal();
      setSubmitting(true);
      liveAuth.phase = 'authenticating';
      try {
        runtime.lightdm.respond(value);
      } catch (error) {
        console.error('Lumen: respond failed', error);
        failLiveAuth('Authentication failed. Try again.');
      }
      return;
    }

    let user = null;
    let displayName = '';
    let username = '';

    if (state.mode === 'other') {
      username = el.usernameInput.value.trim();
      if (!username) {
        setFieldError('username', 'Enter your username to continue.');
        el.usernameInput.focus();
        return;
      }
      displayName = username;
    } else {
      user = getCurrentUser();
      if (!user) {
        setMode('other');
        return;
      }
      username = user.username || user.id;
      displayName = user.name;
    }

    const guest = Boolean(user && user.guest);
    const passwordless = guest || Boolean(user && user.passwordless);

    if (!passwordless && !el.passwordInput.value) {
      setFieldError('password', 'Enter your password to continue.');
      el.passwordInput.focus();
      return;
    }

    clearErrors();
    const secret = passwordless ? '' : el.passwordInput.value;
    el.passwordInput.value = '';
    resetPasswordReveal();
    liveAuth = {
      phase: 'starting',
      secret,
      user,
      displayName,
      guest,
      generation: liveAuth.generation + 1,
    };
    setSubmitting(true);

    try {
      if (guest) runtime.lightdm.authenticate_as_guest();
      else runtime.lightdm.authenticate(username);
    } catch (error) {
      console.error('Lumen: authenticate failed', error);
      failLiveAuth('Could not start authentication. Try again.');
    }
  }

  /* ---------- Live top-bar data: battery + host hooks ---------- */
  function readBatteryData() {
    const host = window.lumenHost;
    if (host && host.battery && typeof host.battery === 'object') {
      return host.battery;
    }
    const ldm = runtime.lightdm;
    if (ldm && ldm.battery_data && typeof ldm.battery_data === 'object') {
      const data = ldm.battery_data;
      if (data.level !== undefined || data.percent !== undefined) {
        return {
          percent: data.level !== undefined ? data.level : data.percent,
          state: data.status || (data.ac_status ? 'Charging' : 'Discharging'),
          timeLeft: data.time || '',
          mode: data.mode || '',
          health: data.health || (data.capacity ? `${data.capacity}%` : ''),
        };
      }
    }
    return null;
  }

  function applyLiveBattery(data) {
    const percent = Math.max(0, Math.min(100, Math.round(Number(data.percent) || 0)));
    const stateText = String(data.state || 'Battery');
    const timeLeft = String(data.timeLeft || '');
    const mode = String(data.mode || '');
    const health = String(data.health || '');

    el.batteryChipLabel.textContent = `${percent}%`;
    el.batteryBtn.setAttribute('aria-label', `Battery, ${percent} percent`);
    el.batteryPopSub.textContent = mode ? `${stateText} · ${mode}` : stateText;
    el.batteryBigNum.textContent = `${percent}%`;
    el.batteryBigTime.textContent = timeLeft;
    el.batteryMeter.setAttribute('aria-valuenow', String(percent));
    el.batteryMeterFill.style.width = `${percent}%`;
    el.batteryMode.textContent = mode || '—';
    el.batteryHealth.textContent = health || '—';
  }

  function applyRuntimeUi() {
    const live = runtime.live;
    document.body.classList.toggle('lumen-live', live);
    el.footer.hidden = live;
    el.menuHost.textContent = runtime.hostname || 'localhost';

    // Power menu items follow LightDM's can_* capabilities.
    const powerButtons = {
      restart: el.powerPop.querySelector('[data-power="restart"]'),
      shutdown: el.powerPop.querySelector('[data-power="shutdown"]'),
      suspend: el.powerPop.querySelector('[data-power="suspend"]'),
      hibernate: el.hibernateItem,
    };
    if (live) {
      Object.entries(powerButtons).forEach(([action, button]) => {
        if (button) button.hidden = !runtime.caps[action];
      });
    } else {
      powerButtons.hibernate.hidden = true;
    }

    // Keyboard layout pill: hidden when LightDM has no layouts (or we are live without any).
    el.layoutBtn.hidden = live && LAYOUTS.length === 0;

    // Battery: demo mock stays in demo mode; live mode only appears with real data.
    if (live) {
      const battery = readBatteryData();
      if (!battery) {
        el.batteryBtn.hidden = true;
        el.toolsDivider.hidden = true;
      } else {
        applyLiveBattery(battery);
      }
    }

    if (live && !runtime.allowManualLogin) el.otherUserCard.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------------ */
  function announce(message) {
    window.clearTimeout(announceTimer);
    el.announcer.textContent = '';
    announceTimer = window.setTimeout(() => { el.announcer.textContent = message; }, 30);
  }

  function syncBodyLock() {
    const locked = !el.ttyScreen.hidden || !el.sessionScreen.hidden || !el.powerScreen.hidden
      || el.confirmDialog.open || el.infoDialog.open;
    document.body.classList.toggle('is-locked', locked);
    if (el.page) el.page.inert = locked;
  }

  function showInfo(title, body, returnFocusEl) {
    if (el.confirmDialog.open) el.confirmDialog.close('cancel');
    const active = document.activeElement;
    infoReturnFocus = returnFocusEl || (active && active !== document.body && !el.infoDialog.contains(active) ? active : null);
    el.infoTitle.textContent = title;
    el.infoBody.textContent = body;
    if (!el.infoDialog.open) {
      if (typeof el.infoDialog.showModal === 'function') el.infoDialog.showModal();
      else el.infoDialog.setAttribute('open', '');
    }
    syncBodyLock();
  }

  el.infoDialog.addEventListener('close', () => {
    syncBodyLock();
    const fallback = isPasswordless() ? el.submitBtn : (state.mode === 'other' ? el.usernameInput : el.passwordInput);
    const preferred = infoReturnFocus;
    infoReturnFocus = null;
    const focusTarget = () => {
      if (document.body.classList.contains('is-locked')) return;
      const validPreferred = preferred && document.contains(preferred) && !preferred.closest('[hidden]') && !preferred.disabled;
      const target = validPreferred ? preferred : fallback;
      if (target && document.contains(target) && !target.disabled && !target.closest('[hidden]')) {
        target.focus({ preventScroll: true });
      }
    };
    // Some engines restore dialog focus asynchronously after the close event; re-assert briefly.
    window.requestAnimationFrame(focusTarget);
    window.setTimeout(focusTarget, 60);
  });

  el.infoDialog.addEventListener('click', (event) => {
    if (event.target === el.infoDialog) el.infoDialog.close('ok');
  });

  function clearSessionTimers() {
    sessionTimers.forEach((id) => window.clearTimeout(id));
    sessionTimers = [];
  }

  function clearPowerTimers() {
    powerTimers.forEach((id) => window.clearTimeout(id));
    powerTimers = [];
  }

  function clearTtyTimer() {
    window.clearTimeout(ttyTimer);
    ttyTimer = null;
  }

  function escapeInitial(name) {
    const match = String(name).trim().match(/[A-Za-z0-9]/);
    return match ? match[0].toUpperCase() : '?';
  }

  function initialAvatar(name) {
    const palettes = [
      ['#74455F', '#A26A82', '#F0B36A'],
      ['#2C6B5D', '#509482', '#F2C46B'],
      ['#345F9B', '#5E8BCA', '#F2B56B'],
      ['#A8662A', '#D48F4A', '#F6D08F'],
      ['#566F3E', '#7F9B5C', '#F2D58A'],
      ['#5B4A91', '#8673C1', '#F4B88A'],
      ['#A84C62', '#D07488', '#F5C7A6'],
      ['#245045', '#3B6C5E', '#E9B56B'],
    ];
    let hash = 0;
    for (const ch of String(name || 'User')) hash = ((hash * 31) + ch.charCodeAt(0)) >>> 0;
    const [bg, shape, accent] = palettes[hash % palettes.length];
    return letterAvatar(escapeInitial(name), bg, shape, accent);
  }

  /* ------------------------------------------------------------------------
     Clock
     ------------------------------------------------------------------------ */
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(now);
    const dayAndMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(now);

    el.clockTime.textContent = `${hh}:${mm}`;
    el.clockDate.textContent = `${weekday}, ${dayAndMonth}`;
    document.title = `${hh}:${mm} · Lumen`;
  }

  /* ------------------------------------------------------------------------
     Rendering: accounts (pinned favorites first, expandable list)
     ------------------------------------------------------------------------ */
  function orderedUsers() {
    const pinned = state.pinnedUsers
      .map((id) => USERS.find((user) => user.id === id))
      .filter(Boolean);
    const rest = USERS.filter((user) => !state.pinnedUsers.includes(user.id));
    return [...pinned, ...rest];
  }

  function visibleUsers() {
    const order = orderedUsers();
    if (state.userExpanded) return order;

    const pinnedCount = Math.min(state.pinnedUsers.length, order.length);
    const capacity = Math.min(order.length, Math.max(ACCOUNT_COLLAPSED_SLOTS, pinnedCount));
    const visible = order.slice(0, capacity);
    const selected = getCurrentUser();

    // The active account must never disappear behind "Show all".
    if (selected && !visible.includes(selected)) {
      if (pinnedCount < ACCOUNT_COLLAPSED_SLOTS && visible.length === ACCOUNT_COLLAPSED_SLOTS) {
        visible[visible.length - 1] = selected;
      } else {
        visible.push(selected);
      }
    }
    return visible;
  }

  function updateAccountsMore() {
    const total = USERS.length;
    const visibleCount = el.userGrid.querySelectorAll('.user-card-wrap').length;
    const hasMore = state.userExpanded || visibleCount < total;
    el.accountsMoreBtn.hidden = !hasMore;
    el.accountsMoreLabel.textContent = state.userExpanded ? 'Show fewer accounts' : `Show all ${total} accounts`;
    el.accountsMoreIcon.setAttribute('href', state.userExpanded ? '#i-chevron-up' : '#i-chevron-down');
    el.accountsMoreBtn.setAttribute('aria-expanded', String(state.userExpanded));
  }

  function renderUsers() {
    const visible = visibleUsers();
    const pinned = new Set(state.pinnedUsers);

    el.userGrid.innerHTML = visible.map((user) => {
      const selected = user.id === state.userId;
      const isPinned = pinned.has(user.id);
      const pinLabel = isPinned
        ? `Unpin ${user.name} from favorites`
        : `Pin ${user.name} to favorites`;

      return `
        <div class="user-card-wrap${selected ? ' is-selected' : ''}" data-user="${escapeHtml(user.id)}" role="presentation">
          <button class="user-card" type="button" role="radio" aria-checked="${selected}"
                  data-user="${escapeHtml(user.id)}" tabindex="${selected ? '0' : '-1'}"
                  aria-label="${escapeHtml(user.name)}, ${escapeHtml(user.meta)}${isPinned ? ', pinned to favorites' : ''}">
            <span class="avatar">${avatarMarkup(user)}</span>
            <span class="user-card__text">
              <span class="user-card__name">${escapeHtml(user.name)}</span>
              <span class="user-card__meta">${escapeHtml(user.meta)}</span>
            </span>
            <span class="user-card__check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
          </button>
          <button class="pin-btn user-pin-btn${isPinned ? ' is-pinned' : ''}" type="button" data-user-pin="${escapeHtml(user.id)}"
                  tabindex="${isPinned || selected ? '0' : '-1'}"
                  aria-pressed="${isPinned}" aria-label="${escapeHtml(pinLabel)}" title="${isPinned ? 'Unpin from favorites' : 'Pin to favorites'}">
            <svg class="icon" aria-hidden="true"><use href="#i-pin"/></svg>
          </button>
        </div>`;
    }).join('');

    bindAvatarErrors(el.userGrid);
    updateAccountsMore();
  }

  /* ------------------------------------------------------------------------
     Rendering: desktops (pinned favorites first, expandable list)
     ------------------------------------------------------------------------ */
  function orderedSessions() {
    const pinned = state.pinnedSessions
      .map((id) => SESSIONS.find((session) => session.id === id))
      .filter(Boolean);
    const rest = SESSIONS.filter((session) => !state.pinnedSessions.includes(session.id));
    return [...pinned, ...rest];
  }

  function visibleSessions() {
    const order = orderedSessions();
    if (state.desktopExpanded) return order;

    const pinnedCount = Math.min(state.pinnedSessions.length, order.length);
    const capacity = Math.min(order.length, Math.max(COLLAPSED_SLOTS, pinnedCount));
    const visible = order.slice(0, capacity);
    const selected = getSession();

    // The active desktop must never disappear behind "Show all".
    if (!visible.includes(selected)) {
      if (pinnedCount < COLLAPSED_SLOTS && visible.length === COLLAPSED_SLOTS) {
        visible[visible.length - 1] = selected;
      } else {
        visible.push(selected);
      }
    }
    return visible;
  }

  function updateDesktopMore() {
    const total = SESSIONS.length;
    const visibleCount = el.sessionGrid.querySelectorAll('.session-tile-wrap').length;
    const hasMore = state.desktopExpanded || visibleCount < total;
    el.desktopMoreBtn.hidden = !hasMore;
    el.desktopMoreBtn.parentElement.hidden = !hasMore;
    el.desktopMoreLabel.textContent = state.desktopExpanded ? 'Show fewer desktops' : `Show all ${total} desktops`;
    el.desktopMoreIcon.setAttribute('href', state.desktopExpanded ? '#i-chevron-up' : '#i-chevron-down');
    el.desktopMoreBtn.setAttribute('aria-expanded', String(state.desktopExpanded));
  }

  function renderSessions() {
    const visible = visibleSessions();
    const pinned = new Set(state.pinnedSessions);

    el.sessionGrid.innerHTML = visible.map((session) => {
      const selected = session.id === state.sessionId;
      const isPinned = pinned.has(session.id);
      const pinLabel = isPinned
        ? `Unpin ${session.full} from favorites`
        : `Pin ${session.full} to favorites`;
      const icon = session.icon || session.id;
      return `
        <div class="session-tile-wrap${selected ? ' is-selected' : ''}" data-session="${icon}" role="presentation">
          <button class="session-select" type="button" role="radio" aria-checked="${selected}"
                  data-session="${session.id}" tabindex="${selected ? '0' : '-1'}"
                  aria-label="${escapeHtml(session.meta)}${isPinned ? ', pinned to favorites' : ''}">
            <svg class="session-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${icon}"/></svg>
            <span class="session-name">${escapeHtml(session.label)}</span>
          </button>
          <button class="pin-btn${isPinned ? ' is-pinned' : ''}" type="button" data-pin="${session.id}"
                  tabindex="${isPinned || selected ? '0' : '-1'}"
                  aria-pressed="${isPinned}" aria-label="${pinLabel}" title="${isPinned ? 'Unpin from favorites' : 'Pin to favorites'}">
            <svg class="icon" aria-hidden="true"><use href="#i-pin"/></svg>
          </button>
        </div>`;
    }).join('');

    updateDesktopMore();
  }

  function isPasswordless() {
    const user = getCurrentUser();
    return state.mode === 'accounts' && Boolean(user && user.passwordless);
  }

  function syncPasswordUi() {
    const passwordless = isPasswordless();
    el.passwordBlock.classList.toggle('is-passwordless', passwordless);
    el.passwordInput.disabled = passwordless;
    if (passwordless) {
      el.passwordInput.value = '';
      resetPasswordReveal();
      clearFieldError('password');
      el.capsHint.hidden = true;
    }
  }

  function updateSubmitLabel() {
    if (state.signingIn) return;
    const user = getCurrentUser();
    if (state.mode === 'other' || !user) el.submitLabel.textContent = 'Sign in';
    else if (user.passwordless) el.submitLabel.textContent = 'Start guest session';
    else el.submitLabel.textContent = `Sign in as ${user.name}`;
  }

  function syncSelection() {
    el.userGrid.querySelectorAll('.user-card').forEach((card) => {
      const selected = card.dataset.user === state.userId;
      card.setAttribute('aria-checked', String(selected));
      card.tabIndex = selected ? 0 : -1;
      const wrap = card.closest('.user-card-wrap');
      if (wrap) wrap.classList.toggle('is-selected', selected);
      const pin = wrap ? wrap.querySelector('.user-pin-btn') : null;
      if (pin) pin.tabIndex = (selected || pin.classList.contains('is-pinned')) ? 0 : -1;
    });
    el.sessionGrid.querySelectorAll('.session-select').forEach((tile) => {
      const selected = tile.dataset.session === state.sessionId;
      tile.setAttribute('aria-checked', String(selected));
      tile.tabIndex = selected ? 0 : -1;
      const wrap = tile.closest('.session-tile-wrap');
      if (wrap) wrap.classList.toggle('is-selected', selected);
      // Keep the roving focus tight: a pin is tabbable when it is pinned or when its tile is selected.
      const pin = wrap ? wrap.querySelector('.pin-btn') : null;
      if (pin) pin.tabIndex = (selected || pin.classList.contains('is-pinned')) ? 0 : -1;
    });
    el.sessionMeta.textContent = getSession().meta;
    syncPasswordUi();
    updateSubmitLabel();
  }

  /* ------------------------------------------------------------------------
     Account pinning + expansion
     ------------------------------------------------------------------------ */
  function toggleUserPin(id) {
    if (!USERS.some((user) => user.id === id)) return;
    const user = USERS.find((item) => item.id === id);
    const index = state.pinnedUsers.indexOf(id);
    let pinnedNow;

    if (index === -1) {
      state.pinnedUsers.push(id);
      pinnedNow = true;
    } else {
      state.pinnedUsers.splice(index, 1);
      pinnedNow = false;
    }

    savePinned(USER_PIN_STORAGE_KEY, state.pinnedUsers);
    renderUsers();
    syncSelection();

    const focusTarget = el.userGrid.querySelector(`.user-pin-btn[data-user-pin="${id}"]`)
      || el.userGrid.querySelector('.user-card[aria-checked="true"]')
      || (el.accountsMoreBtn.hidden ? null : el.accountsMoreBtn);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    announce(pinnedNow ? `${user.name} pinned to favorites.` : `${user.name} unpinned from favorites.`);
  }

  function toggleAccountsExpanded() {
    state.userExpanded = !state.userExpanded;
    renderUsers();
    syncSelection();
    el.accountsMoreBtn.focus({ preventScroll: true });
    announce(state.userExpanded
      ? `Showing all ${USERS.length} accounts.`
      : 'Showing pinned favorites and a short account list.');
  }

  /* ------------------------------------------------------------------------
     Desktop pinning + expansion
     ------------------------------------------------------------------------ */
  function togglePin(id) {
    const session = getSession(id);
    if (!session || !SESSIONS.some((item) => item.id === id)) return;

    const index = state.pinnedSessions.indexOf(id);
    let pinnedNow;
    if (index === -1) {
      state.pinnedSessions.push(id);
      pinnedNow = true;
    } else {
      state.pinnedSessions.splice(index, 1);
      pinnedNow = false;
    }

    savePinned(PIN_STORAGE_KEY, state.pinnedSessions);
    renderSessions();
    syncSelection();

    const focusTarget = el.sessionGrid.querySelector(`.pin-btn[data-pin="${id}"]`)
      || el.sessionGrid.querySelector('.session-select[aria-checked="true"]')
      || (el.desktopMoreBtn.hidden ? null : el.desktopMoreBtn);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    announce(pinnedNow ? `${session.full} pinned to favorites.` : `${session.full} unpinned from favorites.`);
  }

  function toggleDesktopExpanded() {
    state.desktopExpanded = !state.desktopExpanded;
    renderSessions();
    syncSelection();
    el.desktopMoreBtn.focus({ preventScroll: true });
    announce(state.desktopExpanded
      ? `Showing all ${SESSIONS.length} desktops.`
      : 'Showing pinned favorites and a short list.');
  }

  /* ------------------------------------------------------------------------
     Keyboard layout
     ------------------------------------------------------------------------ */
  function renderLayout() {
    const active = getLayout();
    if (!active) {
      el.layoutBtn.hidden = true;
      el.layoutList.innerHTML = '';
      return;
    }
    el.layoutLabel.textContent = active.short;
    el.layoutBtn.setAttribute('aria-label', `Keyboard layout, ${active.label}`);
    el.layoutList.innerHTML = LAYOUTS.map((layout) => {
      const selected = layout.code === active.code;
      return `
        <button class="layout-item${selected ? ' is-active' : ''}" type="button" data-layout="${escapeHtml(layout.code)}" aria-pressed="${selected}">
          <span class="layout-code" aria-hidden="true">${escapeHtml(layout.short)}</span>
          <span class="layout-name">${escapeHtml(layout.label)}</span>
          ${selected ? '<svg class="icon layout-check" aria-hidden="true"><use href="#i-check"/></svg>' : ''}
        </button>`;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     Errors + password field
     ------------------------------------------------------------------------ */
  function setFieldError(kind, message) {
    const isUser = kind === 'username';
    const field = isUser ? el.usernameField : el.passwordField;
    const errorEl = isUser ? el.usernameError : el.passwordError;
    const input = isUser ? el.usernameInput : el.passwordInput;

    errorEl.textContent = message;
    errorEl.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    field.classList.remove('is-invalid');
    void field.offsetWidth;
    field.classList.add('is-invalid');
  }

  function clearFieldError(kind) {
    const isUser = kind === 'username';
    const field = isUser ? el.usernameField : el.passwordField;
    const errorEl = isUser ? el.usernameError : el.passwordError;
    const input = isUser ? el.usernameInput : el.passwordInput;

    errorEl.hidden = true;
    errorEl.textContent = '';
    input.removeAttribute('aria-invalid');
    field.classList.remove('is-invalid');
  }

  function clearErrors() {
    clearFieldError('username');
    clearFieldError('password');
  }

  function resetPasswordReveal() {
    state.passwordVisible = false;
    el.passwordInput.type = 'password';
    el.revealBtn.setAttribute('aria-pressed', 'false');
    el.revealBtn.setAttribute('aria-label', 'Show password');
    el.revealIcon.setAttribute('href', '#i-eye');
  }

  function clearPassword() {
    el.passwordInput.value = '';
    resetPasswordReveal();
    resetLivePromptUi();
    clearAuthMessage();
    clearFieldError('password');
    el.capsHint.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Account / desktop selection
     ------------------------------------------------------------------------ */
  function selectUser(id) {
    if (state.signingIn) return;
    const changed = state.userId !== id;
    if (changed && runtime.live) cancelLiveAuthentication();
    state.userId = id;
    if (changed) {
      state.sessionId = state.userSessions[id] || getSession().id;
      if (runtime.live) rememberLastSelection();
      clearPassword();
      renderSessions();
    }
    clearFieldError('password');
    syncSelection();
    if (changed) {
      const user = getCurrentUser();
      announce(`${user ? user.name : id} selected. Last desktop: ${getSession().meta}.`);
    }
  }

  function selectSession(id) {
    if (state.sessionId === id) return;
    state.sessionId = id;
    if (state.mode === 'accounts') {
      state.userSessions[state.userId] = id;
      rememberLastSelection();
    }
    clearErrors();
    syncSelection();
    announce(`Desktop set to ${getSession().meta}.`);
  }

  function handleRadioKeys(event, onSelect) {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(event.key)) return;

    const items = [...event.currentTarget.querySelectorAll('[role="radio"]')];
    const index = items.indexOf(document.activeElement);
    if (index === -1) return;

    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;

    const target = items[next];
    onSelect(target.dataset.user || target.dataset.session);
    target.focus({ preventScroll: true });
  }

  function setMode(nextMode, { moveFocus = true } = {}) {
    if (state.signingIn) return;
    const toOther = nextMode === 'other';
    if (runtime.live && liveAuth.phase !== 'idle') cancelLiveAuthentication();
    state.mode = toOther ? 'other' : 'accounts';

    clearErrors();
    clearPassword();
    el.usernameInput.value = '';

    // Other-user sign-in keeps the current desktop; returning restores the account's own choice.
    if (!toOther) state.sessionId = state.userSessions[state.userId] || state.sessionId;

    el.loginForm.dataset.mode = state.mode;
    el.userGrid.hidden = toOther;
    el.accountsActions.hidden = toOther;
    el.otherFields.hidden = !toOther;
    renderUsers();
    renderSessions();
    syncSelection();

    if (moveFocus) {
      if (toOther) el.usernameInput.focus({ preventScroll: true });
      else {
        const selectedCard = el.userGrid.querySelector('.user-card[aria-checked="true"]');
        if (selectedCard) selectedCard.focus({ preventScroll: true });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Sign in
     ------------------------------------------------------------------------ */
  function setSubmitting(busy) {
    state.signingIn = busy;
    el.submitBtn.disabled = busy;
    if (busy) el.submitLabel.textContent = 'Signing in…';
    else updateSubmitLabel();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (state.signingIn) return;
    if (runtime.live) {
      handleLiveSubmit();
      return;
    }

    clearErrors();

    let displayName;
    let user = null;

    if (state.mode === 'other') {
      const username = el.usernameInput.value.trim();
      if (!username) {
        setFieldError('username', 'Enter your username to continue.');
        el.usernameInput.focus();
        return;
      }
      displayName = username;
    } else {
      user = getCurrentUser();
      displayName = user.name;
    }

    // Guest sessions authenticate without a password; other accounts need one.
    const passwordless = state.mode === 'accounts' && Boolean(user && user.passwordless);
    if (!passwordless && !el.passwordInput.value) {
      setFieldError('password', 'Enter your password to continue.');
      el.passwordInput.focus();
      return;
    }

    setSubmitting(true);
    window.clearTimeout(signInTimer);
    signInTimer = window.setTimeout(() => showSession({ user, displayName, passwordless }), 420);
  }

  function showSession({ user, displayName, passwordless = false }) {
    clearSessionTimers();
    window.clearTimeout(signInTimer);
    setSubmitting(false);

    const session = getSession();
    const icon = session.icon || session.id;
    const sessionPhrase = session.meta.includes(' · ') ? session.meta.replace(' · ', ' on ') : (session.meta || session.full);

    el.sessionScreen.dataset.session = icon;
    el.sessionChipIcon.setAttribute('href', `#s-${icon}`);
    el.sessionChipText.textContent = session.meta;
    el.sessionAvatar.innerHTML = avatarMarkup(user, displayName);
    bindAvatarErrors(el.sessionAvatar);
    el.sessionTitle.textContent = `Welcome back, ${displayName}.`;
    el.sessionBody.textContent = passwordless
      ? `Starting a temporary guest session on ${sessionPhrase}…`
      : `Unlocking your keyring and starting ${sessionPhrase}…`;
    el.sessionCore.classList.remove('is-ready');
    el.sessionLoader.hidden = false;
    el.sessionReturn.hidden = true;
    el.sessionNote.hidden = true;
    el.sessionScreen.classList.remove('is-leaving');
    el.sessionScreen.hidden = false;
    syncBodyLock();
    el.sessionScreen.focus({ preventScroll: true });
    announce(`Signing in as ${displayName} with ${session.meta}.`);

    // Demo only: the live path (beginLiveSession) starts LightDM directly with no dark overlay.
    sessionTimers.push(window.setTimeout(() => {
      el.sessionLoader.hidden = true;
      el.sessionBody.textContent = `This is where your desktop begins. In the installed greeter, LightDM takes over at this point and starts ${session.full}.`;
      el.sessionNote.hidden = false;
      el.sessionReturn.hidden = false;
      el.sessionCore.classList.add('is-ready');
      el.sessionReturn.focus({ preventScroll: true });
      announce('Session handoff. This is where LightDM starts the desktop.');
    }, 1750));
  }

  /* ------------------------------------------------------------------------
     Returning to a clean greeter
     ------------------------------------------------------------------------ */
  function resetGreeter() {
    clearSessionTimers();
    clearPowerTimers();
    window.clearTimeout(signInTimer);
    if (runtime.live) cancelLiveAuthentication();

    setSubmitting(false);
    clearPassword();
    clearErrors();
    clearAuthMessage();
    el.usernameInput.value = '';
    el.capsHint.hidden = true;

    if (state.mode !== 'accounts' && USERS.length) setMode('accounts', { moveFocus: false });

    el.sessionScreen.hidden = true;
    el.sessionScreen.classList.remove('is-leaving');
    el.powerScreen.hidden = true;
    el.powerScreen.classList.remove('is-leaving');
    el.ttyScreen.hidden = true;

    state.powerAction = null;
    state.powerSettled = false;
    state.pendingPower = null;
    el.powerRing.classList.remove('is-still');
    el.powerReturn.hidden = true;

    closePopovers();
    syncBodyLock();
    updateClock();
    syncSelection();
  }

  function returnToGreeter({ focus = true } = {}) {
    resetGreeter();
    if (focus) {
      window.requestAnimationFrame(() => {
        const target = state.mode === 'other'
          ? el.usernameInput
          : isPasswordless() ? el.submitBtn : el.passwordInput;
        target.focus({ preventScroll: true });
      });
    }
    announce('Returned to the sign-in screen.');
  }

  /* ------------------------------------------------------------------------
     Popovers
     ------------------------------------------------------------------------ */
  function setPopover(name) {
    Object.entries(POPOVERS).forEach(([key, { btn, pop }]) => {
      const open = key === name;
      pop.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
    openPopoverName = name;
  }

  function closePopovers() {
    if (openPopoverName) setPopover(null);
  }

  function focusFirstIn(pop) {
    window.requestAnimationFrame(() => {
      const target = pop.querySelector('button:not([disabled]):not([hidden]), input:not([disabled]), [href]');
      if (target) {
        target.focus({ preventScroll: true });
      } else {
        pop.tabIndex = -1;
        pop.focus({ preventScroll: true });
      }
    });
  }

  function menuItems() {
    return [...el.powerPop.querySelectorAll('.menu-item')].filter((item) => !item.hidden);
  }

  function togglePopover(name, event) {
    if (openPopoverName === name) {
      setPopover(null);
      return;
    }
    setPopover(name);
    const pop = POPOVERS[name].pop;

    if (name === 'power') {
      window.requestAnimationFrame(() => {
        const items = menuItems();
        if (items.length) items[0].focus({ preventScroll: true });
      });
    } else if (event && event.detail === 0) {
      focusFirstIn(pop);
    }
  }

  Object.entries(POPOVERS).forEach(([name, { btn }]) => {
    btn.addEventListener('click', (event) => togglePopover(name, event));
  });

  el.powerBtn.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (openPopoverName !== 'power') setPopover('power');
    const items = menuItems();
    if (!items.length) return;
    (event.key === 'ArrowDown' ? items[0] : items[items.length - 1]).focus({ preventScroll: true });
  });

  el.powerPop.addEventListener('keydown', (event) => {
    const items = menuItems();
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown'
        ? (index + 1 + items.length) % items.length
        : (index - 1 + items.length) % items.length;
      items[next].focus({ preventScroll: true });
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus({ preventScroll: true });
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus({ preventScroll: true });
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (openPopoverName && !event.target.closest('#tools')) closePopovers();
  }, true);

  el.layoutList.addEventListener('click', (event) => {
    const item = event.target.closest('.layout-item');
    if (!item) return;
    const next = getLayout(item.dataset.layout);
    if (!next) return;
    const changed = next.code !== state.layoutCode;
    state.layoutCode = next.code;
    if (runtime.live) backendSetLayout(next);
    renderLayout();
    closePopovers();
    el.layoutBtn.focus({ preventScroll: true });
    if (changed) announce(`Keyboard layout set to ${next.label}.`);
  });

  /* ------------------------------------------------------------------------
     Power flow
     ------------------------------------------------------------------------ */
  function openConfirm(action) {
    const copy = POWER_COPY[action];
    if (!copy) return;

    closePopovers();
    state.pendingPower = action;
    el.confirmIcon.setAttribute('href', copy.icon);
    el.confirmTitle.textContent = copy.title;
    el.confirmBody.textContent = copy.body;
    el.confirmAction.textContent = copy.confirm;
    el.confirmAction.dataset.tone = copy.tone;
    el.confirmDialog.returnValue = '';

    if (typeof el.confirmDialog.showModal === 'function') el.confirmDialog.showModal();
    else el.confirmDialog.setAttribute('open', '');
    syncBodyLock();
  }

  el.confirmDialog.addEventListener('close', () => {
    const action = el.confirmDialog.returnValue === 'confirm' ? state.pendingPower : null;
    state.pendingPower = null;
    syncBodyLock();
    if (action) startPower(action);
    else if (el.ttyScreen.hidden && el.sessionScreen.hidden && el.powerScreen.hidden) {
      el.powerBtn.focus({ preventScroll: true });
    }
  });

  el.confirmDialog.addEventListener('click', (event) => {
    if (event.target === el.confirmDialog) el.confirmDialog.close('cancel');
  });

  function startPower(action) {
    const copy = POWER_COPY[action];
    if (!copy) return;

    clearPowerTimers();
    state.powerAction = action;
    state.powerSettled = false;
    el.powerScreen.dataset.action = action;
    el.powerScreenIcon.setAttribute('href', copy.icon);
    el.powerTitle.textContent = copy.busyTitle;
    el.powerText.textContent = copy.busyText;
    el.powerRing.classList.remove('is-still');
    el.powerReturn.hidden = true;
    el.powerReturn.textContent = 'Return to greeter';
    el.powerScreen.classList.remove('is-leaving');
    el.powerScreen.hidden = false;
    syncBodyLock();
    el.powerScreen.focus({ preventScroll: true });
    announce(copy.busyTitle);

    if (runtime.live) {
      // Real LightDM call. On success shutdown/restart hand over to the daemon; suspend/hibernate wake on input.
      const ok = backendPower(action);
      if (!ok) {
        el.powerScreen.hidden = true;
        state.powerAction = null;
        state.powerSettled = false;
        syncBodyLock();
        const verb = action === 'shutdown' ? 'shut down' : action === 'restart' ? 'restart' : action;
        showInfo('Action unavailable', `LightDM could not ${verb} this computer. Check your polkit rules or permissions, then try again.`, el.powerBtn);
        return;
      }
      if (action === 'suspend' || action === 'hibernate') {
        powerTimers.push(window.setTimeout(() => {
          state.powerSettled = true;
          el.powerRing.classList.add('is-still');
        }, 380));
      }
      return;
    }

    if (action === 'shutdown') {
      powerTimers.push(window.setTimeout(() => {
        el.powerTitle.textContent = 'Powered off';
        el.powerText.textContent = 'It is now safe to turn off your computer.';
        el.powerRing.classList.add('is-still');
        el.powerReturn.hidden = false;
        state.powerSettled = true;
        el.powerReturn.focus({ preventScroll: true });
        announce('Powered off. It is now safe to turn off your computer.');
      }, 2300));
    } else if (action === 'restart') {
      powerTimers.push(window.setTimeout(() => {
        el.powerRing.classList.add('is-still');
        el.powerScreen.classList.add('is-leaving');
      }, 1900));
      powerTimers.push(window.setTimeout(() => {
        returnToGreeter();
      }, 2300));
    } else if (action === 'suspend') {
      powerTimers.push(window.setTimeout(() => {
        state.powerSettled = true;
        el.powerRing.classList.add('is-still');
      }, 380));
    }
  }

  function canWakePower() {
    return (state.powerAction === 'suspend' || state.powerAction === 'hibernate') && state.powerSettled;
  }

  function wakePower() {
    if (!canWakePower()) return;
    state.powerSettled = false;
    el.powerScreen.classList.add('is-leaving');
    clearPowerTimers();
    powerTimers.push(window.setTimeout(() => returnToGreeter(), 330));
  }

  el.powerPop.addEventListener('click', (event) => {
    const item = event.target.closest('[data-power]');
    if (item) openConfirm(item.dataset.power);
  });

  el.ttyMenuItem.addEventListener('click', () => {
    closePopovers();
    if (runtime.live) {
      const host = window.lumenHost;
      if (host && typeof host.openTty === 'function') {
        try {
          host.openTty(2);
          return;
        } catch (error) {
          console.error('Lumen: host openTty failed', error);
        }
      }
      showInfo(
        'Open a virtual console',
        'Press Ctrl+Alt+F2 together on your keyboard to switch to a text console (TTY). Press Ctrl+Alt+F1 to return to this greeter.',
        el.powerBtn,
      );
      return;
    }
    openTty();
  });

  el.powerScreen.addEventListener('pointerdown', () => {
    if (canWakePower()) wakePower();
  });

  el.powerReturn.addEventListener('click', () => returnToGreeter());

  /* ------------------------------------------------------------------------
     TTY
     ------------------------------------------------------------------------ */
  function appendTtyLine(text) {
    el.ttyLog.textContent += `${text}\n`;
  }

  function openTty() {
    if (!el.ttyScreen.hidden) return;
    closePopovers();
    clearTtyTimer();
    ttyState.step = 'login';
    ttyState.login = '';
    el.ttyLog.textContent = TTY_BANNER;
    el.ttyPrompt.textContent = 'lumen-greeter login:';
    el.ttyInput.type = 'text';
    el.ttyInput.value = '';
    el.ttyInput.disabled = false;
    el.ttyScreen.hidden = false;
    syncBodyLock();
    window.requestAnimationFrame(() => el.ttyInput.focus({ preventScroll: true }));
    announce('Terminal tty2.');
  }

  function closeTty() {
    if (el.ttyScreen.hidden) return;
    clearTtyTimer();
    el.ttyScreen.hidden = true;
    syncBodyLock();
    if (el.powerScreen.hidden && el.sessionScreen.hidden && !el.confirmDialog.open) {
      el.powerBtn.focus({ preventScroll: true });
    }
    announce('Returned to the greeter.');
  }

  el.ttyForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (el.ttyInput.disabled) return;

    if (ttyState.step === 'login') {
      const name = el.ttyInput.value.trim();
      if (!name) {
        el.ttyInput.value = '';
        return;
      }
      ttyState.login = name;
      appendTtyLine(`lumen-greeter login: ${name}`);
      ttyState.step = 'password';
      el.ttyPrompt.textContent = 'Password:';
      el.ttyInput.type = 'password';
      el.ttyInput.value = '';
      el.ttyInput.focus({ preventScroll: true });
      return;
    }

    appendTtyLine('Password:');
    el.ttyInput.value = '';
    el.ttyInput.disabled = true;
    ttyState.step = 'login';
    ttyState.login = '';
    clearTtyTimer();
    ttyTimer = window.setTimeout(() => {
      appendTtyLine('Login incorrect');
      el.ttyPrompt.textContent = 'lumen-greeter login:';
      el.ttyInput.type = 'text';
      el.ttyInput.disabled = false;
      el.ttyInput.focus({ preventScroll: true });
    }, 420);
  });

  el.ttyScreen.addEventListener('click', (event) => {
    if (event.target.closest('#ttyExit')) return;
    el.ttyInput.focus({ preventScroll: true });
  });

  el.ttyScreen.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusables = [...el.ttyScreen.querySelectorAll('input:not([disabled]), button:not([disabled])')];
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const inside = el.ttyScreen.contains(document.activeElement);

    if (event.shiftKey && (!inside || document.activeElement === first)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  });

  el.ttyExit.addEventListener('click', closeTty);

  /* ------------------------------------------------------------------------
     Event wiring: accounts, desktops, form
     ------------------------------------------------------------------------ */
  el.userGrid.addEventListener('click', (event) => {
    const pin = event.target.closest('.user-pin-btn');
    if (pin) {
      toggleUserPin(pin.dataset.userPin);
      return;
    }
    const card = event.target.closest('.user-card');
    if (!card) return;
    selectUser(card.dataset.user);
    // Pointer selection flows straight into typing a password (or straight to the CTA for passwordless accounts);
    // keyboard selection keeps focus on the card.
    if (event.detail > 0) {
      (isPasswordless() ? el.submitBtn : el.passwordInput).focus({ preventScroll: true });
    }
  });

  el.userGrid.addEventListener('keydown', (event) => {
    if (event.target.closest('.user-pin-btn')) return;
    handleRadioKeys(event, (id) => selectUser(id));
  });

  el.accountsMoreBtn.addEventListener('click', toggleAccountsExpanded);
  el.otherUserCard.addEventListener('click', () => setMode('other'));
  el.otherUserBtn.addEventListener('click', () => setMode('accounts'));

  el.sessionGrid.addEventListener('click', (event) => {
    const pin = event.target.closest('.pin-btn');
    if (pin) {
      togglePin(pin.dataset.pin);
      return;
    }
    const tile = event.target.closest('.session-select');
    if (!tile) return;
    selectSession(tile.dataset.session);
  });

  el.sessionGrid.addEventListener('keydown', (event) => {
    if (event.target.closest('.pin-btn')) return;
    handleRadioKeys(event, (id) => selectSession(id));
  });

  el.desktopMoreBtn.addEventListener('click', toggleDesktopExpanded);

  el.loginForm.addEventListener('submit', handleSubmit);

  el.passwordInput.addEventListener('input', () => {
    if (!el.passwordError.hidden) clearFieldError('password');
  });

  el.usernameInput.addEventListener('input', () => {
    if (!el.usernameError.hidden) clearFieldError('username');
  });

  function updateCapsHint(event) {
    if (typeof event.getModifierState !== 'function') return;
    el.capsHint.hidden = !event.getModifierState('CapsLock');
  }

  el.passwordInput.addEventListener('keydown', updateCapsHint);
  el.passwordInput.addEventListener('keyup', updateCapsHint);
  el.passwordInput.addEventListener('blur', () => { el.capsHint.hidden = true; });

  el.revealBtn.addEventListener('click', () => {
    state.passwordVisible = !state.passwordVisible;
    el.passwordInput.type = state.passwordVisible ? 'text' : 'password';
    el.revealBtn.setAttribute('aria-pressed', String(state.passwordVisible));
    el.revealBtn.setAttribute('aria-label', state.passwordVisible ? 'Hide password' : 'Show password');
    el.revealIcon.setAttribute('href', state.passwordVisible ? '#i-eye-off' : '#i-eye');
    el.passwordInput.focus({ preventScroll: true });
  });

  el.sessionReturn.addEventListener('click', () => returnToGreeter());

  // Keep Tab inside full-screen surfaces that have no native modal dialog.
  function trapTabWithin(event, container) {
    if (event.key !== 'Tab') return;
    const focusables = [...container.querySelectorAll('button:not([disabled]):not([hidden]), input:not([disabled])')]
      .filter((node) => node.offsetParent !== null);
    if (!focusables.length) {
      event.preventDefault();
      container.focus({ preventScroll: true });
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const inside = container.contains(document.activeElement);
    if (event.shiftKey && (!inside || document.activeElement === first)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  el.sessionScreen.addEventListener('keydown', (event) => trapTabWithin(event, el.sessionScreen));
  el.powerScreen.addEventListener('keydown', (event) => trapTabWithin(event, el.powerScreen));

  /* ------------------------------------------------------------------------
     Global keyboard shortcuts
     ------------------------------------------------------------------------ */
  document.addEventListener('keydown', (event) => {
    const isF1 = event.key === 'F1' || event.code === 'F1';
    const isF2 = event.key === 'F2' || event.code === 'F2';

    // TTY grabs keys while it is the active surface.
    if (!el.ttyScreen.hidden) {
      if ((event.ctrlKey && event.altKey && isF1) || event.key === 'Escape') {
        event.preventDefault();
        closeTty();
      }
      return;
    }

    // Full-screen power / suspend state.
    if (!el.powerScreen.hidden) {
      if (canWakePower()) {
        event.preventDefault();
        wakePower();
      } else if (event.key === 'Escape' && state.powerSettled) {
        event.preventDefault();
        returnToGreeter();
      }
      return;
    }

    // Session handoff screen.
    if (!el.sessionScreen.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        returnToGreeter();
      }
      return;
    }

    // Native dialog handles its own Escape.
    if (el.confirmDialog.open) return;

    // Demo only: Ctrl+Alt+F2 shows the mock TTY. In a live greeter the kernel/X server owns this shortcut.
    if (!runtime.live && event.ctrlKey && event.altKey && isF2) {
      event.preventDefault();
      openTty();
      return;
    }

    // Esc closes an open popover and restores focus to its trigger.
    if (event.key === 'Escape' && openPopoverName) {
      event.preventDefault();
      const trigger = POPOVERS[openPopoverName].btn;
      closePopovers();
      trigger.focus({ preventScroll: true });
    }
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function finishBoot() {
    renderLayout();

    if (state.mode === 'other') {
      // e.g. greeter-hide-users=true with no guest account: go straight to manual login.
      setMode('other', { moveFocus: false });
      window.requestAnimationFrame(() => el.usernameInput.focus({ preventScroll: true }));
    } else {
      renderUsers();
      renderSessions();
      syncSelection();
    }

    updateClock();
    setInterval(updateClock, 15000);
    window.addEventListener('pageshow', syncBodyLock);

    // Debug / automation hook (used by the test suite; harmless in production).
    window.__lumen = {
      get state() { return state; },
      get runtime() { return runtime; },
      USERS,
      SESSIONS,
      LAYOUTS,
    };
  }

  function startWithLightdm(lightdm) {
    normalizeLiveGreeter(lightdm);
    state = buildInitialState();
    applyRuntimeUi();
    installLightdmCallbacks();
    finishBoot();
  }

  function startDemo() {
    setupDemoRuntime();
    state = buildInitialState();
    applyRuntimeUi();
    finishBoot();
  }

  function bootGreeter() {
    if (window.lightdm) {
      startWithLightdm(window.lightdm);
      return;
    }

    const classicPending = typeof window.__LightDMGreeter !== 'undefined' || typeof window.__GreeterConfig !== 'undefined';
    const webGreeterPending = typeof window.qt !== 'undefined' && window.qt && window.qt.webChannelTransport;
    if (!classicPending && !webGreeterPending) {
      startDemo();
      return;
    }

    // Classic lightdm-webkit2-greeter injects window.lightdm on a 0ms timer (Greeter.js).
    // web-greeter / nody-greeter emits the GreeterReady window event once QWebChannel is wired.
    let settled = false;
    const cleanup = () => {
      clearInterval(poll);
      window.removeEventListener('GreeterReady', onReady);
    };
    const finish = () => {
      if (settled || !window.lightdm) return;
      settled = true;
      cleanup();
      startWithLightdm(window.lightdm);
    };
    const onReady = () => finish();
    const poll = setInterval(finish, 25);
    window.addEventListener('GreeterReady', onReady);
    setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      if (window.lightdm) startWithLightdm(window.lightdm);
      else startDemo();
    }, 2500);
    finish();
  }

  // Define LightDM's required global callbacks immediately (classic greeter checks for them at 10s).
  installLightdmCallbacks();
  bootGreeter();
})();
