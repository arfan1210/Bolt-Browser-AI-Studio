import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Folder,
  FolderPlus,
  Globe,
  Home,
  Loader2,
  Lock,
  Menu,
  MoreVertical,
  Pause,
  Play,
  Plus,
  RotateCw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  VenetianMask,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BUILTIN_ENGINES } from '../lib/engines';
import { cleanUrl } from '../lib/urlClean';
import { formatBytes, hostOf } from '../lib/themes';
import { BUILTIN_WALLPAPERS, wallpaperDataCss } from '../lib/wallpapers';
import { getIconThemeMeta } from '../lib/iconTheme';
import { ModalSheet } from './BoltUI';
import { BoltAppIcon } from './BoltAppIcon';
import { ThemedProgressBar } from './ThemedProgressBar';
import { SearchResultsView } from './SearchResultsView';
import { scriptMatchesUrl } from '../lib/userscripts';
import {
  collectActiveRulesText,
  parseFilterLines,
  testUrlAgainstRules,
} from '../lib/filterEngine';

interface ReaderBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'li';
  text: string;
}

interface ReaderPayload {
  title: string;
  byline?: string;
  host: string;
  blocks: ReaderBlock[];
  error?: string;
}

export function BrowserView() {
  const {
    prefs,
    isDark,
    activeTab,
    tabs,
    openOmnibox,
    setScreen,
    setSiteSheetOpen,
    setQuickSheetOpen,
    updatePrefs,
    goBack,
    goForward,
    reloadTab,
    stopTab,
    navigateTab,
    createTab,
    closeTab,
    toggleReaderMode,
    setTabLoading,
    sleepOtherTabs,
    speedDial,
    speedDialFolders,
    addSpeedDial,
    removeSpeedDial,
    addSpeedDialFolder,
    deleteSpeedDialFolder,
    isBookmarked,
    addBookmark,
    removeBookmark,
    addWatchLater,
    saveOfflinePage,
    queueDownload,
    downloads,
    getSiteOverride,
    userscripts,
    customLists,
    logDevConsole,
    showToast,
  } = useBolt();

  const [menuOpen, setMenuOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [ttsActive, setTtsActive] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [addShortcutOpen, setAddShortcutOpen] = useState(false);
  const [newScTitle, setNewScTitle] = useState('');
  const [newScUrl, setNewScUrl] = useState('');
  const [dlAskOpen, setDlAskOpen] = useState(false);
  const [dlName, setDlName] = useState('');
  const [dlUrl, setDlUrl] = useState('');
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerData, setReaderData] = useState<ReaderPayload | null>(null);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [barsHiddenByScroll, setBarsHiddenByScroll] = useState(false);
  const lastScrollYRef = useRef(0);
  const lpTimerRef = useRef<number | null>(null);
  const lpFiredRef = useRef(false);

  const isHome = activeTab.url === 'bolt:home';
  const isSearch = activeTab.url.startsWith('bolt:search?q=');
  const searchQuery = useMemo(() => {
    if (!isSearch) return '';
    try {
      return decodeURIComponent(activeTab.url.slice('bolt:search?q='.length));
    } catch {
      return activeTab.url.slice('bolt:search?q='.length);
    }
  }, [isSearch, activeTab.url]);

  const isWebPage = !isHome && !isSearch && /^https?:\/\//i.test(activeTab.url);
  const host = isWebPage ? hostOf(activeTab.url) : '';
  const activeEngine = BUILTIN_ENGINES[prefs.searchEngine] ?? BUILTIN_ENGINES[0];
  const bookmarked = isWebPage && isBookmarked(activeTab.url);

  const visibleTabsCount = tabs.filter((t) => t.incognito === activeTab.incognito).length;
  const activeDownloads = downloads.filter((d) => d.status === 'downloading' || d.status === 'paused');

  const darkSite = isWebPage && (getSiteOverride(host, 'dark', prefs.webDark) ?? prefs.webDark);
  const desktopSite = isWebPage && (getSiteOverride(host, 'desktop', false) ?? false);
  const blockJsOnSite = isWebPage && (getSiteOverride(host, 'blockJs', false) ?? false);
  const zoom = isHome ? 100 : getSiteOverride(host, 'zoom', prefs.fontSize) ?? prefs.fontSize;
  const adblockOn = isWebPage && (getSiteOverride(host, 'adblock', prefs.adblock) ?? prefs.adblock);

  const homeWallpaperCss = wallpaperDataCss(prefs.wallpaperId, isDark, prefs.wallpaperCustomUrl);
  const useLightHomeText = Boolean(
    homeWallpaperCss &&
      !activeTab.incognito &&
      (isDark || BUILTIN_WALLPAPERS.find((w) => w.id === prefs.wallpaperId)?.alwaysLightLabel)
  );
  const iconTheme = getIconThemeMeta(prefs.appIcon);

  const matchingScripts = useMemo(() => {
    if (isHome || !prefs.scriptsEnabled) return [];
    const disabledOnSite = getSiteOverride(host, 'disableUserscripts', false);
    if (disabledOnSite) return [];
    return userscripts.filter((s) => scriptMatchesUrl(s, activeTab.url));
  }, [isHome, prefs.scriptsEnabled, host, getSiteOverride, userscripts, activeTab.url]);

  const filterResult = useMemo(() => {
    if (isHome || !adblockOn) return { blocked: false, matchedRule: null as string | null };
    const lines = collectActiveRulesText({
      customRules: prefs.customRules,
      listPeterlowe: prefs.listPeterlowe,
      listEasylist: prefs.listEasylist,
      listEasyprivacy: prefs.listEasyprivacy,
      filterTiers: prefs.filterTiers,
      customListRules: customLists.filter((l) => l.enabled).map((l) => l.rules),
    });
    return testUrlAgainstRules(activeTab.url, parseFilterLines(lines));
  }, [
    isHome,
    adblockOn,
    prefs.customRules,
    prefs.listPeterlowe,
    prefs.listEasylist,
    prefs.listEasyprivacy,
    prefs.filterTiers,
    customLists,
    activeTab.url,
  ]);

  // Listen for navigation requests posted by proxied pages
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || typeof data !== 'object' || data.type !== 'bolt-navigate') return;
      const target = typeof data.url === 'string' ? data.url.trim() : '';
      if (!/^https?:\/\//i.test(target)) return;
      navigateTab(target);
      logDevConsole('log', `navigate → ${target}`, 'proxy');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [navigateTab, logDevConsole]);

  // Fetch real extracted article content when Reader Mode is active
  useEffect(() => {
    if (!activeTab.readerMode || !isWebPage) {
      setReaderData(null);
      setReaderError(null);
      setReaderLoading(false);
      return;
    }
    let active = true;
    setReaderLoading(true);
    setReaderError(null);
    fetch(`/api/reader?url=${encodeURIComponent(activeTab.url)}`)
      .then(async (r) => {
        const json = (await r.json()) as ReaderPayload;
        if (!active) return;
        if (!r.ok || json.error) throw new Error(json.error || 'Could not extract article');
        setReaderData(json);
      })
      .catch((err) => {
        if (!active) return;
        setReaderError(err instanceof Error ? err.message : 'Reader extraction failed');
      })
      .finally(() => {
        if (active) setReaderLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab.readerMode, activeTab.url, isWebPage]);

  // Reset scroll-hidden bars when changing tab/page or toggling preference
  useEffect(() => {
    if (!prefs.hideBarsOnScroll || isHome) {
      setBarsHiddenByScroll(false);
    }
  }, [prefs.hideBarsOnScroll, isHome, activeTab.id, activeTab.url]);

  const runQuickAction = (actionId: string) => {
    switch (actionId) {
      case 'history':
        setScreen('history');
        break;
      case 'new_tab':
        createTab('bolt:home', { incognito: activeTab.incognito });
        break;
      case 'close_tab':
        closeTab(activeTab.id);
        break;
      case 'bookmarks':
        setScreen('bookmarks');
        break;
      case 'tabs':
        setScreen('tabs');
        break;
      case 'find':
        setFindOpen(true);
        break;
      case 'reader':
        if (isWebPage) toggleReaderMode();
        break;
      case 'night':
        updatePrefs({ nightScreen: !prefs.nightScreen });
        break;
      case 'fullscreen':
        updatePrefs({ fullscreen: !prefs.fullscreen });
        break;
      case 'appearance':
        setScreen('appearance');
        break;
      case 'devtools':
        setScreen('devtools');
        break;
      default:
        break;
    }
  };

  const makeLongPressHandlers = (buttonKey: string, onTap: () => void) => {
    const mapped = prefs.longPress?.[buttonKey] || 'none';
    return {
      onPointerDown: () => {
        lpFiredRef.current = false;
        if (mapped === 'none') return;
        lpTimerRef.current = window.setTimeout(() => {
          lpFiredRef.current = true;
          if (prefs.haptics && navigator.vibrate) {
            try { navigator.vibrate(14); } catch {}
          }
          runQuickAction(mapped);
        }, 460);
      },
      onPointerUp: () => {
        if (lpTimerRef.current) {
          window.clearTimeout(lpTimerRef.current);
          lpTimerRef.current = null;
        }
      },
      onPointerLeave: () => {
        if (lpTimerRef.current) {
          window.clearTimeout(lpTimerRef.current);
          lpTimerRef.current = null;
        }
      },
      onClick: () => {
        if (lpFiredRef.current) {
          lpFiredRef.current = false;
          return;
        }
        onTap();
      },
    };
  };

  // Fallback load progress completion safety net
  useEffect(() => {
    if (!activeTab.loading) return;
    const t1 = window.setTimeout(() => setTabLoading(activeTab.id, true, 72), 300);
    const t2 = window.setTimeout(() => setTabLoading(activeTab.id, false, 100), 6500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [activeTab.id, activeTab.loading, activeTab.url, setTabLoading]);

  const startTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Read aloud unavailable in this browser');
      return;
    }
    window.speechSynthesis.cancel();
    const readerBody =
      activeTab.readerMode && readerData?.blocks?.length
        ? readerData.blocks.slice(0, 12).map((b) => b.text).join('. ')
        : '';
    const text = isHome
      ? `Bolt Browser home. Workspace ${prefs.activeWorkspace}. ${speedDial.length} shortcuts available.`
      : isSearch
        ? `Search results for ${searchQuery}.`
        : readerBody
          ? `${readerData?.title || activeTab.title}. ${readerBody}`
          : `Viewing ${activeTab.title} at ${host || activeTab.url}.`;
    const utt = new SpeechSynthesisUtterance(text);
    utt.onend = () => {
      setTtsActive(false);
      setTtsPaused(false);
    };
    window.speechSynthesis.speak(utt);
    setTtsActive(true);
    setTtsPaused(false);
  };

  const stopTts = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setTtsActive(false);
    setTtsPaused(false);
  };

  const togglePauseTts = () => {
    if (!('speechSynthesis' in window)) return;
    if (ttsPaused) {
      window.speechSynthesis.resume();
      setTtsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setTtsPaused(true);
    }
  };

  const handleSaveOffline = () => {
    if (isHome) return;
    saveOfflinePage(
      activeTab.title,
      activeTab.url,
      `Saved snapshot of ${activeTab.title}\nURL: ${activeTab.url}\nSaved: ${new Date().toLocaleString()}`
    );
  };

  const handleCopyShare = async () => {
    if (isHome) return;
    const url = prefs.cleanTrackers ? cleanUrl(activeTab.url) : activeTab.url;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Clean link copied');
    } catch {
      showToast('Copy unavailable');
    }
  };

  const openDownloadDoor = (filename: string, url: string) => {
    if (prefs.downloadAsk) {
      setDlName(filename);
      setDlUrl(url);
      setDlAskOpen(true);
    } else {
      queueDownload(filename, url);
    }
  };

  // Exact wip/v1437 activity_browser.xml top bar:
  // Single 50px URL capsule [lock/shield | centered domain pill | 3-dot inside]
  // + 40px dual-state Reload/X Stop button outside right (hidden on home)
  const TopBar = (
    <div className="bolt-bar relative z-20 flex flex-col">
      <div className="flex h-[58px] items-center gap-1 px-2">
        <div
          className="relative flex h-[50px] min-w-0 flex-1 items-center overflow-hidden rounded-full border"
          style={{
            backgroundColor: 'var(--bolt-surface2)',
            borderColor: 'var(--bolt-outline)',
          }}
        >
          {/* Element 1 — lock / shield (site settings) */}
          <button
            type="button"
            onClick={() => setSiteSheetOpen(true)}
            title="Site settings"
            aria-label="Site settings"
            className="bolt-btn-ghost flex h-10 w-10 shrink-0 items-center justify-center rounded-full ml-1"
          >
            {activeTab.incognito ? (
              <VenetianMask className="h-4.5 w-4.5" style={{ color: 'var(--bolt-incognito-accent)' }} />
            ) : isWebPage ? (
              <Lock
                className="h-4 w-4"
                style={{ color: activeTab.url.startsWith('https') ? '#10B981' : '#F59E0B' }}
              />
            ) : (
              <ShieldCheck className="h-4.5 w-4.5" style={{ color: 'var(--bolt-accent)' }} />
            )}
          </button>

          {/* Element 2 — compact centered domain pill */}
          <button
            type="button"
            onClick={() => openOmnibox()}
            className="flex h-full min-w-0 flex-1 items-center justify-center px-1.5 text-center"
          >
            <span
              className="truncate text-[14px] font-medium"
              style={{ color: isHome ? 'var(--bolt-text-dim)' : 'var(--bolt-text)' }}
            >
              {isHome ? 'Search or enter address' : isSearch ? searchQuery : host || activeTab.url}
            </span>
          </button>

          {/* Element 3 — single 3-dot overflow trigger inside capsule */}
          <button
            type="button"
            {...makeLongPressHandlers('overflow', () => setMenuOpen(true))}
            title="More options"
            aria-label="More options"
            className="bolt-btn-ghost flex h-10 w-10 shrink-0 items-center justify-center rounded-full mr-1"
          >
            <MoreVertical className="h-5 w-5" />
          </button>

          {/* Icon-themed capsule spark line */}
          {activeTab.loading && (
            <ThemedProgressBar iconId={prefs.appIcon} progress={activeTab.loadProgress} variant="capsule" />
          )}
        </div>

        {/* Outside-right Reload/X Stop (hidden on Home per activity_browser.xml) */}
        {!isHome && (
          <button
            type="button"
            onClick={() => {
              if (activeTab.loading) {
                stopTab();
              } else {
                reloadTab();
              }
            }}
            title={activeTab.loading ? 'Stop' : 'Reload'}
            aria-label={activeTab.loading ? 'Stop' : 'Reload'}
            className="bolt-btn-ghost group flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            {activeTab.loading ? (
              <X className="h-5 w-5" />
            ) : (
              <RotateCw className="h-4.5 w-4.5 transition-transform duration-300 group-hover:rotate-45" />
            )}
          </button>
        )}
      </div>

      {/* Icon-themed progress rail with miniature companion runner */}
      {activeTab.loading && (
        <div className="relative z-30 w-full px-1 py-0.5">
          <ThemedProgressBar iconId={prefs.appIcon} progress={activeTab.loadProgress} variant="rail" />
        </div>
      )}

      {/* Find-in-page bar */}
      {findOpen && (
        <div
          className="mx-2 mb-2 flex items-center gap-2 rounded-full border px-3 py-1.5"
          style={{ backgroundColor: 'var(--bolt-surface)', borderColor: 'var(--bolt-outline)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
          <input
            type="text"
            autoFocus
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find in page"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--bolt-text)' }}
          />
          {findQuery && (
            <span className="text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
              {isHome
                ? speedDial.filter((s) => s.title.toLowerCase().includes(findQuery.toLowerCase())).length
                : 0}{' '}
              match
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setFindOpen(false);
              setFindQuery('');
            }}
            aria-label="Close find"
            className="bolt-btn-ghost flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Read-aloud TTS bar */}
      {ttsActive && (
        <div
          className="mx-2 mb-2 flex items-center gap-3 rounded-full border px-3 py-2"
          style={{ backgroundColor: 'var(--bolt-surface)', borderColor: 'var(--bolt-outline)' }}
        >
          <button
            type="button"
            onClick={togglePauseTts}
            className="bolt-btn-ghost flex h-9 w-9 items-center justify-center rounded-full"
          >
            {ttsPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <Volume2 className="h-4 w-4" style={{ color: 'var(--bolt-accent)' }} />
          <span className="flex-1 text-sm" style={{ color: 'var(--bolt-text)' }}>
            {ttsPaused ? 'Paused' : 'Reading page…'}
          </span>
          <button
            type="button"
            onClick={stopTts}
            className="bolt-btn-ghost flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );

  // Download shelf
  const DownloadShelf = activeDownloads.length > 0 && (
    <div
      className="bolt-bar flex items-center gap-2 overflow-x-auto border-t px-3 py-2"
      style={{ borderColor: 'var(--bolt-outline)' }}
    >
      {activeDownloads.slice(0, 4).map((d) => {
        const pct = d.totalBytes > 0 ? Math.round((d.downloadedBytes / d.totalBytes) * 100) : 0;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => setScreen('downloads')}
            className="bolt-surface2 flex shrink-0 items-center gap-2.5 px-3 py-1.5 text-left"
          >
            <Download className="h-4 w-4" style={{ color: 'var(--bolt-accent)' }} />
            <div className="max-w-[140px]">
              <div className="truncate text-xs font-medium" style={{ color: 'var(--bolt-text)' }}>
                {d.filename}
              </div>
              <div className="text-[11px] tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                {d.status === 'paused' ? 'Paused' : `${pct}% · ${formatBytes(d.downloadedBytes)}`}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  // Exact wip/v1437 activity_browser.xml bottom bar (54dp):
  // BACK / FORWARD / HOME / TABS (26dp thick-bordered square matching Home weight) / 3-BARS
  const BottomBar = (
    <nav
      className={`bolt-bar z-20 grid h-[54px] shrink-0 grid-cols-5 items-center border-${prefs.urlBarBottom ? 'b' : 't'}`}
      style={{ borderColor: 'var(--bolt-outline)' }}
    >
      <button
        type="button"
        {...makeLongPressHandlers('back', goBack)}
        disabled={activeTab.historyIndex <= 0}
        aria-label="Back"
        className="bolt-btn-ghost flex h-full items-center justify-center disabled:opacity-35"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        {...makeLongPressHandlers('forward', goForward)}
        disabled={activeTab.historyIndex >= activeTab.history.length - 1}
        aria-label="Forward"
        className="bolt-btn-ghost flex h-full items-center justify-center disabled:opacity-35"
      >
        <ArrowRight className="h-5 w-5" />
      </button>
      <button
        type="button"
        {...makeLongPressHandlers('home', () => navigateTab('bolt:home'))}
        aria-label="Home"
        className="bolt-btn-ghost flex h-full items-center justify-center"
      >
        <Home className="h-5 w-5" />
      </button>
      <button
        type="button"
        {...makeLongPressHandlers('tabs', () => setScreen('tabs'))}
        aria-label="Tabs"
        className="bolt-btn-ghost flex h-full items-center justify-center"
      >
        <span
          key={visibleTabsCount}
          className="bolt-badge-pop inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-[7px] border-[2px] px-1 text-[12px] font-semibold leading-none tabular-nums"
          style={{ borderColor: 'var(--bolt-text)', color: 'var(--bolt-text)' }}
        >
          {visibleTabsCount > 99 ? '99+' : visibleTabsCount}
        </span>
      </button>
      <button
        type="button"
        {...makeLongPressHandlers('bars', () => setQuickSheetOpen(true))}
        aria-label="Quick settings"
        title="Quick settings"
        className="bolt-btn-ghost flex h-full items-center justify-center"
      >
        <Menu className="h-5 w-5" />
      </button>
    </nav>
  );

  // Home speed-dial content
  const rootShortcuts = speedDial.filter((s) => !s.folderId);
  const currentFolder = speedDialFolders.find((f) => f.id === openFolderId) || null;
  const folderItems = openFolderId ? speedDial.filter((s) => s.folderId === openFolderId) : [];

  const showBars = !prefs.fullscreen && !barsHiddenByScroll;

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    if (!prefs.hideBarsOnScroll || isHome) return;
    const y = e.currentTarget.scrollTop;
    const dy = y - lastScrollYRef.current;
    if (y > 60 && dy > 10) setBarsHiddenByScroll(true);
    else if (dy < -10 || y <= 16) setBarsHiddenByScroll(false);
    lastScrollYRef.current = y;
  };

  const proxyUrl = isWebPage
    ? `/api/proxy?url=${encodeURIComponent(activeTab.url)}&ua=${desktopSite ? 'desktop' : 'mobile'}&blockJs=${blockJsOnSite ? '1' : '0'}&dark=${darkSite ? '1' : '0'}`
    : '';

  return (
    <div className="relative flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      {showBars && !prefs.urlBarBottom && TopBar}

      <main className="relative flex-1 overflow-y-auto" onScroll={handleMainScroll}>
        {isHome ? (
          <div
            className="relative min-h-full w-full overflow-hidden"
            onContextMenu={(e) => {
              if (!activeTab.incognito) {
                e.preventDefault();
                setScreen('wallpaper');
              }
            }}
          >
            {/* Full-bleed home wallpaper layer */}
            {homeWallpaperCss && !activeTab.incognito && (
              <>
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage: homeWallpaperCss,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    transform: `scale(${(prefs.wallpaperZoom || 100) / 100})`,
                    filter: prefs.wallpaperBlur > 0 ? `blur(${(prefs.wallpaperBlur / 100) * 16}px)` : undefined,
                  }}
                />
                {prefs.wallpaperDim > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: `rgba(0,0,0,${(prefs.wallpaperDim / 100).toFixed(2)})` }}
                  />
                )}
              </>
            )}

            {/* Subtle icon-themed top ambient glow when no wallpaper is active */}
            {!homeWallpaperCss && !activeTab.incognito && (
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-56 transition-all duration-500"
                style={{
                  background: iconTheme.homeAura,
                }}
              />
            )}

            <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[540px] flex-col items-center justify-start px-4 pt-12 pb-16 sm:pt-16">
              {/* Incognito banner card (exact buildHomeView) */}
              {activeTab.incognito && (
                <div
                  className="mb-6 flex w-full flex-col items-center rounded-2xl border p-4.5 text-center"
                  style={{
                    backgroundColor: 'var(--bolt-surface)',
                    borderColor: 'var(--bolt-outline)',
                  }}
                >
                  <VenetianMask className="h-8 w-8" style={{ color: 'var(--bolt-incognito-accent)' }} />
                  <h1 className="mt-2 text-[17px] font-semibold" style={{ color: 'var(--bolt-incognito-accent)' }}>
                    Incognito
                  </h1>
                  <p className="mt-1.5 text-[13px]" style={{ color: 'var(--bolt-text-dim)' }}>
                    History, cookies, and site data stay in memory only and vanish when you close incognito tabs.
                  </p>
                </div>
              )}

              {/* Brand mark (3-state: 0 Icon+Wordmark, 1 Wordmark only, 2 Hidden) */}
              {(activeTab.incognito || prefs.homeLogo !== 2) && (
                <div className="bolt-brand-enter mb-1 flex flex-col items-center text-center">
                  {(activeTab.incognito || prefs.homeLogo === 0) && (
                    <BoltAppIcon
                      iconId={prefs.appIcon}
                      className="mb-1.5 h-[56px] w-[56px] shadow-sm"
                    />
                  )}
                  <h1
                    className={
                      prefs.skin === 5
                        ? 'text-[26px] font-bold tracking-[0.18em]'
                        : 'text-[24px] font-bold tracking-tight'
                    }
                    style={{
                      color:
                        useLightHomeText
                          ? '#F5F5F7'
                          : prefs.skin === 5
                            ? 'var(--bolt-text)'
                            : 'var(--bolt-accent)',
                    }}
                  >
                    {prefs.skin === 5 ? 'BOLT' : 'Bolt'}
                  </h1>
                </div>
              )}

              {/* Search pill (exact 46px capsule) */}
              <button
                type="button"
                onClick={() => openOmnibox('')}
                className="bolt-bar bolt-tile-enter mt-4 mb-[22px] flex h-[46px] w-full items-center gap-2.5 rounded-full border px-4 text-left transition-transform hover:scale-[1.01] active:scale-[0.985]"
                style={{ borderColor: 'var(--bolt-outline)', animationDelay: '45ms' }}
              >
                <img src={activeEngine.icon} alt={activeEngine.name} className="h-5 w-5 shrink-0 object-contain" />
                <span className="flex-1 truncate text-[16px]" style={{ color: 'var(--bolt-text-dim)' }}>
                  Search or enter address
                </span>
                <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
              </button>

              {/* Exact 6-column launcher speed-dial matrix (no clutter header) */}
              {!activeTab.incognito && (
                <div className="grid w-full grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-6">
                  {speedDialFolders.map((folder, idx) => {
                    const count = speedDial.filter((s) => s.folderId === folder.id).length;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setOpenFolderId(folder.id)}
                        className="bolt-shortcut-tile bolt-tile-enter flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1.5 hover:bg-[var(--bolt-surface2)]"
                        style={{ animationDelay: `${80 + Math.min(idx, 12) * 24}ms` }}
                      >
                        <div
                          className="bolt-bar flex h-12 w-12 items-center justify-center rounded-[14px] border"
                          style={{
                            borderColor: 'var(--bolt-outline)',
                            color: 'var(--bolt-accent)',
                          }}
                        >
                          <Folder className="h-5 w-5" />
                        </div>
                        <span
                          className="w-full truncate text-center text-[11.5px] font-medium"
                          style={{ color: useLightHomeText ? '#F5F5F7' : 'var(--bolt-text)' }}
                        >
                          {folder.name} ({count})
                        </span>
                      </button>
                    );
                  })}

                  {rootShortcuts.map((s, idx) => {
                    const letter = (s.title || hostOf(s.url) || '?')[0].toUpperCase();
                    return (
                      <div
                        key={s.id}
                        className="bolt-tile-enter group relative flex flex-col items-center"
                        style={{ animationDelay: `${80 + Math.min(speedDialFolders.length + idx, 14) * 24}ms` }}
                      >
                        <button
                          type="button"
                          onClick={() => navigateTab(s.url)}
                          className="bolt-shortcut-tile flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-1.5 hover:bg-[var(--bolt-surface2)]"
                        >
                          <div
                            className="bolt-bar flex h-12 w-12 items-center justify-center rounded-[14px] border text-[17px] font-bold"
                            style={{
                              borderColor: 'var(--bolt-outline)',
                              color: s.color || 'var(--bolt-accent)',
                            }}
                          >
                            {letter}
                          </div>
                          <span
                            className="w-full truncate text-center text-[11.5px] font-medium"
                            style={{ color: useLightHomeText ? '#F5F5F7' : 'var(--bolt-text)' }}
                          >
                            {s.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSpeedDial(s.id)}
                          aria-label={`Remove ${s.title}`}
                          className="absolute top-0.5 right-0.5 hidden h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white transition-transform hover:scale-110 active:scale-90 group-hover:flex"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}

                  {/* Trailing + tile */}
                  <button
                    type="button"
                    onClick={() => setAddShortcutOpen(true)}
                    className="bolt-shortcut-tile bolt-tile-enter flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1.5 hover:bg-[var(--bolt-surface2)]"
                    style={{ animationDelay: `${80 + Math.min(speedDialFolders.length + rootShortcuts.length, 16) * 24}ms` }}
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-dashed"
                      style={{
                        borderColor: useLightHomeText ? 'rgba(255,255,255,0.28)' : 'var(--bolt-outline)',
                        color: useLightHomeText ? 'rgba(255,255,255,0.72)' : 'var(--bolt-text-dim)',
                      }}
                    >
                      <Plus className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[11.5px] font-medium"
                      style={{ color: useLightHomeText ? 'rgba(255,255,255,0.72)' : 'var(--bolt-text-dim)' }}
                    >
                      Add
                    </span>
                  </button>
                </div>
              )}

              {/* Optional suggested sites row (off/toggleable in Appearance → Start page) */}
              {!activeTab.incognito && prefs.showSuggestedSites && speedDial.length < 6 && (
                <div className="mt-8 flex w-full flex-wrap justify-center gap-2">
                  {[
                    { label: 'Wikipedia', url: 'https://en.wikipedia.org' },
                    { label: 'GitHub', url: 'https://github.com' },
                    { label: 'MDN', url: 'https://developer.mozilla.org' },
                  ].map((sg) => (
                    <button
                      key={sg.label}
                      type="button"
                      onClick={() => navigateTab(sg.url)}
                      className="bolt-bar rounded-full border px-3.5 py-1.5 text-xs font-medium"
                      style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
                    >
                      {sg.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : isSearch ? (
          <SearchResultsView query={searchQuery} />
        ) : (
          /* Web Viewport */
          <div className="flex h-full flex-col" style={{ fontSize: `${zoom}%` }}>
            {filterResult.blocked ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div
                  className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: 'var(--bolt-danger)' }}
                >
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-semibold" style={{ color: 'var(--bolt-text)' }}>
                  Blocked by filter rule
                </h2>
                <p className="mt-1 font-mono text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  {filterResult.matchedRule}
                </p>
                <button
                  type="button"
                  onClick={() => setSiteSheetOpen(true)}
                  className="bolt-btn-accent mt-5 rounded-xl px-4 py-2 text-sm font-medium"
                >
                  Manage site blocking
                </button>
              </div>
            ) : activeTab.readerMode ? (
              <article className="mx-auto w-full max-w-2xl px-6 py-10">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--bolt-accent)' }}>
                    Reader mode · {readerData?.host || host}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={startTts}
                      className="bolt-zen-tile flex h-8 items-center gap-1.5 px-3 text-xs font-medium"
                      style={{ color: 'var(--bolt-text)' }}
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Read aloud
                    </button>
                    <button
                      type="button"
                      onClick={toggleReaderMode}
                      className="bolt-btn-accent rounded-xl px-3 py-1.5 text-xs font-medium"
                    >
                      Exit
                    </button>
                  </div>
                </div>

                {readerLoading ? (
                  <div className="flex items-center gap-3 py-16 text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
                    <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--bolt-accent)' }} />
                    Extracting article content…
                  </div>
                ) : readerError ? (
                  <div className="bolt-surface p-5 space-y-3">
                    <p className="text-sm font-medium" style={{ color: 'var(--bolt-danger)' }}>
                      {readerError}
                    </p>
                    <a
                      href={activeTab.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bolt-btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
                    >
                      Open original page <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <>
                    <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
                      {readerData?.title || activeTab.title}
                    </h1>
                    {readerData?.byline && (
                      <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
                        {readerData.byline}
                      </p>
                    )}
                    <p className="mt-1.5 font-mono text-xs break-all" style={{ color: 'var(--bolt-text-dim)' }}>
                      {activeTab.url}
                    </p>
                    <hr className="my-6" style={{ borderColor: 'var(--bolt-outline)' }} />
                    <div className="space-y-4 leading-relaxed" style={{ color: 'var(--bolt-text)' }}>
                      {readerData?.blocks && readerData.blocks.length > 0 ? (
                        readerData.blocks.map((block, i) => {
                          if (block.type === 'h1' || block.type === 'h2') {
                            return (
                              <h2 key={i} className="pt-2 text-lg font-semibold tracking-tight">
                                {block.text}
                              </h2>
                            );
                          }
                          if (block.type === 'h3') {
                            return (
                              <h3 key={i} className="pt-1 text-base font-semibold">
                                {block.text}
                              </h3>
                            );
                          }
                          if (block.type === 'li') {
                            return (
                              <p key={i} className="pl-4 text-[15px]">
                                • {block.text}
                              </p>
                            );
                          }
                          return (
                            <p key={i} className="text-[15px]">
                              {block.text}
                            </p>
                          );
                        })
                      ) : (
                        <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
                          No readable article body was detected on this page.
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div className="mt-8 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={toggleReaderMode}
                    className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium"
                  >
                    Exit reader mode
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveOffline}
                    className="bolt-btn-ghost border px-4 py-2 text-sm font-medium"
                    style={{ borderColor: 'var(--bolt-outline)' }}
                  >
                    Save offline
                  </button>
                </div>
              </article>
            ) : (
              <div className="relative flex flex-1 flex-col overflow-hidden">
                {/* Active page status strip */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bolt-surface)', borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text-dim)' }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
                    <span className="truncate font-mono">{host || activeTab.url}</span>
                    {desktopSite && <span>· Desktop</span>}
                    {darkSite && <span>· Dark</span>}
                    {blockJsOnSite && <span>· JS off</span>}
                    {matchingScripts.length > 0 && <span>· {matchingScripts.length} script(s)</span>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleReaderMode}
                      className="bolt-btn-ghost flex items-center gap-1 px-2 py-1 text-xs font-medium"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Reader
                    </button>
                    <button
                      type="button"
                      onClick={() => (bookmarked ? removeBookmark(activeTab.url) : addBookmark(activeTab.title, activeTab.url))}
                      className="bolt-btn-ghost flex items-center gap-1 px-2 py-1 text-xs font-medium"
                    >
                      {bookmarked ? <BookmarkCheck className="h-3.5 w-3.5" style={{ color: 'var(--bolt-accent)' }} /> : <Bookmark className="h-3.5 w-3.5" />}
                      {bookmarked ? 'Saved' : 'Save'}
                    </button>
                    <a
                      href={activeTab.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bolt-btn-ghost flex items-center gap-1 px-2 py-1 text-xs font-medium"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open
                    </a>
                  </div>
                </div>

                {/* Live sandboxed proxied viewport (no allow-same-origin to isolate third-party scripts) */}
                <div className="relative flex-1 overflow-auto bg-white">
                  <iframe
                    key={`${activeTab.id}-${activeTab.url}-${desktopSite ? 'd' : 'm'}-${blockJsOnSite ? 'njs' : 'js'}-${darkSite ? 'dk' : 'lt'}`}
                    src={proxyUrl}
                    title={activeTab.title}
                    sandbox="allow-scripts allow-forms"
                    referrerPolicy="no-referrer"
                    onLoad={() => setTabLoading(activeTab.id, false, 100)}
                    className="h-full w-full border-0"
                    style={{
                      minWidth: desktopSite ? '1280px' : '100%',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {DownloadShelf}
      {showBars && prefs.urlBarBottom && TopBar}
      {showBars && BottomBar}

      {prefs.fullscreen && (
        <button
          type="button"
          onClick={() => updatePrefs({ fullscreen: false })}
          aria-label="Exit fullscreen"
          title="Show toolbars"
          className="bolt-surface fixed right-4 bottom-4 z-40 flex h-11 w-11 items-center justify-center rounded-full"
          style={{ color: 'var(--bolt-accent)' }}
        >
          <ChevronUp className="h-5 w-5" />
        </button>
      )}

      {/* Exact wip/v1437 3-dot Overflow Sheet (showMainMenu):
          5-action strip + 4x2 Quick actions grid + grouped long tail */}
      <ModalSheet open={menuOpen} title="Page actions" onClose={() => setMenuOpen(false)}>
        <div className="space-y-5">
          {/* Quick-action strip (the daily five) */}
          <div className="grid grid-cols-5 gap-1.5">
            {[
              {
                label: 'Share',
                icon: <Share2 className="h-4.5 w-4.5" />,
                disabled: !isWebPage,
                action: () => openDownloadDoor(`${host || 'page'}.html`, activeTab.url),
              },
              {
                label: 'Copy link',
                icon: <Copy className="h-4.5 w-4.5" />,
                disabled: !isWebPage,
                action: handleCopyShare,
              },
              {
                label: bookmarked ? 'Saved' : 'Bookmark',
                icon: bookmarked ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />,
                disabled: !isWebPage,
                active: bookmarked,
                action: () => (bookmarked ? removeBookmark(activeTab.url) : addBookmark(activeTab.title, activeTab.url)),
              },
              {
                label: 'Find',
                icon: <Search className="h-4.5 w-4.5" />,
                disabled: false,
                action: () => setFindOpen(true),
              },
              {
                label: 'Translate',
                icon: <Globe className="h-4.5 w-4.5" />,
                disabled: !isWebPage,
                action: () =>
                  navigateTab(`https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(activeTab.url)}`),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  setMenuOpen(false);
                  item.action();
                }}
                className={`bolt-zen-tile flex aspect-square flex-col items-center justify-center gap-1 p-1 text-center disabled:opacity-40 ${
                  item.active ? 'bolt-zen-tile-on' : ''
                }`}
                style={{ color: item.active ? 'var(--bolt-accent)' : 'var(--bolt-text)' }}
              >
                {item.icon}
                <span className="w-full truncate text-[10.5px] font-medium">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Quick actions 4x2 uniform square icon grid (exact pageTiles order) */}
          <div>
            <div className="mb-2.5 px-1 text-[11px] font-semibold tracking-wide" style={{ color: 'var(--bolt-accent)' }}>
              Quick actions
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                {
                  label: 'New tab',
                  icon: <Plus className="h-5 w-5" />,
                  disabled: false,
                  action: () => createTab('bolt:home', { incognito: false }),
                },
                {
                  label: 'Private',
                  icon: <VenetianMask className="h-5 w-5" />,
                  disabled: false,
                  action: () => createTab('bolt:home', { incognito: true }),
                },
                {
                  label: 'Watch later',
                  icon: <Clock className="h-5 w-5" />,
                  disabled: !isWebPage,
                  action: () => addWatchLater(activeTab.url, activeTab.title),
                },
                {
                  label: 'Reader',
                  icon: <BookOpen className="h-5 w-5" />,
                  disabled: !isWebPage,
                  action: toggleReaderMode,
                },
                {
                  label: 'Outline',
                  icon: <Terminal className="h-5 w-5" />,
                  disabled: false,
                  action: () => setScreen('devtools'),
                },
                {
                  label: 'Add to home',
                  icon: <Home className="h-5 w-5" />,
                  disabled: !isWebPage,
                  action: () => {
                    addSpeedDial(activeTab.title, activeTab.url, null);
                    showToast('Added shortcut to home');
                  },
                },
                {
                  label: 'Sleep tabs',
                  icon: <Pause className="h-5 w-5" />,
                  disabled: false,
                  action: () => {
                    const n = sleepOtherTabs();
                    showToast(n > 0 ? `Put ${n} tab${n === 1 ? '' : 's'} to sleep` : 'No background tabs');
                  },
                },
                {
                  label: 'Save offline',
                  icon: <Download className="h-5 w-5" />,
                  disabled: !isWebPage,
                  action: handleSaveOffline,
                },
              ].map((item, idx) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => {
                    setMenuOpen(false);
                    item.action();
                  }}
                  className="bolt-zen-tile bolt-tile-enter flex min-h-[72px] flex-col items-center justify-center gap-1.5 px-1 py-2 text-center disabled:opacity-40"
                  style={{ animationDelay: `${idx * 18}ms`, color: 'var(--bolt-text)' }}
                >
                  <span>{item.icon}</span>
                  <span className="w-full truncate text-[11px] font-medium">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Grouped long tail (matching showMainMenu sections) */}
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide" style={{ color: 'var(--bolt-accent)' }}>
                On this page
              </div>
              <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setScreen('devtools');
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-[var(--bolt-surface2)]"
                  style={{ color: 'var(--bolt-text)' }}
                >
                  <Terminal className="h-4 w-4" style={{ color: 'var(--bolt-tint)' }} />
                  DevTools
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    startTts();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-[var(--bolt-surface2)]"
                  style={{ color: 'var(--bolt-text)' }}
                >
                  <Volume2 className="h-4 w-4" style={{ color: 'var(--bolt-tint)' }} />
                  Read aloud
                </button>
              </div>
            </div>

            {!activeTab.incognito && (
              <div>
                <div className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide" style={{ color: 'var(--bolt-accent)' }}>
                  Privacy &amp; identity
                </div>
                <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setScreen('authenticator');
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-[var(--bolt-surface2)]"
                    style={{ color: 'var(--bolt-text)' }}
                  >
                    <ShieldCheck className="h-4 w-4" style={{ color: 'var(--bolt-tint)' }} />
                    Authenticator (2FA)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setScreen('vault');
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-[var(--bolt-surface2)]"
                    style={{ color: 'var(--bolt-text)' }}
                  >
                    <Lock className="h-4 w-4" style={{ color: 'var(--bolt-tint)' }} />
                    Password vault
                  </button>
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide" style={{ color: 'var(--bolt-accent)' }}>
                Scripts
              </div>
              <div className="bolt-surface overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setScreen('userscripts');
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-[var(--bolt-surface2)]"
                  style={{ color: 'var(--bolt-text)' }}
                >
                  <Zap className="h-4 w-4" style={{ color: 'var(--bolt-tint)' }} />
                  Manage userscripts
                </button>
              </div>
            </div>
          </div>
        </div>
      </ModalSheet>

      {/* Folder modal */}
      <ModalSheet
        open={Boolean(currentFolder)}
        title={currentFolder?.name || 'Folder'}
        onClose={() => setOpenFolderId(null)}
      >
        {currentFolder && (
          <div className="space-y-4">
            {folderItems.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
                Empty folder — add a shortcut below.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {folderItems.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setOpenFolderId(null);
                      navigateTab(s.url);
                    }}
                    className="bolt-surface2 flex flex-col items-center gap-2 p-3 text-xs font-medium"
                    style={{ color: 'var(--bolt-text)' }}
                  >
                    <Globe className="h-5 w-5" style={{ color: 'var(--bolt-accent)' }} />
                    <span className="w-full truncate text-center">{s.title}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAddShortcutOpen(true);
                }}
                className="bolt-btn-accent flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add shortcut
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSpeedDialFolder(currentFolder.id);
                  setOpenFolderId(null);
                }}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
                style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: 'var(--bolt-danger)' }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete folder
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Add shortcut modal */}
      <ModalSheet open={addShortcutOpen} title="Add shortcut" onClose={() => setAddShortcutOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newScUrl.trim()) return;
            addSpeedDial(newScTitle, newScUrl, openFolderId);
            setNewScTitle('');
            setNewScUrl('');
            setAddShortcutOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
              Name
            </label>
            <input
              type="text"
              value={newScTitle}
              onChange={(e) => setNewScTitle(e.target.value)}
              placeholder="e.g. Wikipedia"
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
              URL
            </label>
            <input
              type="text"
              required
              value={newScUrl}
              onChange={(e) => setNewScUrl(e.target.value)}
              placeholder="https://en.wikipedia.org"
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddShortcutOpen(false)}
              className="bolt-btn-ghost px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Add shortcut
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Download ask-every-time modal */}
      <ModalSheet open={dlAskOpen} title="Download file" onClose={() => setDlAskOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dlName.trim()) return;
            queueDownload(dlName.trim(), dlUrl);
            setDlAskOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
              File name
            </label>
            <input
              type="text"
              required
              value={dlName}
              onChange={(e) => setDlName(e.target.value)}
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          </div>
          <div className="truncate font-mono text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
            {dlUrl}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDlAskOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Download
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
