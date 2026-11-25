/*
 * Lumen theme configuration.
 *
 * Edit this file to pre-pin favourite accounts and desktop sessions. IDs match:
 *   - accounts: LightDM usernames (e.g. "alice"), or "__guest__" for the guest card
 *   - desktops: LightDM session keys (the .desktop filename without extension,
 *               e.g. "gnome", "gnome-xorg", "plasmawayland", "hyprland", "sway")
 *
 * Pinned entries always appear first in the collapsed row. Users can also pin and
 * unpin from the greeter itself; those choices are saved in the greeter's local
 * storage when available. This file is loaded before app.js and needs no build step.
 */
window.LUMEN_CONFIG = {
  // Example: ['alice', 'bob']
  favoriteUsers: [],

  // Example: ['hyprland', 'gnome']
  favoriteSessions: [],

  /*
   * Optional host hooks. Leave null/undefined to hide the related control.
   * The stock lightdm-webkit2-greeter blocks D-Bus and TTY helpers from the
   * WebKit page, so these only work if you provide a thin helper that injects
   * `window.lumenHost` before the theme scripts run.
   *
   * window.lumenHost = {
   *   openTty: function (vt) { ... },      // switch to tty `vt` (default 2)
   *   battery: {                          // read-only snapshot for the battery pill
   *     percent: 87, state: 'Discharging', timeLeft: '4 h 10 min',
   *     mode: 'Balanced', health: 'Good'
   *   }
   * };
   */
};
