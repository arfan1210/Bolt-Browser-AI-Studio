import { useEffect } from 'react';
import { BoltProvider, useBolt } from './state/BoltContext';
import { BrowserView } from './components/BrowserView';
import { TabsView } from './components/TabsView';
import { TabTrashView } from './components/TabTrashView';
import { WorkspacesView } from './components/WorkspacesView';
import {
  BookmarksView,
  DownloadsView,
  HistoryView,
  OfflinePagesView,
  WatchLaterView,
} from './components/LibraryViews';
import { AuthenticatorView, VaultView } from './components/SecurityViews';
import { EnginesView, FilterListsView, UserscriptsView } from './components/PowerViews';
import {
  AboutView,
  AppearanceView,
  DeepSettingsView,
  SettingsHomeView,
} from './components/SettingsViews';
import {
  ProfilesView,
  QuickActionsView,
  SessionsView,
  SiteDarkView,
  WallpaperView,
} from './components/ExtraCustomizationViews';
import { OmniboxModal } from './components/OmniboxModal';
import { SiteSettingsSheet } from './components/SiteSettingsSheet';
import { BoltDashModal } from './components/BoltDashModal';
import { QuickSettingsSheet } from './components/QuickSettingsSheet';
import { QuickTilesEditorView } from './components/QuickTilesEditorView';
import { DevToolsView } from './components/DevToolsView';
import { NightScreenOverlay } from './components/NightScreenOverlay';
import { LightningFxOverlay } from './components/LightningFxOverlay';
import { appIconFaviconUrl } from './components/BoltAppIcon';

function BoltShell() {
  const { prefs, screen, toast, dismissToast } = useBolt();

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bolt-ui-font-offset', `${prefs.settingsFontOffset || 0}px`);
    root.classList.remove('bolt-tr-slide', 'bolt-tr-fade', 'bolt-tr-snap');
    const trClass =
      prefs.uiTransition === 1
        ? 'bolt-tr-fade'
        : prefs.uiTransition === 2
          ? 'bolt-tr-snap'
          : 'bolt-tr-slide';
    root.classList.add(trClass);
  }, [prefs.settingsFontOffset, prefs.uiTransition]);

  useEffect(() => {
    const iconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconEl) {
      iconEl.href = appIconFaviconUrl(prefs.appIcon ?? 0);
    }
  }, [prefs.appIcon]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div key={screen} className="bolt-screen-enter h-full w-full">
        {screen === 'browser' && <BrowserView />}
        {screen === 'tabs' && <TabsView />}
        {screen === 'tab_trash' && <TabTrashView />}
        {screen === 'workspaces' && <WorkspacesView />}
        {screen === 'bookmarks' && <BookmarksView />}
        {screen === 'history' && <HistoryView />}
        {screen === 'watch_later' && <WatchLaterView />}
        {screen === 'downloads' && <DownloadsView />}
        {screen === 'offline' && <OfflinePagesView />}
        {screen === 'authenticator' && <AuthenticatorView />}
        {screen === 'vault' && <VaultView />}
        {screen === 'filters' && <FilterListsView />}
        {screen === 'userscripts' && <UserscriptsView />}
        {screen === 'engines' && <EnginesView />}
        {screen === 'settings' && <SettingsHomeView />}
        {screen === 'appearance' && <AppearanceView />}
        {screen === 'deep_settings' && <DeepSettingsView />}
        {screen === 'about' && <AboutView />}
        {screen === 'quick_tiles' && <QuickTilesEditorView />}
        {screen === 'devtools' && <DevToolsView />}
        {screen === 'sessions' && <SessionsView />}
        {screen === 'profiles' && <ProfilesView />}
        {screen === 'site_dark' && <SiteDarkView />}
        {screen === 'wallpaper' && <WallpaperView />}
        {screen === 'quick_actions' && <QuickActionsView />}
      </div>

      <OmniboxModal />
      <SiteSettingsSheet />
      <QuickSettingsSheet />
      <BoltDashModal />
      <NightScreenOverlay />
      <LightningFxOverlay />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4">
          <div
            key={toast.message}
            className="bolt-toast-enter pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-lg"
            style={{
              backgroundColor: 'var(--bolt-surface)',
              borderColor: 'var(--bolt-outline)',
              color: 'var(--bolt-text)',
            }}
          >
            <span>{toast.message}</span>
            {toast.undoLabel && toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  dismissToast();
                }}
                className="font-semibold transition-transform active:scale-95"
                style={{ color: 'var(--bolt-accent)' }}
              >
                {toast.undoLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BoltProvider>
      <BoltShell />
    </BoltProvider>
  );
}
