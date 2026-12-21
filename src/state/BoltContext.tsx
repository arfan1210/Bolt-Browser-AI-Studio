import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  AutofillProfile,
  BoltPrefs,
  Bookmark,
  CustomFilterList,
  DEFAULT_PREFS,
  DEFAULT_QS_DOCK,
  DEFAULT_QS_TILES,
  DevConsoleEntry,
  DevNetworkEntry,
  DownloadItem,
  HistoryEntry,
  OfflinePage,
  SavedSession,
  SearchEngine,
  SiteOverride,
  SpeedDialFolder,
  SpeedDialItem,
  Tab,
  TabGroup,
  TotpAccount,
  TrashedTab,
  Userscript,
  VaultEntry,
  WatchLaterItem,
  Workspace,
} from '../types/bolt';
import { applySkin, baseDomain, hostOf } from '../lib/themes';
import { BANG_PRESETS } from '../lib/engines';
import { cleanUrl, countTrackers } from '../lib/urlClean';
import { collectActiveRulesText, parseFilterLines, testUrlAgainstRules } from '../lib/filterEngine';
import { isDockCandidate, quickTileById } from '../lib/quickTiles';
import { BOLT_VERSION } from '../lib/changelog';
import { triggerLightning } from '../lib/lightningFx';

const STORAGE_KEY = 'bolt_browser_state_v1';
const TRASH_KEEP_MS = 7 * 24 * 3600 * 1000;

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface PersistedState {
  prefs: BoltPrefs;
  sites: Record<string, SiteOverride>;
  bookmarks: Bookmark[];
  history: HistoryEntry[];
  watchLater: WatchLaterItem[];
  groups: TabGroup[];
  tabs: Tab[];
  activeTabId: string;
  trash: TrashedTab[];
  speedDial: SpeedDialItem[];
  speedDialFolders: SpeedDialFolder[];
  workspaces: Workspace[];
  customEngines: SearchEngine[];
  downloads: DownloadItem[];
  offlinePages: OfflinePage[];
  totpAccounts: TotpAccount[];
  vaultEntries: VaultEntry[];
  userscripts: Userscript[];
  customLists: CustomFilterList[];
  sessions: SavedSession[];
  profiles: AutofillProfile[];
}

function makeId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeHomeTab(incognito = false): Tab {
  return {
    id: makeId(),
    url: 'bolt:home',
    title: incognito ? 'Incognito' : 'Home',
    history: ['bolt:home'],
    historyIndex: 0,
    groupId: null,
    incognito,
    sleeping: false,
    lastActive: Date.now(),
    readerMode: false,
    loading: false,
    loadProgress: 0,
  };
}

const INITIAL_SPEED_DIAL: SpeedDialItem[] = [
  { id: 'sd-1', title: 'Wikipedia', url: 'https://en.wikipedia.org', folderId: null, color: '#3E8BFF' },
  { id: 'sd-2', title: 'GitHub', url: 'https://github.com', folderId: null, color: '#24292F' },
  { id: 'sd-3', title: 'MDN Docs', url: 'https://developer.mozilla.org', folderId: null, color: '#1B1B20' },
  { id: 'sd-4', title: 'Hacker News', url: 'https://news.ycombinator.com', folderId: null, color: '#F97316' },
  { id: 'sd-5', title: 'DuckDuckGo', url: 'https://duckduckgo.com', folderId: null, color: '#DE5833' },
  { id: 'sd-6', title: 'OpenStreetMap', url: 'https://www.openstreetmap.org', folderId: null, color: '#22C55E' },
];

const INITIAL_WORKSPACES: Workspace[] = [
  { name: 'Personal', at: Date.now(), profile: '', tabs: [] },
  { name: 'Study', at: 0, profile: '', tabs: [] },
  { name: 'Entertainment', at: 0, profile: '', tabs: [] },
  { name: 'Work', at: 0, profile: '', tabs: [] },
];

function loadInitialState(): PersistedState {
  const fallbackTab = makeHomeTab(false);
  const defaults: PersistedState = {
    prefs: { ...DEFAULT_PREFS, bangsSeeded: true },
    sites: {},
    bookmarks: [],
    history: [],
    watchLater: [],
    groups: [],
    tabs: [fallbackTab],
    activeTabId: fallbackTab.id,
    trash: [],
    speedDial: INITIAL_SPEED_DIAL,
    speedDialFolders: [],
    workspaces: INITIAL_WORKSPACES,
    customEngines: [...BANG_PRESETS],
    downloads: [],
    offlinePages: [],
    totpAccounts: [],
    vaultEntries: [],
    userscripts: [],
    customLists: [],
    sessions: [],
    profiles: [],
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedPrefs: BoltPrefs = {
      ...DEFAULT_PREFS,
      ...(parsed.prefs || {}),
      filterTiers: {
        ...DEFAULT_PREFS.filterTiers,
        ...((parsed.prefs && parsed.prefs.filterTiers) || {}),
      },
    };
    const validQsTiles = Array.isArray(mergedPrefs.qsTiles)
      ? mergedPrefs.qsTiles.filter((id) => Boolean(quickTileById(id)))
      : [];
    mergedPrefs.qsTiles = validQsTiles.length > 0 ? validQsTiles : [...DEFAULT_QS_TILES];
    if (
      !Array.isArray(mergedPrefs.qsDock) ||
      mergedPrefs.qsDock.length !== 3 ||
      mergedPrefs.qsDock.some((id) => !isDockCandidate(id))
    ) {
      mergedPrefs.qsDock = [...DEFAULT_QS_DOCK];
    }
    const normalTabs = (parsed.tabs || []).filter((t) => !t.incognito);
    const tabs = normalTabs.length > 0 && mergedPrefs.restoreTabs ? normalTabs : [fallbackTab];
    const activeTabId = tabs.some((t) => t.id === parsed.activeTabId) ? parsed.activeTabId! : tabs[0].id;
    const now = Date.now();
    const trash = (parsed.trash || []).filter((t) => now - t.closedAt < TRASH_KEEP_MS);
    const customEngines = mergedPrefs.bangsSeeded
      ? parsed.customEngines || []
      : parsed.customEngines && parsed.customEngines.length > 0
        ? parsed.customEngines
        : [...BANG_PRESETS];
    if (!mergedPrefs.bangsSeeded) mergedPrefs.bangsSeeded = true;

    return {
      prefs: mergedPrefs,
      sites: parsed.sites || {},
      bookmarks: parsed.bookmarks || [],
      history: (parsed.history || []).slice(-2000),
      watchLater: parsed.watchLater || [],
      groups: parsed.groups || [],
      tabs,
      activeTabId,
      trash,
      speedDial: parsed.speedDial || INITIAL_SPEED_DIAL,
      speedDialFolders: parsed.speedDialFolders || [],
      workspaces: parsed.workspaces && parsed.workspaces.length > 0 ? parsed.workspaces : INITIAL_WORKSPACES,
      customEngines,
      downloads: parsed.downloads || [],
      offlinePages: parsed.offlinePages || [],
      totpAccounts: parsed.totpAccounts || [],
      vaultEntries: parsed.vaultEntries || [],
      userscripts: parsed.userscripts || [],
      customLists: parsed.customLists || [],
      sessions: parsed.sessions || [],
      profiles: parsed.profiles || [],
    };
  } catch {
    return defaults;
  }
}

interface BoltContextValue {
  prefs: BoltPrefs;
  isDark: boolean;
  updatePrefs: (patch: Partial<BoltPrefs>) => void;

  screen: AppScreen;
  setScreen: (s: AppScreen) => void;
  goBackScreen: () => void;

  omniboxOpen: boolean;
  omniboxSeed: string;
  openOmnibox: (seed?: string) => void;
  closeOmnibox: () => void;

  siteSheetOpen: boolean;
  setSiteSheetOpen: (open: boolean) => void;

  quickSheetOpen: boolean;
  setQuickSheetOpen: (open: boolean) => void;

  dashOpen: boolean;
  setDashOpen: (open: boolean) => void;

  devConsole: DevConsoleEntry[];
  devNetwork: DevNetworkEntry[];
  logDevConsole: (level: 'log' | 'warn' | 'error', message: string, source?: string) => void;
  logDevNetwork: (url: string, verdict: 'allow' | 'block', rule?: string) => void;
  clearDevLogs: () => void;

  toast: ToastState | null;
  showToast: (message: string, undo?: { label: string; onUndo: () => void }) => void;
  dismissToast: () => void;

  // Tabs & Groups & Trash
  tabs: Tab[];
  activeTab: Tab;
  incognitoMode: boolean;
  setIncognitoMode: (v: boolean) => void;
  groups: TabGroup[];
  trash: TrashedTab[];
  createTab: (url?: string, opts?: { incognito?: boolean; background?: boolean; groupId?: number | null }) => Tab;
  selectTab: (id: string) => void;
  closeTab: (id: string) => void;
  closeAllTabs: (incognito: boolean) => void;
  sleepOtherTabs: () => number;
  navigateTab: (url: string, opts?: { tabId?: string; skipClean?: boolean }) => void;
  goBack: () => void;
  goForward: () => void;
  reloadTab: () => void;
  stopTab: () => void;
  toggleReaderMode: () => void;
  setTabLoading: (id: string, loading: boolean, progress?: number) => void;
  setTabTitle: (id: string, title: string) => void;
  addGroup: (name: string, color: number) => TabGroup;
  renameGroup: (id: number, name: string) => void;
  setGroupColor: (id: number, color: number) => void;
  toggleGroupCollapsed: (id: number) => void;
  deleteGroup: (id: number) => void;
  moveTabToGroup: (tabId: string, groupId: number | null) => void;
  moveTabOrder: (tabId: string, delta: number) => void;
  restoreTrashedTab: (id: string) => void;
  restoreAllTrash: () => void;
  clearTrash: () => void;

  // Sites (exact-host-first resolution law from Prefs.java v1.4.36)
  sites: Record<string, SiteOverride>;
  getSiteOverride: <K extends keyof SiteOverride>(domain: string, key: K, fallback: SiteOverride[K]) => SiteOverride[K];
  setSiteOverride: <K extends keyof SiteOverride>(domain: string, key: K, value: SiteOverride[K]) => void;
  addSiteFilter: (domain: string, rule: string) => void;
  addSiteZap: (domain: string, selector: string) => void;
  resetSite: (domain: string) => void;
  resetAllSiteKey: (key: keyof SiteOverride) => number;

  // Speed dial
  speedDial: SpeedDialItem[];
  speedDialFolders: SpeedDialFolder[];
  addSpeedDial: (title: string, url: string, folderId?: string | null) => void;
  renameSpeedDial: (id: string, title: string, url: string) => void;
  removeSpeedDial: (id: string) => void;
  moveSpeedDialToFolder: (id: string, folderId: string | null) => void;
  addSpeedDialFolder: (name: string) => SpeedDialFolder;
  renameSpeedDialFolder: (id: string, name: string) => void;
  deleteSpeedDialFolder: (id: string) => void;

  // Bookmarks
  bookmarks: Bookmark[];
  isBookmarked: (url: string) => boolean;
  addBookmark: (title: string, url: string, folder?: string) => void;
  removeBookmark: (idOrUrl: string) => void;
  updateBookmark: (id: string, patch: Partial<Bookmark>) => void;
  renameBookmarkFolder: (oldName: string, newName: string) => void;
  deleteBookmarkFolder: (name: string) => void;

  // History
  history: HistoryEntry[];
  addHistory: (title: string, url: string) => void;
  removeHistoryItem: (id: string) => void;
  clearHistory: () => void;

  // Watch Later
  watchLater: WatchLaterItem[];
  addWatchLater: (url: string, title: string) => void;
  toggleWatchLaterRead: (id: string) => void;
  removeWatchLater: (id: string) => void;
  clearReadWatchLater: () => number;

  // Workspaces
  workspaces: Workspace[];
  switchWorkspace: (name: string) => void;
  createWorkspace: (name: string, profile?: string) => boolean;
  renameWorkspace: (oldName: string, newName: string) => boolean;
  updateWorkspaceProfile: (name: string, profile: string) => void;
  deleteWorkspace: (name: string) => void;

  // Engines
  customEngines: SearchEngine[];
  addCustomEngine: (name: string, url: string, bang: string) => string | null;
  removeCustomEngine: (idx: number) => void;

  // Downloads
  downloads: DownloadItem[];
  queueDownload: (filename: string, url: string, mimeType?: string) => void;
  toggleDownloadPause: (id: string) => void;
  retryDownload: (id: string) => void;
  removeDownload: (id: string) => void;
  clearFinishedDownloads: () => void;

  // Offline pages
  offlinePages: OfflinePage[];
  saveOfflinePage: (title: string, url: string, content: string) => void;
  removeOfflinePage: (id: string) => void;

  // Authenticator
  totpAccounts: TotpAccount[];
  addTotpAccount: (acc: Omit<TotpAccount, 'id' | 'addedAt'>) => void;
  removeTotpAccount: (id: string) => void;

  // Vault
  vaultEntries: VaultEntry[];
  vaultUnlocked: boolean;
  vaultPassphrase: string | null;
  unlockVault: (passphrase: string) => void;
  lockVault: () => void;
  addVaultEntry: (entry: Omit<VaultEntry, 'id' | 'addedAt'>) => void;
  updateVaultEntry: (id: string, patch: Partial<VaultEntry>) => void;
  removeVaultEntry: (id: string) => void;

  // Userscripts
  userscripts: Userscript[];
  addUserscript: (script: Userscript) => void;
  updateUserscript: (id: string, patch: Partial<Userscript>) => void;
  removeUserscript: (id: string) => void;

  // Filter lists
  customLists: CustomFilterList[];
  addCustomList: (name: string, url: string, rules: string) => void;
  toggleCustomList: (id: string) => void;
  removeCustomList: (id: string) => void;

  // Sessions & Profiles (wip/v1437)
  sessions: SavedSession[];
  saveCurrentSession: (name: string) => void;
  restoreSession: (id: string) => void;
  deleteSession: (id: string) => void;
  profiles: AutofillProfile[];
  addProfile: (p: Omit<AutofillProfile, 'id'>) => void;
  removeProfile: (id: string) => void;

  // Clear browsing data / Backup
  clearBrowsingData: (opts: { history: boolean; sites: boolean; downloads: boolean; vault: boolean; tabs: boolean }) => void;
  exportBackup: (includeVault: boolean) => string;
  importBackup: (json: string) => { ok: boolean; message: string };
}

const BoltContext = createContext<BoltContextValue | null>(null);

export function BoltProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [prefs, setPrefs] = useState<BoltPrefs>(initial.prefs);
  const [isDark, setIsDark] = useState<boolean>(() =>
    applySkin(
      initial.prefs.skin,
      initial.prefs.theme,
      initial.prefs.accent,
      initial.prefs.animSpeed,
      initial.prefs.glassAdapt
    )
  );
  const [sites, setSites] = useState<Record<string, SiteOverride>>(initial.sites);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initial.bookmarks);
  const [history, setHistory] = useState<HistoryEntry[]>(initial.history);
  const [watchLater, setWatchLater] = useState<WatchLaterItem[]>(initial.watchLater);
  const [groups, setGroups] = useState<TabGroup[]>(initial.groups);
  const [tabs, setTabs] = useState<Tab[]>(initial.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(initial.activeTabId);
  const [trash, setTrash] = useState<TrashedTab[]>(initial.trash);
  const [speedDial, setSpeedDial] = useState<SpeedDialItem[]>(initial.speedDial);
  const [speedDialFolders, setSpeedDialFolders] = useState<SpeedDialFolder[]>(initial.speedDialFolders);
  const [workspaces, setWorkspaces] = useState<Workspace[]>(initial.workspaces);
  const [customEngines, setCustomEngines] = useState<SearchEngine[]>(initial.customEngines);
  const [downloads, setDownloads] = useState<DownloadItem[]>(initial.downloads);
  const [offlinePages, setOfflinePages] = useState<OfflinePage[]>(initial.offlinePages);
  const [totpAccounts, setTotpAccounts] = useState<TotpAccount[]>(initial.totpAccounts);
  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>(initial.vaultEntries);
  const [userscripts, setUserscripts] = useState<Userscript[]>(initial.userscripts);
  const [customLists, setCustomLists] = useState<CustomFilterList[]>(initial.customLists);
  const [sessions, setSessions] = useState<SavedSession[]>(initial.sessions);
  const [profiles, setProfiles] = useState<AutofillProfile[]>(initial.profiles);

  const [screenStack, setScreenStack] = useState<AppScreen[]>(['browser']);
  const [incognitoMode, setIncognitoMode] = useState(false);
  const [omniboxOpen, setOmniboxOpen] = useState(false);
  const [omniboxSeed, setOmniboxSeed] = useState('');
  const [siteSheetOpen, setSiteSheetOpen] = useState(false);
  const [quickSheetOpen, setQuickSheetOpen] = useState(false);
  const [dashOpen, setDashOpen] = useState(false);
  const [devConsole, setDevConsole] = useState<DevConsoleEntry[]>(() => [
    {
      id: 'boot-1',
      level: 'log',
      message: `Bolt ${BOLT_VERSION} ready · skin=${initial.prefs.skin} motion=${initial.prefs.animSpeed}`,
      source: 'bolt:runtime',
      time: Date.now(),
    },
  ]);
  const [devNetwork, setDevNetwork] = useState<DevNetworkEntry[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [vaultPassphrase, setVaultPassphrase] = useState<string | null>(null);
  const lastCleanToastRef = useRef(0);

  const screen = screenStack[screenStack.length - 1] ?? 'browser';

  const setScreen = useCallback((s: AppScreen) => {
    setScreenStack((prev) => {
      if (s === 'browser') return ['browser'];
      if (prev[prev.length - 1] === s) return prev;
      return [...prev, s];
    });
  }, []);

  const goBackScreen = useCallback(() => {
    setScreenStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['browser']));
  }, []);

  const showToast = useCallback((message: string, undo?: { label: string; onUndo: () => void }) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, undoLabel: undo?.label, onUndo: undo?.onUndo });
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 4500 : 2600);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const logDevConsole = useCallback((level: 'log' | 'warn' | 'error', message: string, source = 'bolt:page') => {
    setDevConsole((prev) => [...prev.slice(-199), { id: makeId(), level, message, source, time: Date.now() }]);
  }, []);

  const logDevNetwork = useCallback((url: string, verdict: 'allow' | 'block', rule?: string) => {
    setDevNetwork((prev) => [
      ...prev.slice(-199),
      { id: makeId(), url, host: hostOf(url) || url, verdict, rule, time: Date.now() },
    ]);
  }, []);

  const clearDevLogs = useCallback(() => {
    setDevConsole([]);
    setDevNetwork([]);
  }, []);

  // Apply skin, motion speed, and glass adaptation dynamically
  useEffect(() => {
    const dark = applySkin(prefs.skin, prefs.theme, prefs.accent, prefs.animSpeed, prefs.glassAdapt);
    setIsDark(dark);
    if (prefs.theme === 2) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () =>
        setIsDark(applySkin(prefs.skin, prefs.theme, prefs.accent, prefs.animSpeed, prefs.glassAdapt));
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [prefs.skin, prefs.theme, prefs.accent, prefs.animSpeed, prefs.glassAdapt]);

  // Persist non-incognito state (debounced like Prefs.java's 400ms writer)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const persisted: PersistedState = {
          prefs,
          sites,
          bookmarks,
          history,
          watchLater,
          groups,
          tabs: tabs.filter((t) => !t.incognito),
          activeTabId: tabs.find((t) => t.id === activeTabId && !t.incognito)?.id || tabs.find((t) => !t.incognito)?.id || '',
          trash,
          speedDial,
          speedDialFolders,
          workspaces,
          customEngines,
          downloads,
          offlinePages,
          totpAccounts,
          vaultEntries,
          userscripts,
          customLists,
          sessions,
          profiles,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
      } catch {
        // ignore quota errors
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [
    prefs, sites, bookmarks, history, watchLater, groups, tabs, activeTabId,
    trash, speedDial, speedDialFolders, workspaces, customEngines, downloads,
    offlinePages, totpAccounts, vaultEntries, userscripts, customLists,
    sessions, profiles,
  ]);

  const updatePrefs = useCallback((patch: Partial<BoltPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeTab = useMemo(() => {
    return tabs.find((t) => t.id === activeTabId) || tabs[0] || makeHomeTab(false);
  }, [tabs, activeTabId]);

  // Exact-host-first site override resolution (Prefs.java v1.4.36)
  const getSiteOverride = useCallback(
    <K extends keyof SiteOverride>(domain: string, key: K, fallback: SiteOverride[K]): SiteOverride[K] => {
      const h = (domain || '').toLowerCase();
      if (h) {
        const exact = sites[h];
        if (exact && key in exact && exact[key] !== undefined) return exact[key];
        const base = baseDomain(h);
        if (base && base !== h) {
          const baseEntry = sites[base];
          if (baseEntry && key in baseEntry && baseEntry[key] !== undefined) return baseEntry[key];
        }
      }
      return fallback;
    },
    [sites]
  );

  const setSiteOverride = useCallback(
    <K extends keyof SiteOverride>(domain: string, key: K, value: SiteOverride[K]) => {
      const h = (domain || '').toLowerCase();
      if (!h) return;
      setSites((prev) => ({
        ...prev,
        [h]: { ...(prev[h] || {}), [key]: value },
      }));
    },
    []
  );

  const addSiteFilter = useCallback((domain: string, rule: string) => {
    const h = domain.toLowerCase();
    if (!h || !rule.trim()) return;
    setSites((prev) => {
      const existing = prev[h] || {};
      return { ...prev, [h]: { ...existing, filters: [...(existing.filters || []), rule.trim()] } };
    });
  }, []);

  const addSiteZap = useCallback((domain: string, selector: string) => {
    const h = domain.toLowerCase();
    if (!h || !selector.trim()) return;
    setSites((prev) => {
      const existing = prev[h] || {};
      return { ...prev, [h]: { ...existing, zaps: [...(existing.zaps || []), selector.trim()] } };
    });
  }, []);

  const resetSite = useCallback((domain: string) => {
    const h = domain.toLowerCase();
    setSites((prev) => {
      const next = { ...prev };
      delete next[h];
      return next;
    });
  }, []);

  const resetAllSiteKey = useCallback((key: keyof SiteOverride) => {
    let count = 0;
    setSites((prev) => {
      const next: Record<string, SiteOverride> = {};
      for (const [d, o] of Object.entries(prev)) {
        if (key in o) {
          const copy = { ...o };
          delete copy[key];
          count++;
          if (Object.keys(copy).length > 0) next[d] = copy;
        } else {
          next[d] = o;
        }
      }
      return next;
    });
    return count;
  }, []);

  // History helpers
  const addHistory = useCallback((title: string, url: string) => {
    if (!url || url.startsWith('bolt:')) return;
    setHistory((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].url === url) {
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], time: Date.now(), title: title || copy[copy.length - 1].title };
        return copy;
      }
      return [...prev.slice(-1999), { id: makeId(), title: title || url, url, time: Date.now() }];
    });
  }, []);

  // Tab management
  const createTab = useCallback(
    (url = 'bolt:home', opts?: { incognito?: boolean; background?: boolean; groupId?: number | null }): Tab => {
      const incog = opts?.incognito ?? false;
      const tab: Tab = {
        id: makeId(),
        url,
        title: url === 'bolt:home' ? (incog ? 'Incognito' : 'Home') : hostOf(url) || url,
        history: [url],
        historyIndex: 0,
        groupId: incog ? null : opts?.groupId ?? null,
        incognito: incog,
        sleeping: false,
        lastActive: Date.now(),
        readerMode: false,
        loading: url !== 'bolt:home',
        loadProgress: url !== 'bolt:home' ? 25 : 0,
      };
      setTabs((prev) => [...prev, tab]);
      if (!opts?.background) {
        setActiveTabId(tab.id);
        setIncognitoMode(incog);
        setScreen('browser');
        if (url === 'bolt:home') {
          triggerLightning({ iconId: prefs.appIcon, intensity: 'full', originX: 0.5, originY: 0.3 });
        }
      }
      if (!incog && url !== 'bolt:home') {
        addHistory(tab.title, url);
      }
      return tab;
    },
    [addHistory, prefs.appIcon, setScreen]
  );

  const selectTab = useCallback((id: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, sleeping: false, lastActive: Date.now() } : t))
    );
    const target = tabs.find((t) => t.id === id);
    if (target) setIncognitoMode(target.incognito);
    setActiveTabId(id);
    setScreen('browser');
  }, [tabs, setScreen]);

  const closeTab = useCallback(
    (id: string) => {
      setTabs((prev) => {
        const target = prev.find((t) => t.id === id);
        if (!target) return prev;
        if (!target.incognito && prefs.tabTrash && target.url !== 'bolt:home' && target.url.startsWith('http')) {
          setTrash((tr) => [
            { id: makeId(), url: target.url, title: target.title, groupId: target.groupId, closedAt: Date.now() },
            ...tr,
          ]);
        }
        const remaining = prev.filter((t) => t.id !== id);
        if (remaining.length === 0) {
          const fresh = makeHomeTab(false);
          setActiveTabId(fresh.id);
          setIncognitoMode(false);
          return [fresh];
        }
        if (activeTabId === id) {
          const sameMode = remaining.filter((t) => t.incognito === target.incognito);
          const next = sameMode[sameMode.length - 1] || remaining[remaining.length - 1];
          setActiveTabId(next.id);
          setIncognitoMode(next.incognito);
        }
        return remaining;
      });
      showToast('Tab closed');
    },
    [activeTabId, prefs.tabTrash, showToast]
  );

  const closeAllTabs = useCallback(
    (incog: boolean) => {
      setTabs((prev) => {
        const toClose = prev.filter((t) => t.incognito === incog);
        if (!incog && prefs.tabTrash) {
          const trashed = toClose
            .filter((t) => t.url !== 'bolt:home' && t.url.startsWith('http'))
            .map((t) => ({ id: makeId(), url: t.url, title: t.title, groupId: t.groupId, closedAt: Date.now() }));
          if (trashed.length > 0) setTrash((tr) => [...trashed, ...tr]);
        }
        const keep = prev.filter((t) => t.incognito !== incog);
        if (keep.length === 0) {
          const fresh = makeHomeTab(false);
          setActiveTabId(fresh.id);
          setIncognitoMode(false);
          return [fresh];
        }
        setActiveTabId(keep[keep.length - 1].id);
        setIncognitoMode(keep[keep.length - 1].incognito);
        return keep;
      });
      showToast(incog ? 'All incognito tabs closed & wiped' : 'All tabs closed');
    },
    [prefs.tabTrash, showToast]
  );

  const sleepOtherTabs = useCallback(() => {
    let count = 0;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId && !t.sleeping && t.url !== 'bolt:home') {
          count++;
          return { ...t, sleeping: true };
        }
        return t;
      })
    );
    return count;
  }, [activeTabId]);

  const navigateTab = useCallback(
    (rawUrl: string, opts?: { tabId?: string; skipClean?: boolean }) => {
      const targetId = opts?.tabId || activeTabId;
      let finalUrl = rawUrl.trim();
      if (!finalUrl.startsWith('bolt:') && !opts?.skipClean) {
        const host = hostOf(finalUrl);
        const shouldClean = getSiteOverride(host, 'clean', prefs.cleanTrackers);
        if (shouldClean) {
          const n = countTrackers(finalUrl);
          if (n > 0) {
            finalUrl = cleanUrl(finalUrl);
            const now = Date.now();
            if (now - lastCleanToastRef.current > 4000) {
              lastCleanToastRef.current = now;
              showToast(`Stripped ${n} tracking parameter${n === 1 ? '' : 's'}`);
            }
          }
        }
      }
      const isSearchUrl = finalUrl.startsWith('bolt:search?q=');
      let nextTitle = finalUrl === 'bolt:home' ? 'Home' : hostOf(finalUrl) || finalUrl;
      if (isSearchUrl) {
        try {
          nextTitle = decodeURIComponent(finalUrl.slice('bolt:search?q='.length));
        } catch {
          nextTitle = 'Search';
        }
      }
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== targetId) return t;
          const nextHist = [...t.history.slice(0, t.historyIndex + 1), finalUrl];
          return {
            ...t,
            url: finalUrl,
            title: t.incognito && finalUrl === 'bolt:home' ? 'Incognito' : nextTitle,
            history: nextHist,
            historyIndex: nextHist.length - 1,
            readerMode: false,
            sleeping: false,
            loading: !finalUrl.startsWith('bolt:'),
            loadProgress: !finalUrl.startsWith('bolt:') ? 28 : 0,
            lastActive: Date.now(),
          };
        })
      );
      if (!finalUrl.startsWith('bolt:')) {
        const host = hostOf(finalUrl);
        const adblockOn = getSiteOverride(host, 'adblock', prefs.adblock) ?? prefs.adblock;
        if (adblockOn) {
          const rulesText = collectActiveRulesText({
            customRules: prefs.customRules,
            listPeterlowe: prefs.listPeterlowe,
            listEasylist: prefs.listEasylist,
            listEasyprivacy: prefs.listEasyprivacy,
            filterTiers: prefs.filterTiers,
            customListRules: customLists.filter((l) => l.enabled).map((l) => l.rules),
          });
          const verdict = testUrlAgainstRules(finalUrl, parseFilterLines(rulesText));
          logDevNetwork(finalUrl, verdict.blocked ? 'block' : 'allow', verdict.matchedRule || undefined);
          if (verdict.blocked) {
            logDevConsole('warn', `Blocked ${host} (${verdict.matchedRule})`, 'adblock');
          }
        } else {
          logDevNetwork(finalUrl, 'allow');
        }
        logDevConsole('log', `navigate → ${finalUrl}`, 'nav');
      }
      const tab = tabs.find((t) => t.id === targetId);
      if (tab && !tab.incognito && finalUrl !== 'bolt:home') {
        addHistory(nextTitle, finalUrl);
      }
      setScreen('browser');
    },
    [
      activeTabId,
      getSiteOverride,
      prefs.cleanTrackers,
      prefs.adblock,
      prefs.customRules,
      prefs.listPeterlowe,
      prefs.listEasylist,
      prefs.listEasyprivacy,
      prefs.filterTiers,
      customLists,
      logDevNetwork,
      logDevConsole,
      showToast,
      tabs,
      addHistory,
      setScreen,
    ]
  );

  const goBack = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex <= 0) return t;
        const idx = t.historyIndex - 1;
        const u = t.history[idx];
        return {
          ...t,
          url: u,
          title: u === 'bolt:home' ? (t.incognito ? 'Incognito' : 'Home') : hostOf(u) || u,
          historyIndex: idx,
          readerMode: false,
          loading: u !== 'bolt:home',
          loadProgress: u !== 'bolt:home' ? 30 : 0,
        };
      })
    );
  }, [activeTabId]);

  const goForward = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex >= t.history.length - 1) return t;
        const idx = t.historyIndex + 1;
        const u = t.history[idx];
        return {
          ...t,
          url: u,
          title: u === 'bolt:home' ? (t.incognito ? 'Incognito' : 'Home') : hostOf(u) || u,
          historyIndex: idx,
          readerMode: false,
          loading: u !== 'bolt:home',
          loadProgress: u !== 'bolt:home' ? 30 : 0,
        };
      })
    );
  }, [activeTabId]);

  const reloadTab = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId && t.url !== 'bolt:home'
          ? { ...t, loading: true, loadProgress: 20, lastActive: Date.now() }
          : t
      )
    );
  }, [activeTabId]);

  const stopTab = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, loading: false, loadProgress: 0 } : t))
    );
  }, [activeTabId]);

  const toggleReaderMode = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, readerMode: !t.readerMode } : t))
    );
  }, [activeTabId]);

  const setTabLoading = useCallback((id: string, loading: boolean, progress = 0) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, loading, loadProgress: progress } : t)));
  }, []);

  const setTabTitle = useCallback((id: string, title: string) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)));
  }, []);

  // Groups
  const addGroup = useCallback((name: string, color: number): TabGroup => {
    const g: TabGroup = { id: Date.now(), name: name.trim() || 'Group', color, collapsed: false };
    setGroups((prev) => [...prev, g]);
    return g;
  }, []);

  const renameGroup = useCallback((id: number, name: string) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, name: name.trim() || g.name } : g)));
  }, []);

  const setGroupColor = useCallback((id: number, color: number) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, color } : g)));
  }, []);

  const toggleGroupCollapsed = useCallback((id: number) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, collapsed: !g.collapsed } : g)));
  }, []);

  const deleteGroup = useCallback((id: number) => {
    setTabs((prev) => prev.map((t) => (t.groupId === id ? { ...t, groupId: null } : t)));
    setGroups((prev) => prev.filter((g) => g.id !== id));
    showToast('Group deleted');
  }, [showToast]);

  const moveTabToGroup = useCallback((tabId: string, groupId: number | null) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId } : t)));
  }, []);

  const moveTabOrder = useCallback((tabId: string, delta: number) => {
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === tabId);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  }, []);

  const restoreTrashedTab = useCallback(
    (id: string) => {
      const item = trash.find((t) => t.id === id);
      if (!item) return;
      setTrash((prev) => prev.filter((t) => t.id !== id));
      createTab(item.url, { incognito: false });
    },
    [trash, createTab]
  );

  const restoreAllTrash = useCallback(() => {
    const urls = trash.map((t) => t.url);
    setTrash([]);
    urls.forEach((u, i) => createTab(u, { background: i > 0 }));
    showToast(`Restored ${urls.length} tab${urls.length === 1 ? '' : 's'}`);
  }, [trash, createTab, showToast]);

  const clearTrash = useCallback(() => setTrash([]), []);

  // Speed dial
  const addSpeedDial = useCallback((title: string, url: string, folderId: string | null = null) => {
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    setSpeedDial((prev) => [...prev, { id: makeId(), title: title.trim() || hostOf(normalized), url: normalized, folderId }]);
    showToast('Shortcut added');
  }, [showToast]);

  const renameSpeedDial = useCallback((id: string, title: string, url: string) => {
    setSpeedDial((prev) => prev.map((s) => (s.id === id ? { ...s, title, url } : s)));
  }, []);

  const removeSpeedDial = useCallback((id: string) => {
    const removed = speedDial.find((s) => s.id === id);
    setSpeedDial((prev) => prev.filter((s) => s.id !== id));
    if (removed) {
      showToast('Shortcut removed', {
        label: 'Undo',
        onUndo: () => setSpeedDial((prev) => [...prev, removed]),
      });
    }
  }, [speedDial, showToast]);

  const moveSpeedDialToFolder = useCallback((id: string, folderId: string | null) => {
    setSpeedDial((prev) => prev.map((s) => (s.id === id ? { ...s, folderId } : s)));
  }, []);

  const addSpeedDialFolder = useCallback((name: string): SpeedDialFolder => {
    const f: SpeedDialFolder = { id: makeId(), name: name.trim() || 'Folder' };
    setSpeedDialFolders((prev) => [...prev, f]);
    return f;
  }, []);

  const renameSpeedDialFolder = useCallback((id: string, name: string) => {
    setSpeedDialFolders((prev) => prev.map((f) => (f.id === id ? { ...f, name: name.trim() || f.name } : f)));
  }, []);

  const deleteSpeedDialFolder = useCallback((id: string) => {
    setSpeedDial((prev) => prev.map((s) => (s.folderId === id ? { ...s, folderId: null } : s)));
    setSpeedDialFolders((prev) => prev.filter((f) => f.id !== id));
    showToast('Folder deleted');
  }, [showToast]);

  // Bookmarks
  const isBookmarked = useCallback((url: string) => bookmarks.some((b) => b.url === url), [bookmarks]);

  const addBookmark = useCallback(
    (title: string, url: string, folder = '') => {
      if (!url || url.startsWith('bolt:')) return;
      setBookmarks((prev) => {
        if (prev.some((b) => b.url === url)) return prev;
        return [{ id: makeId(), title: title || url, url, folder, time: Date.now() }, ...prev];
      });
      showToast('Bookmark added');
    },
    [showToast]
  );

  const removeBookmark = useCallback(
    (idOrUrl: string) => {
      const idx = bookmarks.findIndex((b) => b.id === idOrUrl || b.url === idOrUrl);
      if (idx < 0) return;
      const removed = bookmarks[idx];
      setBookmarks((prev) => prev.filter((b) => b.id !== removed.id));
      showToast('Bookmark removed', {
        label: 'Undo',
        onUndo: () =>
          setBookmarks((prev) => {
            const copy = [...prev];
            copy.splice(Math.min(idx, copy.length), 0, removed);
            return copy;
          }),
      });
    },
    [bookmarks, showToast]
  );

  const updateBookmark = useCallback((id: string, patch: Partial<Bookmark>) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }, []);

  const renameBookmarkFolder = useCallback((oldName: string, newName: string) => {
    setBookmarks((prev) => prev.map((b) => (b.folder === oldName ? { ...b, folder: newName } : b)));
  }, []);

  const deleteBookmarkFolder = useCallback((name: string) => {
    setBookmarks((prev) => prev.map((b) => (b.folder === name ? { ...b, folder: '' } : b)));
  }, []);

  const removeHistoryItem = useCallback((id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('History cleared');
  }, [showToast]);

  // Watch Later
  const addWatchLater = useCallback((url: string, title: string) => {
    if (!url || url.startsWith('bolt:')) return;
    setWatchLater((prev) => [
      { id: makeId(), url, title: title || url, addedAt: Date.now(), read: false },
      ...prev.filter((w) => w.url !== url),
    ]);
    showToast('Saved to Watch later');
  }, [showToast]);

  const toggleWatchLaterRead = useCallback((id: string) => {
    setWatchLater((prev) => prev.map((w) => (w.id === id ? { ...w, read: !w.read } : w)));
  }, []);

  const removeWatchLater = useCallback((id: string) => {
    const removed = watchLater.find((w) => w.id === id);
    setWatchLater((prev) => prev.filter((w) => w.id !== id));
    if (removed) {
      showToast('Removed from Watch later', {
        label: 'Undo',
        onUndo: () => setWatchLater((prev) => [removed, ...prev]),
      });
    }
  }, [watchLater, showToast]);

  const clearReadWatchLater = useCallback(() => {
    const n = watchLater.filter((w) => w.read).length;
    setWatchLater((prev) => prev.filter((w) => !w.read));
    return n;
  }, [watchLater]);

  // Workspaces (port of Workspaces.kt)
  const switchWorkspace = useCallback(
    (targetName: string) => {
      if (targetName === prefs.activeWorkspace) return;
      const liveSnapshot = tabs
        .filter((t) => !t.incognito && t.url.startsWith('http'))
        .map((t) => ({ title: t.title, url: t.url }));
      const target = workspaces.find((w) => w.name === targetName);
      if (!target) return;

      setWorkspaces((prev) =>
        prev.map((w) =>
          w.name === prefs.activeWorkspace
            ? { ...w, at: Date.now(), tabs: liveSnapshot, profile: prefs.profileName }
            : w
        )
      );
      setPrefs((prev) => ({
        ...prev,
        activeWorkspace: targetName,
        profileName: target.profile || prev.profileName,
      }));
      const nextTabs: Tab[] =
        target.tabs.length > 0
          ? target.tabs.map((t) => ({
              id: makeId(),
              url: t.url,
              title: t.title || hostOf(t.url),
              history: [t.url],
              historyIndex: 0,
              groupId: null,
              incognito: false,
              sleeping: false,
              lastActive: Date.now(),
              readerMode: false,
              loading: false,
              loadProgress: 0,
            }))
          : [makeHomeTab(false)];
      setTabs(nextTabs);
      setActiveTabId(nextTabs[0].id);
      setIncognitoMode(false);
      showToast(`Switched to ${targetName}`);
    },
    [prefs.activeWorkspace, prefs.profileName, tabs, workspaces, showToast]
  );

  const createWorkspace = useCallback((name: string, profile = '') => {
    const n = name.trim();
    if (!n || workspaces.some((w) => w.name.toLowerCase() === n.toLowerCase())) return false;
    setWorkspaces((prev) => [...prev, { name: n, at: Date.now(), profile, tabs: [] }]);
    return true;
  }, [workspaces]);

  const renameWorkspace = useCallback((oldName: string, newName: string) => {
    const n = newName.trim();
    if (!n || workspaces.some((w) => w.name.toLowerCase() === n.toLowerCase())) return false;
    setWorkspaces((prev) => prev.map((w) => (w.name === oldName ? { ...w, name: n } : w)));
    if (prefs.activeWorkspace === oldName) {
      setPrefs((prev) => ({ ...prev, activeWorkspace: n }));
    }
    return true;
  }, [workspaces, prefs.activeWorkspace]);

  const updateWorkspaceProfile = useCallback((name: string, profile: string) => {
    setWorkspaces((prev) => prev.map((w) => (w.name === name ? { ...w, profile } : w)));
    if (prefs.activeWorkspace === name) {
      setPrefs((prev) => ({ ...prev, profileName: profile }));
    }
  }, [prefs.activeWorkspace]);

  const deleteWorkspace = useCallback((name: string) => {
    if (name === prefs.activeWorkspace) return;
    setWorkspaces((prev) => prev.filter((w) => w.name !== name));
  }, [prefs.activeWorkspace]);

  // Custom engines
  const addCustomEngine = useCallback(
    (name: string, url: string, bang: string): string | null => {
      const n = name.trim();
      const u = url.trim();
      const b = bang.trim().toLowerCase().replace(/^!/, '');
      if (!n) return 'Name is required';
      if (!u.includes('%s')) return 'The URL needs %s where the query goes';
      if (!u.startsWith('http')) return 'The URL must start with https://';
      if (b && customEngines.some((e) => e.bang.toLowerCase() === b)) {
        return `The !${b} keyword is already used`;
      }
      setCustomEngines((prev) => [...prev, { name: n, url: u, bang: b }]);
      return null;
    },
    [customEngines]
  );

  const removeCustomEngine = useCallback((idx: number) => {
    setCustomEngines((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  // Downloads simulation (real progress + pause/resume/retry)
  const queueDownload = useCallback((filename: string, url: string, mimeType = 'application/octet-stream') => {
    const id = makeId();
    const total = 1024 * 1024 * (1 + Math.floor(Math.random() * 8));
    setDownloads((prev) => [
      {
        id,
        filename,
        url,
        mimeType,
        totalBytes: total,
        downloadedBytes: 0,
        status: 'downloading',
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    showToast(`Download started: ${filename}`);
  }, [showToast]);

  useEffect(() => {
    const active = downloads.some((d) => d.status === 'downloading');
    if (!active) return;
    const iv = window.setInterval(() => {
      setDownloads((prev) =>
        prev.map((d) => {
          if (d.status !== 'downloading') return d;
          const nextBytes = Math.min(d.totalBytes, d.downloadedBytes + Math.ceil(d.totalBytes * 0.22));
          return {
            ...d,
            downloadedBytes: nextBytes,
            status: nextBytes >= d.totalBytes ? 'complete' : 'downloading',
          };
        })
      );
    }, 550);
    return () => window.clearInterval(iv);
  }, [downloads]);

  const toggleDownloadPause = useCallback((id: string) => {
    setDownloads((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        if (d.status === 'downloading') return { ...d, status: 'paused' };
        if (d.status === 'paused' || d.status === 'queued') return { ...d, status: 'downloading' };
        return d;
      })
    );
  }, []);

  const retryDownload = useCallback((id: string) => {
    setDownloads((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'downloading', downloadedBytes: 0 } : d))
    );
  }, []);

  const removeDownload = useCallback((id: string) => {
    setDownloads((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const clearFinishedDownloads = useCallback(() => {
    setDownloads((prev) => prev.filter((d) => d.status === 'downloading' || d.status === 'paused' || d.status === 'queued'));
  }, []);

  // Offline pages
  const saveOfflinePage = useCallback((title: string, url: string, content: string) => {
    const sizeBytes = new Blob([content]).size;
    setOfflinePages((prev) => [
      { id: makeId(), title: title || url, url, content, savedAt: Date.now(), sizeBytes },
      ...prev.filter((p) => p.url !== url),
    ]);
    showToast('Saved offline');
  }, [showToast]);

  const removeOfflinePage = useCallback((id: string) => {
    const removed = offlinePages.find((p) => p.id === id);
    setOfflinePages((prev) => prev.filter((p) => p.id !== id));
    if (removed) {
      showToast('Saved page deleted', {
        label: 'Undo',
        onUndo: () => setOfflinePages((prev) => [removed, ...prev]),
      });
    }
  }, [offlinePages, showToast]);

  // Authenticator
  const addTotpAccount = useCallback((acc: Omit<TotpAccount, 'id' | 'addedAt'>) => {
    setTotpAccounts((prev) => [...prev, { ...acc, id: makeId(), addedAt: Date.now() }]);
    showToast('2FA account added');
  }, [showToast]);

  const removeTotpAccount = useCallback((id: string) => {
    setTotpAccounts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // Vault
  const unlockVault = useCallback((passphrase: string) => {
    setVaultPassphrase(passphrase);
  }, []);

  const lockVault = useCallback(() => {
    setVaultPassphrase(null);
  }, []);

  const addVaultEntry = useCallback((entry: Omit<VaultEntry, 'id' | 'addedAt'>) => {
    setVaultEntries((prev) => [{ ...entry, id: makeId(), addedAt: Date.now() }, ...prev]);
    showToast('Login saved');
  }, [showToast]);

  const updateVaultEntry = useCallback((id: string, patch: Partial<VaultEntry>) => {
    setVaultEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const removeVaultEntry = useCallback((id: string) => {
    setVaultEntries((prev) => prev.filter((e) => e.id !== id));
    showToast('Entry removed');
  }, [showToast]);

  // Userscripts
  const addUserscript = useCallback((script: Userscript) => {
    setUserscripts((prev) => [...prev, script]);
    showToast('Script installed');
  }, [showToast]);

  const updateUserscript = useCallback((id: string, patch: Partial<Userscript>) => {
    setUserscripts((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const removeUserscript = useCallback((id: string) => {
    setUserscripts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Filter lists
  const addCustomList = useCallback((name: string, url: string, rules: string) => {
    setCustomLists((prev) => [
      ...prev,
      { id: makeId(), name: name.trim(), url: url.trim(), rules, enabled: true, updatedAt: Date.now() },
    ]);
    showToast('Filter list added');
  }, [showToast]);

  const toggleCustomList = useCallback((id: string) => {
    setCustomLists((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l)));
  }, []);

  const removeCustomList = useCallback((id: string) => {
    setCustomLists((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const saveCurrentSession = useCallback(
    (name: string) => {
      const cleanName = name.trim() || `Session ${new Date().toLocaleString()}`;
      const list = tabs
        .filter((t) => !t.incognito && t.url !== 'bolt:home')
        .map((t) => ({ title: t.title, url: t.url }));
      setSessions((prev) => [
        { id: makeId(), name: cleanName, savedAt: Date.now(), tabs: list },
        ...prev,
      ]);
      showToast(`Saved session "${cleanName}" (${list.length} tab${list.length === 1 ? '' : 's'})`);
    },
    [tabs, showToast]
  );

  const restoreSession = useCallback(
    (id: string) => {
      const found = sessions.find((s) => s.id === id);
      if (!found || found.tabs.length === 0) {
        showToast('Session has no tabs');
        return;
      }
      found.tabs.forEach((t, idx) => {
        createTab(t.url, { background: idx > 0, incognito: false });
      });
      showToast(`Restored ${found.tabs.length} tab${found.tabs.length === 1 ? '' : 's'}`);
    },
    [sessions, createTab, showToast]
  );

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast('Session removed');
  }, [showToast]);

  const addProfile = useCallback((p: Omit<AutofillProfile, 'id'>) => {
    setProfiles((prev) => [{ ...p, id: makeId() }, ...prev]);
    showToast('Profile saved');
  }, [showToast]);

  const removeProfile = useCallback((id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    showToast('Profile deleted');
  }, [showToast]);

  const clearBrowsingData = useCallback(
    (opts: { history: boolean; sites: boolean; downloads: boolean; vault: boolean; tabs: boolean }) => {
      if (opts.history) setHistory([]);
      if (opts.sites) setSites({});
      if (opts.downloads) setDownloads([]);
      if (opts.vault) setVaultEntries([]);
      if (opts.tabs) {
        const fresh = makeHomeTab(false);
        setTabs([fresh]);
        setGroups([]);
        setTrash([]);
        setActiveTabId(fresh.id);
      }
      showToast('Data cleared');
    },
    [showToast]
  );

  const exportBackup = useCallback(
    (includeVault: boolean) => {
      const payload = {
        app: 'bolt-browser-web',
        version: BOLT_VERSION,
        exportedAt: Date.now(),
        prefs,
        sites,
        bookmarks,
        history,
        watchLater,
        groups,
        speedDial,
        speedDialFolders,
        workspaces,
        customEngines,
        userscripts,
        customLists,
        totpAccounts,
        sessions,
        profiles,
        ...(includeVault ? { vaultEntries } : {}),
      };
      return JSON.stringify(payload, null, 2);
    },
    [
      prefs, sites, bookmarks, history, watchLater, groups, speedDial,
      speedDialFolders, workspaces, customEngines, userscripts, customLists,
      totpAccounts, sessions, profiles, vaultEntries,
    ]
  );

  const importBackup = useCallback((json: string): { ok: boolean; message: string } => {
    try {
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object') return { ok: false, message: 'Invalid backup JSON' };
      if (data.prefs) setPrefs((prev) => ({ ...prev, ...data.prefs }));
      if (data.sites) setSites(data.sites);
      if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);
      if (Array.isArray(data.history)) setHistory(data.history);
      if (Array.isArray(data.watchLater)) setWatchLater(data.watchLater);
      if (Array.isArray(data.groups)) setGroups(data.groups);
      if (Array.isArray(data.speedDial)) setSpeedDial(data.speedDial);
      if (Array.isArray(data.speedDialFolders)) setSpeedDialFolders(data.speedDialFolders);
      if (Array.isArray(data.workspaces)) setWorkspaces(data.workspaces);
      if (Array.isArray(data.customEngines)) setCustomEngines(data.customEngines);
      if (Array.isArray(data.userscripts)) setUserscripts(data.userscripts);
      if (Array.isArray(data.customLists)) setCustomLists(data.customLists);
      if (Array.isArray(data.totpAccounts)) setTotpAccounts(data.totpAccounts);
      if (Array.isArray(data.sessions)) setSessions(data.sessions);
      if (Array.isArray(data.profiles)) setProfiles(data.profiles);
      if (Array.isArray(data.vaultEntries)) setVaultEntries(data.vaultEntries);
      return { ok: true, message: 'Backup restored successfully' };
    } catch {
      return { ok: false, message: 'Could not parse backup JSON' };
    }
  }, []);

  const openOmnibox = useCallback((seed = '') => {
    setOmniboxSeed(seed);
    setOmniboxOpen(true);
  }, []);

  const closeOmnibox = useCallback(() => setOmniboxOpen(false), []);

  const value: BoltContextValue = {
    prefs,
    isDark,
    updatePrefs,
    screen,
    setScreen,
    goBackScreen,
    omniboxOpen,
    omniboxSeed,
    openOmnibox,
    closeOmnibox,
    siteSheetOpen,
    setSiteSheetOpen,
    quickSheetOpen,
    setQuickSheetOpen,
    dashOpen,
    setDashOpen,
    devConsole,
    devNetwork,
    logDevConsole,
    logDevNetwork,
    clearDevLogs,
    toast,
    showToast,
    dismissToast,
    tabs,
    activeTab,
    incognitoMode,
    setIncognitoMode,
    groups,
    trash,
    createTab,
    selectTab,
    closeTab,
    closeAllTabs,
    sleepOtherTabs,
    navigateTab,
    goBack,
    goForward,
    reloadTab,
    stopTab,
    toggleReaderMode,
    setTabLoading,
    setTabTitle,
    addGroup,
    renameGroup,
    setGroupColor,
    toggleGroupCollapsed,
    deleteGroup,
    moveTabToGroup,
    moveTabOrder,
    restoreTrashedTab,
    restoreAllTrash,
    clearTrash,
    sites,
    getSiteOverride,
    setSiteOverride,
    addSiteFilter,
    addSiteZap,
    resetSite,
    resetAllSiteKey,
    speedDial,
    speedDialFolders,
    addSpeedDial,
    renameSpeedDial,
    removeSpeedDial,
    moveSpeedDialToFolder,
    addSpeedDialFolder,
    renameSpeedDialFolder,
    deleteSpeedDialFolder,
    bookmarks,
    isBookmarked,
    addBookmark,
    removeBookmark,
    updateBookmark,
    renameBookmarkFolder,
    deleteBookmarkFolder,
    history,
    addHistory,
    removeHistoryItem,
    clearHistory,
    watchLater,
    addWatchLater,
    toggleWatchLaterRead,
    removeWatchLater,
    clearReadWatchLater,
    workspaces,
    switchWorkspace,
    createWorkspace,
    renameWorkspace,
    updateWorkspaceProfile,
    deleteWorkspace,
    customEngines,
    addCustomEngine,
    removeCustomEngine,
    downloads,
    queueDownload,
    toggleDownloadPause,
    retryDownload,
    removeDownload,
    clearFinishedDownloads,
    offlinePages,
    saveOfflinePage,
    removeOfflinePage,
    totpAccounts,
    addTotpAccount,
    removeTotpAccount,
    vaultEntries,
    vaultUnlocked: vaultPassphrase !== null,
    vaultPassphrase,
    unlockVault,
    lockVault,
    addVaultEntry,
    updateVaultEntry,
    removeVaultEntry,
    userscripts,
    addUserscript,
    updateUserscript,
    removeUserscript,
    customLists,
    addCustomList,
    toggleCustomList,
    removeCustomList,
    sessions,
    saveCurrentSession,
    restoreSession,
    deleteSession,
    profiles,
    addProfile,
    removeProfile,
    clearBrowsingData,
    exportBackup,
    importBackup,
  };

  return <BoltContext.Provider value={value}>{children}</BoltContext.Provider>;
}

export function useBolt(): BoltContextValue {
  const ctx = useContext(BoltContext);
  if (!ctx) throw new Error('useBolt must be used within BoltProvider');
  return ctx;
}
