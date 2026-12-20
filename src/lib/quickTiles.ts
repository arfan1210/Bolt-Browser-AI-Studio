// Port of com.bolt.browser.util.QuickTiles (wip/v1437, beta11..beta18 4x3 law & 3-slot dock law)
// Note: Bolt AI tile is omitted in this web rewrite per app guidelines.

export type QuickTileKind = 'toggle' | 'state' | 'action';

export interface QuickTileDef {
  id: string;
  label: string;
  hint: string;
  kind: QuickTileKind;
  destructive?: boolean;
}

export const QUICK_TILES_ALL: QuickTileDef[] = [
  { id: 'theme', label: 'Theme', hint: 'Light, dark, or follow the system for every skin.', kind: 'state' },
  { id: 'fullscreen', label: 'Fullscreen', hint: 'Edge-to-edge pages — bars hide, a corner chevron brings them back.', kind: 'toggle' },
  { id: 'glass', label: 'Glass', hint: 'Translucent glass bars over content; off keeps solid calm surfaces.', kind: 'toggle' },
  { id: 'anim', label: 'Animations', hint: 'Off, Fast, Normal or Slow — the speed of every transition in the app.', kind: 'state' },
  { id: 'webdark', label: 'Darken sites', hint: 'Apply dark rendering to sites without a native dark theme.', kind: 'toggle' },
  { id: 'night', label: 'Night screen', hint: 'A warm amber veil over every screen for night reading.', kind: 'toggle' },
  { id: 'adshield', label: 'Shield', hint: 'The shield center — master switch, filter lists, and URL tester.', kind: 'action' },
  { id: 'datasaver', label: 'Data saver', hint: 'Prefer lighter pages on metered networks.', kind: 'toggle' },
  { id: 'barpos', label: 'Address bar', hint: 'Where the URL bar docks — top or bottom.', kind: 'state' },
  { id: 'desktop', label: 'Desktop site', hint: 'Load the desktop viewport for the active site.', kind: 'toggle' },
  { id: 'reader', label: 'Reader', hint: 'The article as clean text — calm reading surface.', kind: 'action' },
  { id: 'translate', label: 'Translate', hint: 'Open the current page in a translation view.', kind: 'action' },
  { id: 'incognito', label: 'Private', hint: 'Open a private tab — history stays in memory only.', kind: 'action' },
  { id: 'qr', label: 'Share URL', hint: 'Copy the clean link or show share options for this page.', kind: 'action' },
  { id: 'duplicate', label: 'Duplicate', hint: 'Open the active tab again in a fresh tab.', kind: 'action' },
  { id: 'bookmarks', label: 'Bookmarks', hint: 'Your saved pages — folders and search.', kind: 'action' },
  { id: 'history', label: 'History', hint: 'Everything you browsed — searchable and clearable.', kind: 'action' },
  { id: 'downloads', label: 'Downloads', hint: 'Files you downloaded — running, paused, and finished.', kind: 'action' },
  { id: 'saved', label: 'Saved pages', hint: 'Pages you saved as offline copies.', kind: 'action' },
  { id: 'workspaces', label: 'Workspaces', hint: 'Named spaces with their own tab sets.', kind: 'action' },
  { id: 'recent', label: 'Closed tabs', hint: 'Recently closed tabs rest here for 7 days.', kind: 'action' },
  { id: 'newtab', label: 'New tab', hint: 'Open a fresh empty tab and switch to it.', kind: 'action' },
  { id: 'find', label: 'Find', hint: 'Search for words on this page.', kind: 'action' },
  { id: 'share', label: 'Share', hint: 'Copy this page link with tracking parameters removed.', kind: 'action' },
  { id: 'save', label: 'Save page', hint: 'Bookmark the current page.', kind: 'action' },
  { id: 'outline', label: 'Outline', hint: 'Inspect page structure & DevTools.', kind: 'action' },
  { id: 'watch', label: 'Watch later', hint: 'Save-for-later queue — unread first.', kind: 'action' },
  { id: 'home', label: 'Home', hint: 'Back to the start page.', kind: 'action' },
  { id: 'reload', label: 'Reload', hint: 'Reload the active page.', kind: 'action' },
  { id: 'sleep', label: 'Sleep tabs', hint: 'Hibernate background tabs to keep things light.', kind: 'action' },
  { id: 'tabs', label: 'Tabs', hint: 'Open the tab board and groups.', kind: 'action' },
  { id: 'vault', label: 'Passwords', hint: 'AES-256-GCM encrypted password vault.', kind: 'action' },
  { id: 'devtools', label: 'DevTools', hint: 'Console, Network verdicts, Elements, and Page facts.', kind: 'action' },
  { id: 'scripts', label: 'Scripts', hint: 'User scripts and @match rules.', kind: 'action' },
  { id: 'appearance', label: 'Appearance', hint: 'Skins, glass, motion speed, and bar placement.', kind: 'action' },
  { id: 'allsettings', label: 'All settings', hint: 'The full settings tree.', kind: 'action' },
  { id: 'poweroff', label: 'Close tabs', hint: 'Close open tabs in the active mode (with confirmation).', kind: 'action', destructive: true },
];

export const QUICK_TILE_MAP: Record<string, QuickTileDef> = Object.fromEntries(
  QUICK_TILES_ALL.map((t) => [t.id, t])
);

export const QUICK_DOCK_POOL: string[] = [
  'newtab', 'duplicate', 'incognito', 'qr', 'reader', 'translate',
  'bookmarks', 'history', 'downloads', 'saved', 'workspaces', 'recent',
  'allsettings', 'poweroff', 'find', 'share', 'save', 'outline',
  'watch', 'home', 'reload', 'sleep', 'tabs', 'vault', 'devtools',
  'scripts', 'appearance',
];

export function quickTileById(id: string): QuickTileDef | undefined {
  return QUICK_TILE_MAP[id];
}

export function isDockCandidate(id: string): boolean {
  return QUICK_DOCK_POOL.includes(id) && Boolean(QUICK_TILE_MAP[id]);
}
