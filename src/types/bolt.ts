export type SkinId = 0 | 1 | 2 | 3 | 4 | 5; // 0 Classic, 1 Aura, 2 Mono, 3 Origins, 4 Pulse, 5 Zen (v1.4.37 default)
export type ThemeMode = 0 | 1 | 2; // 0 Light, 1 Dark, 2 Follow system
export type MotionSpeed = 0 | 1 | 2 | 3; // 0 Off, 1 Fast (0.65x), 2 Normal (1.0x), 3 Slow (1.5x)

export interface DevConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error';
  message: string;
  source: string;
  time: number;
}

export interface DevNetworkEntry {
  id: string;
  url: string;
  host: string;
  verdict: 'allow' | 'block';
  rule?: string;
  time: number;
}

export interface Tab {
  id: string;
  url: string;
  title: string;
  history: string[];
  historyIndex: number;
  groupId: number | null;
  incognito: boolean;
  sleeping: boolean;
  lastActive: number;
  readerMode: boolean;
  loading: boolean;
  loadProgress: number;
}

export interface TabGroup {
  id: number;
  name: string;
  color: number; // index into GROUP_COLORS (0..7)
  collapsed: boolean;
}

export interface TrashedTab {
  id: string;
  url: string;
  title: string;
  groupId: number | null;
  closedAt: number;
}

export interface SpeedDialItem {
  id: string;
  title: string;
  url: string;
  folderId: string | null;
  color?: string;
}

export interface SpeedDialFolder {
  id: string;
  name: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
  time: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  time: number;
}

export interface WatchLaterItem {
  id: string;
  url: string;
  title: string;
  addedAt: number;
  read: boolean;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  totalBytes: number;
  downloadedBytes: number;
  status: 'queued' | 'downloading' | 'paused' | 'complete' | 'failed';
  createdAt: number;
}

export interface OfflinePage {
  id: string;
  url: string;
  title: string;
  content: string;
  savedAt: number;
  sizeBytes: number;
}

export interface Workspace {
  name: string;
  at: number;
  profile: string;
  tabs: { title: string; url: string }[];
}

export interface SavedSession {
  id: string;
  name: string;
  savedAt: number;
  tabs: { title: string; url: string }[];
}

export interface AutofillProfile {
  id: string;
  label: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
  country: string;
}

export type WallpaperId =
  | 'none'
  | 'volt'
  | 'meadow'
  | 'arcane'
  | 'himalaya'
  | 'prism'
  | 'dawn'
  | 'tide'
  | 'orbit'
  | 'grid'
  | 'shards'
  | 'custom';
export type TransitionStyle = 0 | 1 | 2; // 0 Slide, 1 Fade, 2 Snap
export type AppIconId = 0 | 1 | 2 | 3 | 4; // 0 Bolt, 1 Pika, 2 Wizard, 3 Frost, 4 Neon

export interface SearchEngine {
  name: string;
  url: string;
  bang: string;
}

export interface TotpAccount {
  id: string;
  issuer: string;
  account: string;
  secret: string; // normalized base32
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: number;
  period: number;
  addedAt: number;
}

export interface VaultEntry {
  id: string;
  host: string;
  user: string;
  cipherPass: string; // base64(iv + ciphertext) encrypted with AES-256-GCM
  addedAt: number;
}

export interface Userscript {
  id: string;
  name: string;
  namespace: string;
  version: string;
  description: string;
  author: string;
  code: string;
  matches: string[];
  includes: string[];
  excludes: string[];
  runAt: 'document-start' | 'document-end' | 'document-idle';
  grants: string[];
  noframes: boolean;
  enabled: boolean;
}

export interface CustomFilterList {
  id: string;
  name: string;
  url: string;
  rules: string;
  enabled: boolean;
  updatedAt: number;
}

export interface SiteOverride {
  adblock?: boolean;
  clean?: boolean;
  desktop?: boolean;
  blockJs?: boolean;
  blockCookies?: boolean;
  disableUserscripts?: boolean;
  dark?: boolean;
  zoom?: number;
  filters?: string[];
  zaps?: string[];
}

export interface BoltPrefs {
  skin: SkinId;
  theme: ThemeMode;
  accent: number; // -1 Auto, 0..5 swatch
  animSpeed: MotionSpeed; // v1.4.37 Motion.kt tier
  uiTransition: TransitionStyle; // v1.4.37 TransitionFx.java: 0 Slide, 1 Fade, 2 Snap
  glassAdapt: boolean; // v1.4.37 adaptive glass bars
  nightScreen: boolean; // NightScreen.kt warm amber veil
  nightIntensity: number; // 0..100
  nightBrightness: number; // 0..100 (50 default, active when nightScreen on)
  urlBarBottom: boolean;
  hideBarsOnScroll: boolean;
  hideBarWhileTyping: boolean;
  haptics: boolean;
  pullToRefresh: boolean;
  edgeSwipe: boolean;
  toolbarSwipe: boolean;
  confirmTabClose: boolean;
  newTabBackground: boolean;
  keepScreenOn: boolean;
  lightningFx: boolean;
  lightningSound: boolean;
  homeLogo: 0 | 1 | 2; // 0 Bolt mark, 1 Wordmark, 2 Hidden
  appIcon: AppIconId;
  showSuggestedSites: boolean;
  wallpaperId: WallpaperId;
  wallpaperCustomUrl: string;
  wallpaperDim: number; // 0..70
  wallpaperBlur: number; // 0..100
  wallpaperZoom: number; // 100..250
  settingsFontOffset: number; // -2..4 px
  longPress: Record<string, string>;
  adblock: boolean;
  cleanTrackers: boolean;
  popupBlock: boolean;
  blockAdult: boolean;
  dnt: boolean;
  dataSaver: boolean;
  webDark: boolean;
  webDarkExplicit: boolean;
  fontSize: number; // 75..150
  uaIndex: number; // 0..4
  searchEngine: number; // 0..4
  suggestLocalFirst: boolean;
  suggestNetwork: boolean;
  restoreTabs: boolean;
  groupsOnTop: boolean;
  tabsAsCards: boolean;
  tabTrash: boolean;
  workspacesEnabled: boolean;
  activeWorkspace: string;
  profileName: string;
  downloadAsk: boolean;
  scriptsEnabled: boolean;
  listPeterlowe: boolean; // v1.4.37 offline floor
  listEasylist: boolean;
  listEasyprivacy: boolean;
  filterTiers: Record<string, boolean>; // v1.4.37 optional/catalog filter lists
  customRules: string;
  fullscreen: boolean;
  bgPlay: boolean;
  mediaSkip: boolean;
  skipFactor: number;
  skipAttack: number;
  skipRelease: number;
  skipMinSilence: number;
  vaultLockEnabled: boolean;
  eggBest: number;
  bangsSeeded: boolean;
  deepCleanExit: boolean;
  qsTiles: string[]; // v1.4.37 Quick Settings 4x3 active tile IDs
  qsDock: [string, string, string]; // v1.4.37 3-slot position-locked dock
}

export type AppScreen =
  | 'browser'
  | 'tabs'
  | 'settings'
  | 'appearance'
  | 'deep_settings'
  | 'workspaces'
  | 'bookmarks'
  | 'history'
  | 'watch_later'
  | 'downloads'
  | 'offline'
  | 'authenticator'
  | 'vault'
  | 'filters'
  | 'userscripts'
  | 'engines'
  | 'about'
  | 'tab_trash'
  | 'quick_tiles'
  | 'devtools'
  | 'sessions'
  | 'profiles'
  | 'site_dark'
  | 'wallpaper'
  | 'quick_actions';

export const DEFAULT_QS_TILES: string[] = [
  'theme',
  'fullscreen',
  'webdark',
  'night',
  'adshield',
  'barpos',
  'qr',
  'duplicate',
  'bookmarks',
  'history',
  'downloads',
];

export const DEFAULT_QS_DOCK: [string, string, string] = ['newtab', 'allsettings', 'poweroff'];

export const DEFAULT_PREFS: BoltPrefs = {
  skin: 5, // Zen default in wip/v1437
  theme: 1,
  accent: -1,
  animSpeed: 2, // Normal (1.0x)
  uiTransition: 0, // Slide
  glassAdapt: true,
  nightScreen: false,
  nightIntensity: 45,
  nightBrightness: 50,
  urlBarBottom: false,
  hideBarsOnScroll: false,
  hideBarWhileTyping: false,
  haptics: true,
  pullToRefresh: true,
  edgeSwipe: true,
  toolbarSwipe: false,
  confirmTabClose: false,
  newTabBackground: false,
  keepScreenOn: false,
  lightningFx: true,
  lightningSound: false,
  homeLogo: 0,
  appIcon: 0,
  showSuggestedSites: false,
  wallpaperId: 'dawn',
  wallpaperCustomUrl: '',
  wallpaperDim: 0,
  wallpaperBlur: 0,
  wallpaperZoom: 100,
  settingsFontOffset: 0,
  longPress: {
    back: 'history',
    forward: 'new_tab',
    home: 'bookmarks',
    tabs: 'new_tab',
    overflow: 'find',
    bars: 'appearance',
  },
  adblock: true,
  cleanTrackers: true,
  popupBlock: true,
  blockAdult: false,
  dnt: false,
  dataSaver: false,
  webDark: true,
  webDarkExplicit: false,
  fontSize: 100,
  uaIndex: 0,
  searchEngine: 0,
  suggestLocalFirst: true,
  suggestNetwork: true,
  restoreTabs: true,
  groupsOnTop: true,
  tabsAsCards: true,
  tabTrash: true,
  workspacesEnabled: true,
  activeWorkspace: 'Personal',
  profileName: '',
  downloadAsk: true,
  scriptsEnabled: true,
  listPeterlowe: true,
  listEasylist: true,
  listEasyprivacy: true,
  filterTiers: {
    agmobile: true,
    agurltrack: true,
    agcookie: true,
    hzpro: true,
    antiafk: false,
    ublockqf: false,
    ublockmain: false,
    ublockmobile: false,
    ublockprivacy: false,
    adguardbase: false,
    hageziult: false,
  },
  customRules: '',
  fullscreen: false,
  bgPlay: true,
  mediaSkip: false,
  skipFactor: 3,
  skipAttack: 200,
  skipRelease: 150,
  skipMinSilence: 400,
  vaultLockEnabled: true,
  eggBest: 0,
  bangsSeeded: false,
  deepCleanExit: true,
  qsTiles: [...DEFAULT_QS_TILES],
  qsDock: [...DEFAULT_QS_DOCK],
};
