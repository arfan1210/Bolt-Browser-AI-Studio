import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  Code2,
  Copy,
  Download,
  Droplets,
  FileText,
  Gauge,
  Globe,
  History,
  Home,
  KeyRound,
  Layers,
  LayoutGrid,
  Maximize2,
  Monitor,
  Moon,
  PanelBottom,
  Pause,
  Plus,
  Power,
  QrCode,
  RotateCw,
  Search,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  SunMoon,
  Terminal,
  Trash2,
  VenetianMask,
  X,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { quickTileById } from '../lib/quickTiles';
import { MOTION_LABELS, hostOf } from '../lib/themes';
import { cleanUrl } from '../lib/urlClean';
import { MotionSpeed, ThemeMode } from '../types/bolt';

export function QuickTileIcon({ id, className = 'h-5 w-5' }: { id: string; className?: string }) {
  switch (id) {
    case 'theme': return <SunMoon className={className} />;
    case 'fullscreen': return <Maximize2 className={className} />;
    case 'glass': return <Droplets className={className} />;
    case 'anim': return <Sparkles className={className} />;
    case 'webdark': return <Moon className={className} />;
    case 'night': return <SunMoon className={className} />;
    case 'adshield': return <Shield className={className} />;
    case 'datasaver': return <Gauge className={className} />;
    case 'barpos': return <PanelBottom className={className} />;
    case 'desktop': return <Monitor className={className} />;
    case 'reader': return <BookOpen className={className} />;
    case 'translate': return <Globe className={className} />;
    case 'incognito': return <VenetianMask className={className} />;
    case 'qr': return <QrCode className={className} />;
    case 'duplicate': return <Copy className={className} />;
    case 'bookmarks': return <Bookmark className={className} />;
    case 'history': return <History className={className} />;
    case 'downloads': return <Download className={className} />;
    case 'saved': return <FileText className={className} />;
    case 'workspaces': return <Layers className={className} />;
    case 'recent': return <Trash2 className={className} />;
    case 'newtab': return <Plus className={className} />;
    case 'find': return <Search className={className} />;
    case 'share': return <Share2 className={className} />;
    case 'save': return <Bookmark className={className} />;
    case 'outline': return <Terminal className={className} />;
    case 'watch': return <Clock className={className} />;
    case 'home': return <Home className={className} />;
    case 'reload': return <RotateCw className={className} />;
    case 'sleep': return <Pause className={className} />;
    case 'tabs': return <LayoutGrid className={className} />;
    case 'vault': return <KeyRound className={className} />;
    case 'devtools': return <Terminal className={className} />;
    case 'scripts': return <Code2 className={className} />;
    case 'appearance': return <SlidersHorizontal className={className} />;
    case 'allsettings': return <Settings className={className} />;
    case 'poweroff': return <Power className={className} />;
    default: return <SlidersHorizontal className={className} />;
  }
}

export function QuickSettingsSheet() {
  const {
    prefs,
    updatePrefs,
    quickSheetOpen,
    setQuickSheetOpen,
    setScreen,
    activeTab,
    createTab,
    navigateTab,
    reloadTab,
    toggleReaderMode,
    sleepOtherTabs,
    addBookmark,
    closeAllTabs,
    getSiteOverride,
    setSiteOverride,
    showToast,
    logDevConsole,
  } = useBolt();

  const [confirmClose, setConfirmClose] = useState(false);

  if (!quickSheetOpen) return null;

  const isHome = activeTab.url === 'bolt:home';
  const host = hostOf(activeTab.url);
  const desktopOn = !isHome && Boolean(getSiteOverride(host, 'desktop', false));

  const getTileState = (id: string): { active: boolean; sub: string } => {
    switch (id) {
      case 'theme':
        return { active: false, sub: prefs.theme === 0 ? 'Light' : prefs.theme === 1 ? 'Dark' : 'System' };
      case 'fullscreen':
        return { active: prefs.fullscreen, sub: prefs.fullscreen ? 'On' : 'Off' };
      case 'glass':
        return { active: prefs.glassAdapt, sub: prefs.glassAdapt ? 'On' : 'Off' };
      case 'anim':
        return { active: false, sub: MOTION_LABELS[prefs.animSpeed] };
      case 'webdark':
        return { active: prefs.webDark, sub: prefs.webDark ? 'On' : 'Off' };
      case 'night':
        return { active: prefs.nightScreen, sub: prefs.nightScreen ? 'On' : 'Off' };
      case 'datasaver':
        return { active: prefs.dataSaver, sub: prefs.dataSaver ? 'On' : 'Off' };
      case 'barpos':
        return { active: false, sub: prefs.urlBarBottom ? 'Bottom' : 'Top' };
      case 'desktop':
        return { active: desktopOn, sub: desktopOn ? 'Desktop' : 'Mobile' };
      case 'adshield':
        return { active: prefs.adblock, sub: prefs.adblock ? 'Active' : 'Paused' };
      case 'bookmarks':
        return { active: false, sub: 'Saved' };
      case 'history':
        return { active: false, sub: 'Timeline' };
      case 'downloads':
        return { active: false, sub: 'Queue' };
      case 'saved':
        return { active: false, sub: 'Offline' };
      case 'workspaces':
        return { active: false, sub: prefs.activeWorkspace };
      case 'recent':
        return { active: false, sub: '7 days' };
      case 'reader':
        return { active: activeTab.readerMode, sub: 'Clean text' };
      case 'translate':
        return { active: false, sub: 'In place' };
      case 'incognito':
        return { active: false, sub: 'Private' };
      case 'qr':
      case 'share':
        return { active: false, sub: 'Clean link' };
      case 'duplicate':
        return { active: false, sub: 'Clone tab' };
      case 'newtab':
        return { active: false, sub: 'Fresh tab' };
      case 'poweroff':
        return { active: false, sub: 'Close all' };
      case 'allsettings':
        return { active: false, sub: 'Full tree' };
      case 'devtools':
      case 'outline':
        return { active: false, sub: 'Inspect' };
      default:
        return { active: false, sub: 'Open' };
    }
  };

  const runTile = (id: string) => {
    const closeAfter = () => setQuickSheetOpen(false);
    switch (id) {
      case 'theme': {
        const next = ((prefs.theme + 1) % 3) as ThemeMode;
        updatePrefs({ theme: next });
        showToast(`Theme: ${next === 0 ? 'Light' : next === 1 ? 'Dark' : 'Follow system'}`);
        break;
      }
      case 'fullscreen':
        updatePrefs({ fullscreen: !prefs.fullscreen });
        showToast(!prefs.fullscreen ? 'Fullscreen on' : 'Fullscreen off');
        break;
      case 'glass':
        updatePrefs({ glassAdapt: !prefs.glassAdapt });
        showToast(!prefs.glassAdapt ? 'Adaptive glass on' : 'Solid calm bars');
        break;
      case 'anim': {
        const next = ((prefs.animSpeed + 1) % 4) as MotionSpeed;
        updatePrefs({ animSpeed: next });
        showToast(`Animations: ${MOTION_LABELS[next]}`);
        logDevConsole('log', `motion tier → ${MOTION_LABELS[next]}`, 'motion');
        break;
      }
      case 'webdark':
        updatePrefs({ webDark: !prefs.webDark, webDarkExplicit: true });
        showToast(!prefs.webDark ? 'Darken sites on' : 'Darken sites off');
        break;
      case 'night':
        updatePrefs({ nightScreen: !prefs.nightScreen });
        showToast(!prefs.nightScreen ? 'Night screen on' : 'Night screen off');
        break;
      case 'datasaver':
        updatePrefs({ dataSaver: !prefs.dataSaver });
        showToast(!prefs.dataSaver ? 'Data saver on' : 'Data saver off');
        break;
      case 'barpos':
        updatePrefs({ urlBarBottom: !prefs.urlBarBottom });
        showToast(!prefs.urlBarBottom ? 'Address bar moved to bottom' : 'Address bar moved to top');
        break;
      case 'desktop':
        if (isHome) {
          showToast('Open a website first');
        } else {
          setSiteOverride(host, 'desktop', !desktopOn);
          showToast(!desktopOn ? 'Desktop site on' : 'Mobile site on');
        }
        break;
      case 'adshield':
        closeAfter();
        setScreen('filters');
        break;
      case 'reader':
        closeAfter();
        toggleReaderMode();
        break;
      case 'translate':
        closeAfter();
        if (!isHome) {
          navigateTab(`https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(activeTab.url)}`);
        } else {
          showToast('Open a website to translate');
        }
        break;
      case 'incognito':
        closeAfter();
        createTab('bolt:home', { incognito: true });
        break;
      case 'qr':
      case 'share':
        closeAfter();
        if (!isHome) {
          const url = prefs.cleanTrackers ? cleanUrl(activeTab.url) : activeTab.url;
          navigator.clipboard?.writeText(url).catch(() => {});
          showToast('Clean link copied');
        } else {
          showToast('Open a page to share its link');
        }
        break;
      case 'duplicate':
        closeAfter();
        createTab(activeTab.url, { incognito: activeTab.incognito });
        break;
      case 'bookmarks':
        closeAfter();
        setScreen('bookmarks');
        break;
      case 'history':
        closeAfter();
        setScreen('history');
        break;
      case 'downloads':
        closeAfter();
        setScreen('downloads');
        break;
      case 'saved':
        closeAfter();
        setScreen('offline');
        break;
      case 'workspaces':
        closeAfter();
        setScreen('workspaces');
        break;
      case 'recent':
        closeAfter();
        setScreen('tab_trash');
        break;
      case 'newtab':
        closeAfter();
        createTab('bolt:home', { incognito: activeTab.incognito });
        break;
      case 'save':
        if (!isHome) addBookmark(activeTab.title, activeTab.url);
        break;
      case 'watch':
        closeAfter();
        setScreen('watch_later');
        break;
      case 'home':
        closeAfter();
        navigateTab('bolt:home');
        break;
      case 'reload':
        closeAfter();
        reloadTab();
        break;
      case 'sleep': {
        const n = sleepOtherTabs();
        showToast(n > 0 ? `Put ${n} tab${n === 1 ? '' : 's'} to sleep` : 'No background tabs to sleep');
        break;
      }
      case 'tabs':
        closeAfter();
        setScreen('tabs');
        break;
      case 'vault':
        closeAfter();
        setScreen('vault');
        break;
      case 'devtools':
      case 'outline':
        closeAfter();
        setScreen('devtools');
        break;
      case 'scripts':
        closeAfter();
        setScreen('userscripts');
        break;
      case 'appearance':
        closeAfter();
        setScreen('appearance');
        break;
      case 'allsettings':
        closeAfter();
        setScreen('settings');
        break;
      case 'poweroff':
        setConfirmClose(true);
        break;
      default:
        break;
    }
  };

  const activeTiles = prefs.qsTiles.map((id) => quickTileById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const dockTiles = prefs.qsDock.map((id) => quickTileById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div
      className="bolt-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={() => {
        setConfirmClose(false);
        setQuickSheetOpen(false);
      }}
    >
      <div
        className="bolt-sheet-enter flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border sm:rounded-[24px]"
        style={{
          backgroundColor: 'var(--bolt-surface)',
          borderColor: 'var(--bolt-outline)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet handle & header */}
        <div className="flex flex-col items-center pt-2.5 pb-1">
          <div className="h-1 w-10 rounded-full" style={{ backgroundColor: 'var(--bolt-outline)' }} />
        </div>
        <div className="flex items-center justify-between px-5 py-2.5">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
              Quick settings
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--bolt-text-dim)' }}>
              Tap to toggle · {prefs.activeWorkspace}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClose(false);
              setQuickSheetOpen(false);
            }}
            aria-label="Close quick settings"
            className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4x3 Matrix + pinned Customize tile */}
        <div className="overflow-y-auto px-4 pb-3 pt-1">
          <div className="grid grid-cols-4 gap-2">
            {activeTiles.map((tile, idx) => {
              const st = getTileState(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  title={tile.hint}
                  onClick={() => runTile(tile.id)}
                  className={`bolt-zen-tile bolt-tile-enter flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 text-center ${
                    st.active ? 'bolt-zen-tile-on' : ''
                  }`}
                  style={{
                    animationDelay: `${Math.min(idx, 12) * 16}ms`,
                    color: st.active ? 'var(--bolt-accent)' : tile.destructive ? 'var(--bolt-danger)' : 'var(--bolt-text)',
                  }}
                >
                  <QuickTileIcon id={tile.id} className="h-[19px] w-[19px]" />
                  <span className="w-full truncate text-[11px] font-medium leading-tight">{tile.label}</span>
                  <span
                    className="w-full truncate text-[10px] leading-none"
                    style={{ color: st.active ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)' }}
                  >
                    {st.sub}
                  </span>
                </button>
              );
            })}

            {/* Pinned Customize tile (QuickTiles.CUSTOMIZE) */}
            <button
              type="button"
              title="Reorder, add or remove quick settings tiles"
              onClick={() => {
                setQuickSheetOpen(false);
                setScreen('quick_tiles');
              }}
              className="bolt-zen-tile bolt-tile-enter flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 text-center"
              style={{
                color: 'var(--bolt-accent)',
                borderStyle: 'dashed',
                animationDelay: `${Math.min(activeTiles.length, 12) * 16}ms`,
              }}
            >
              <SlidersHorizontal className="h-[19px] w-[19px]" />
              <span className="w-full truncate text-[11px] font-semibold leading-tight">Customize</span>
              <span className="text-[10px] leading-none" style={{ color: 'var(--bolt-text-dim)' }}>
                Edit grid
              </span>
            </button>
          </div>
        </div>

        {/* Confirm close bar when destructive dock tile tapped */}
        {confirmClose && (
          <div
            className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
            style={{ backgroundColor: 'rgba(239,68,68,0.10)', borderColor: 'rgba(239,68,68,0.35)' }}
          >
            <span className="text-xs font-medium" style={{ color: 'var(--bolt-text)' }}>
              Close all open {activeTab.incognito ? 'private' : 'normal'} tabs?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClose(false)}
                className="bolt-btn-ghost px-2.5 py-1 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAllTabs(activeTab.incognito);
                  setConfirmClose(false);
                  setQuickSheetOpen(false);
                }}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--bolt-danger)' }}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Fixed 3-slot position-locked dock */}
        <div
          className="grid grid-cols-3 gap-2 border-t px-4 py-3"
          style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-bg)' }}
        >
          {dockTiles.map((tile, idx) => (
            <button
              key={`${tile.id}-${idx}`}
              type="button"
              title={tile.hint}
              onClick={() => runTile(tile.id)}
              className="bolt-zen-tile flex h-12 items-center justify-center gap-2 px-2 text-xs font-medium"
              style={{
                backgroundColor: tile.destructive ? 'rgba(239,68,68,0.10)' : 'var(--bolt-surface)',
                color: tile.destructive ? 'var(--bolt-danger)' : 'var(--bolt-text)',
                borderColor: tile.destructive ? 'rgba(239,68,68,0.28)' : 'var(--bolt-outline)',
              }}
            >
              <QuickTileIcon id={tile.id} className="h-4 w-4 shrink-0" />
              <span className="truncate">{tile.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
