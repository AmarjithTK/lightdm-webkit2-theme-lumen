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

})();
