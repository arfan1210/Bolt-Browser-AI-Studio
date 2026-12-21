import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  Code2,
  Download,
  FileText,
  Filter,
  Globe,
  HardDrive,
  History,
  Image as ImageIcon,
  Info,
  KeyRound,
  Layers,
  Moon,
  Palette,
  RotateCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Upload,
  User,
  Zap,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { ACCENT_SWATCHES, MOTION_LABELS, SKINS, skinById } from '../lib/themes';
import { APP_ICONS } from '../lib/wallpapers';
import { BUILTIN_ENGINES, UA_PRESETS } from '../lib/engines';
import {
  BOLT_BUILD,
  BOLT_VERSION,
  CHANGELOG_ENTRIES,
  isNewerVersion,
  RELEASES_API,
  RELEASES_PAGE,
  tagParts,
} from '../lib/changelog';
import { BoltSwitch, ListRow, ModalSheet, ScreenHeader, SectionLabel } from './BoltUI';
import { BoltAppIcon } from './BoltAppIcon';
import { triggerLightning } from '../lib/lightningFx';
import { AppIconId, AppScreen, MotionSpeed, SkinId, ThemeMode, TransitionStyle } from '../types/bolt';

interface SearchableSetting {
  title: string;
  desc: string;
  target: AppScreen;
}

const SETTING_INDEX: SearchableSetting[] = [
  { title: 'Appearance', desc: 'Zen & skins, motion speed, transitions, glass, accent, bar position', target: 'appearance' },
  { title: 'Home wallpaper', desc: 'Built-in abstract wallpapers, custom upload, dim, blur & crop zoom', target: 'wallpaper' },
  { title: 'Per-site dark overrides', desc: 'Manage dark mode exceptions across domains', target: 'site_dark' },
  { title: 'Long-press toolbar buttons', desc: 'Remap hold actions on back, forward, home, tabs, menu', target: 'quick_actions' },
  { title: 'Saved sessions', desc: 'Save and restore named tab sets', target: 'sessions' },
  { title: 'Address profiles', desc: 'Local autofill contact & address cards', target: 'profiles' },
  { title: 'Customize quick settings', desc: 'Reorder 4×3 quick tiles and 3-slot bottom dock', target: 'quick_tiles' },
  { title: 'DevTools', desc: 'Console, Network filter verdicts, Elements, Page facts', target: 'devtools' },
  { title: 'Workspaces', desc: 'Personal, Study, Entertainment, Work tab sets & profile', target: 'workspaces' },
  { title: 'Bookmarks', desc: 'Saved pages and folders', target: 'bookmarks' },
  { title: 'History', desc: 'Recently visited pages', target: 'history' },
  { title: 'Downloads', desc: 'Download queue and ask-every-time setting', target: 'downloads' },
  { title: 'Offline pages', desc: 'Saved offline snapshots', target: 'offline' },
  { title: 'Watch later', desc: 'Unread reading and video queue', target: 'watch_later' },
  { title: 'Authenticator (2FA)', desc: 'Built-in RFC 6238 TOTP generator', target: 'authenticator' },
  { title: 'Password vault', desc: 'AES-256-GCM encrypted local credentials', target: 'vault' },
  { title: 'Filter lists', desc: 'Peter Lowe floor, EasyList, AdGuard, HaGeZi, uBlock tiers', target: 'filters' },
  { title: 'Userscripts', desc: 'Tampermonkey-compatible scripts', target: 'userscripts' },
  { title: 'Custom search engines & !bangs', desc: '!w, !yt, !gh shortcuts', target: 'engines' },
  { title: 'All settings', desc: 'General, privacy, media, clear browsing data', target: 'deep_settings' },
  { title: 'About Bolt', desc: 'Version, changelog, update checker', target: 'about' },
];

export function SettingsHomeView() {
  const {
    prefs,
    updatePrefs,
    setScreen,
    goBackScreen,
    exportBackup,
    importBackup,
    bookmarks,
    history,
    downloads,
    offlinePages,
    watchLater,
    totpAccounts,
    vaultEntries,
    userscripts,
    showToast,
  } = useBolt();

  const [search, setSearch] = useState('');
  const [backupOpen, setBackupOpen] = useState(false);
  const [includeVault, setIncludeVault] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const searchMatches = search.trim()
    ? SETTING_INDEX.filter(
        (s) =>
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.desc.toLowerCase().includes(search.toLowerCase())
      )
    : [];

  const handleExport = () => {
    const json = exportBackup(includeVault);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bolt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
    setBackupOpen(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackup(text);
    showToast(res.message);
    e.target.value = '';
    setBackupOpen(false);
  };

  const stripCards: { label: string; count: string; icon: React.ReactNode; target: AppScreen }[] = [
    { label: 'Bookmarks', count: String(bookmarks.length), icon: <Bookmark className="h-5 w-5" />, target: 'bookmarks' },
    { label: 'History', count: String(history.length), icon: <Clock className="h-5 w-5" />, target: 'history' },
    { label: 'Downloads', count: String(downloads.length), icon: <Download className="h-5 w-5" />, target: 'downloads' },
    { label: 'Offline', count: String(offlinePages.length), icon: <FileText className="h-5 w-5" />, target: 'offline' },
    { label: 'Watch later', count: String(watchLater.length), icon: <Clock className="h-5 w-5" />, target: 'watch_later' },
    { label: 'Authenticator', count: String(totpAccounts.length), icon: <ShieldCheck className="h-5 w-5" />, target: 'authenticator' },
    { label: 'Vault', count: String(vaultEntries.length), icon: <KeyRound className="h-5 w-5" />, target: 'vault' },
    { label: 'Userscripts', count: String(userscripts.length), icon: <Code2 className="h-5 w-5" />, target: 'userscripts' },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Prominent 52dp settings search directly at top (activity_settings_home.xml) */}
          <div className="bolt-surface flex h-[52px] items-center gap-3 rounded-2xl px-4">
            <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search settings…"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
              style={{ color: 'var(--bolt-text)' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-xs font-medium"
                style={{ color: 'var(--bolt-text-dim)' }}
              >
                Clear
              </button>
            )}
          </div>

          {searchMatches.length > 0 && (
            <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
              {searchMatches.map((m) => (
                <ListRow
                  key={m.title}
                  title={m.title}
                  subtitle={m.desc}
                  chevron
                  onClick={() => {
                    setSearch('');
                    setScreen(m.target);
                  }}
                />
              ))}
            </div>
          )}

          {/* Brand & Profile Header with Gear + Back/Close buttons (activity_settings_home.xml) */}
          <div className="flex items-center gap-3.5 px-1 pt-1">
            <BoltAppIcon
              iconId={prefs.appIcon}
              className="h-11 w-11"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[26px] leading-tight font-bold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
                Bolt
              </div>
              <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                {prefs.profileName || 'Local profile'} · v{BOLT_VERSION}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScreen('deep_settings')}
              aria-label="All settings"
              title="All settings"
              className="bolt-surface flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bolt-surface2)]"
              style={{ color: 'var(--bolt-text)' }}
            >
              <Settings className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={goBackScreen}
              aria-label="Close menu"
              title="Back to browser"
              className="bolt-surface flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bolt-surface2)]"
              style={{ color: 'var(--bolt-text)' }}
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Workspaces Identity Card */}
          <div className="bolt-surface overflow-hidden">
            <ListRow
              icon={<Layers className="h-5 w-5" />}
              title="Workspaces"
              subtitle={`Active: ${prefs.activeWorkspace} · Named tab sets & profiles`}
              chevron
              onClick={() => setScreen('workspaces')}
            />
          </div>

          {/* Horizontal Card Strip */}
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {stripCards.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => setScreen(c.target)}
                className="bolt-surface flex w-28 shrink-0 flex-col items-start gap-2.5 p-3.5 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
              >
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--bolt-accent-soft)', color: 'var(--bolt-accent)' }}
                >
                  {c.icon}
                </div>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--bolt-text)' }}>
                    {c.label}
                  </div>
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                    {c.count}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* List Tier */}
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              icon={<Shield className="h-4.5 w-4.5" />}
              title="Ad blocking"
              subtitle="Block ads & EasyPrivacy trackers"
              trailing={<BoltSwitch checked={prefs.adblock} onChange={(v) => updatePrefs({ adblock: v })} />}
              onClick={() => setScreen('filters')}
            />
            <ListRow
              icon={<Moon className="h-4.5 w-4.5" />}
              title="Darken websites"
              subtitle="Applies dark rendering to pages"
              trailing={
                <BoltSwitch
                  checked={prefs.webDark}
                  onChange={(v) => updatePrefs({ webDark: v, webDarkExplicit: true })}
                />
              }
            />
            <ListRow
              icon={<Palette className="h-4.5 w-4.5" />}
              title="Appearance"
              subtitle={`${skinById(prefs.skin).name} · ${prefs.theme === 0 ? 'Light' : prefs.theme === 1 ? 'Dark' : 'System'} · ${MOTION_LABELS[prefs.animSpeed]}`}
              chevron
              onClick={() => setScreen('appearance')}
            />
            <ListRow
              icon={<ImageIcon className="h-4.5 w-4.5" />}
              title="Home wallpaper"
              subtitle={prefs.wallpaperId === 'none' ? 'Off' : `${prefs.wallpaperId} · Dim ${prefs.wallpaperDim}% · Blur ${prefs.wallpaperBlur}%`}
              chevron
              onClick={() => setScreen('wallpaper')}
            />
            <ListRow
              icon={<History className="h-4.5 w-4.5" />}
              title="Saved sessions"
              subtitle="Save and reopen named tab sets"
              chevron
              onClick={() => setScreen('sessions')}
            />
            <ListRow
              icon={<User className="h-4.5 w-4.5" />}
              title="Address profiles"
              subtitle="Local contact & address cards for quick copy"
              chevron
              onClick={() => setScreen('profiles')}
            />
            <ListRow
              icon={<SlidersHorizontal className="h-4.5 w-4.5" />}
              title="Customize quick settings"
              subtitle="4×3 tile matrix & 3-slot position-locked dock"
              chevron
              onClick={() => setScreen('quick_tiles')}
            />
            <ListRow
              icon={<Terminal className="h-4.5 w-4.5" />}
              title="DevTools"
              subtitle="Console, Network filter verdicts, Elements & Page"
              chevron
              onClick={() => setScreen('devtools')}
            />
            <ListRow
              icon={<Zap className="h-4.5 w-4.5" />}
              title="Custom engines & !bangs"
              subtitle="Wikipedia, YouTube, GitHub shortcuts"
              chevron
              onClick={() => setScreen('engines')}
            />
            <ListRow
              icon={<HardDrive className="h-4.5 w-4.5" />}
              title="Backup & export"
              subtitle="Export or import settings, bookmarks & workspaces"
              chevron
              onClick={() => setBackupOpen(true)}
            />
            <ListRow
              icon={<Settings className="h-4.5 w-4.5" />}
              title="All settings"
              subtitle="General, privacy, media, clear browsing data"
              chevron
              onClick={() => setScreen('deep_settings')}
            />
            <ListRow
              icon={<Info className="h-4.5 w-4.5" />}
              title="About Bolt"
              subtitle={`v${BOLT_VERSION} (${BOLT_BUILD}) · changelog & updates`}
              chevron
              onClick={() => setScreen('about')}
            />
          </div>
        </div>
      </div>

      <ModalSheet open={backupOpen} title="Backup & export" onClose={() => setBackupOpen(false)}>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                Include encrypted vault
              </div>
              <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                Vault entries remain AES-256-GCM encrypted with your passphrase
              </div>
            </div>
            <BoltSwitch checked={includeVault} onChange={setIncludeVault} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="bolt-btn-accent flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
            >
              <Download className="h-4 w-4" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="bolt-surface2 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
              style={{ color: 'var(--bolt-text)' }}
            >
              <Upload className="h-4 w-4" /> Import JSON
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </div>
      </ModalSheet>
    </div>
  );
}

export function AppearanceView() {
  const { prefs, updatePrefs, goBackScreen, setScreen, showToast } = useBolt();

  return (
    <div className="bolt-settings-scale flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="Appearance" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-5">
          <SectionLabel>Theme style</SectionLabel>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {SKINS.map((s) => {
              const selected = prefs.skin === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updatePrefs({ skin: s.id as SkinId })}
                  className="bolt-surface flex items-center justify-between gap-3 p-4 text-left"
                  style={{
                    borderColor: selected ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                    borderWidth: selected ? '2px' : '1px',
                  }}
                >
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                      {s.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                      {s.tagline}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: s.light.accent }} />
                    <span className="h-5 w-5 rounded-full border border-white/10" style={{ backgroundColor: s.dark.bg }} />
                  </div>
                </button>
              );
            })}
          </div>

          <SectionLabel>Mode</SectionLabel>
          <div className="bolt-surface grid grid-cols-3 gap-1 p-1.5">
            {(['Light', 'Dark', 'Follow system'] as const).map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => updatePrefs({ theme: idx as ThemeMode })}
                className="rounded-xl py-2.5 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: prefs.theme === idx ? 'var(--bolt-accent)' : 'transparent',
                  color: prefs.theme === idx ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-text)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <SectionLabel>Accent color</SectionLabel>
          <div className="bolt-surface flex flex-wrap items-center gap-2.5 p-4">
            <button
              type="button"
              onClick={() => updatePrefs({ accent: -1 })}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: prefs.accent === -1 ? 'var(--bolt-accent)' : 'var(--bolt-surface2)',
                color: prefs.accent === -1 ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-text)',
              }}
            >
              Auto (Skin)
            </button>
            {ACCENT_SWATCHES.map((sw, idx) => (
              <button
                key={sw.name}
                type="button"
                onClick={() => updatePrefs({ accent: idx })}
                title={sw.name}
                className="h-8 w-8 rounded-full transition-transform"
                style={{
                  backgroundColor: sw.hex,
                  outline: prefs.accent === idx ? '2.5px solid var(--bolt-text)' : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>

          <SectionLabel>Motion &amp; glass</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <div className="p-3.5 space-y-2">
              <div className="flex items-center justify-between text-sm font-medium">
                <span style={{ color: 'var(--bolt-text)' }}>Animation speed</span>
                <span className="font-mono text-xs" style={{ color: 'var(--bolt-accent)' }}>
                  {MOTION_LABELS[prefs.animSpeed]}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([0, 1, 2, 3] as MotionSpeed[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => updatePrefs({ animSpeed: tier })}
                    className="rounded-xl py-2 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: prefs.animSpeed === tier ? 'var(--bolt-accent)' : 'var(--bolt-surface2)',
                      color: prefs.animSpeed === tier ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-text)',
                    }}
                  >
                    {MOTION_LABELS[tier]}
                  </button>
                ))}
              </div>
            </div>
            <ListRow
              title="Adaptive glass bars"
              subtitle="Translucent skin glass over content; off keeps solid calm bars"
              trailing={<BoltSwitch checked={prefs.glassAdapt} onChange={(v) => updatePrefs({ glassAdapt: v })} />}
            />
            <div className="p-3.5 space-y-2">
              <div className="flex items-center justify-between text-sm font-medium">
                <span style={{ color: 'var(--bolt-text)' }}>Transition style</span>
                <span className="font-mono text-xs" style={{ color: 'var(--bolt-accent)' }}>
                  {(['Slide', 'Fade', 'Snap'] as const)[prefs.uiTransition] ?? 'Slide'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Slide', 'Fade', 'Snap'] as const).map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => updatePrefs({ uiTransition: idx as TransitionStyle })}
                    className="rounded-xl py-2 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: prefs.uiTransition === idx ? 'var(--bolt-accent)' : 'var(--bolt-surface2)',
                      color: prefs.uiTransition === idx ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-text)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <SectionLabel>Wallpaper &amp; app icon</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              icon={<ImageIcon className="h-4.5 w-4.5" />}
              title="Home wallpaper"
              subtitle={prefs.wallpaperId === 'none' ? 'None' : `${prefs.wallpaperId} · Dim ${prefs.wallpaperDim}% · Blur ${prefs.wallpaperBlur}% · Zoom ${prefs.wallpaperZoom}%`}
              chevron
              onClick={() => setScreen('wallpaper')}
            />
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    App icon style
                  </div>
                  <div className="truncate text-[11px]" style={{ color: 'var(--bolt-text-dim)' }}>
                    {(APP_ICONS.find((i) => i.id === prefs.appIcon) ?? APP_ICONS[0]).note}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerLightning({ iconId: prefs.appIcon, intensity: 'full' })}
                  className="bolt-zen-tile flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium"
                  style={{ color: 'var(--bolt-accent)' }}
                >
                  <Zap className="h-3.5 w-3.5" /> Replay
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {APP_ICONS.map((ic) => {
                  const selected = prefs.appIcon === ic.id;
                  return (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => {
                        updatePrefs({ appIcon: ic.id as AppIconId });
                        triggerLightning({ iconId: ic.id as AppIconId, intensity: 'full' });
                        showToast(`${ic.name.split(' ')[0]} icon applied`);
                      }}
                      className="bolt-shortcut-tile flex flex-col items-center gap-1.5 rounded-xl p-2"
                      style={{
                        backgroundColor: selected ? 'var(--bolt-accent-soft)' : 'transparent',
                        outline: selected ? '1.5px solid var(--bolt-accent)' : 'none',
                      }}
                    >
                      <BoltAppIcon iconId={ic.id as AppIconId} className="h-11 w-11 shadow-sm" />
                      <span className="truncate text-[11px] font-medium" style={{ color: 'var(--bolt-text)' }}>
                        {ic.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <SectionLabel>Night screen</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              title="Night screen filter"
              subtitle="Warm amber veil and in-app brightness dimming across all screens"
              trailing={<BoltSwitch checked={prefs.nightScreen} onChange={(v) => updatePrefs({ nightScreen: v })} />}
            />
            <ListRow
              icon={<Moon className="h-4.5 w-4.5" />}
              title="Per-site dark overrides"
              subtitle="Manage dark mode exceptions across domains"
              chevron
              onClick={() => setScreen('site_dark')}
            />
            {prefs.nightScreen && (
              <>
                <div className="px-4 py-3.5 space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span style={{ color: 'var(--bolt-text)' }}>Amber intensity</span>
                    <span className="font-mono tabular-nums text-xs" style={{ color: 'var(--bolt-accent)' }}>
                      {prefs.nightIntensity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.nightIntensity}
                    onChange={(e) => updatePrefs({ nightIntensity: Number(e.target.value) })}
                    className="w-full accent-[var(--bolt-accent)]"
                  />
                </div>
                <div className="px-4 py-3.5 space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span style={{ color: 'var(--bolt-text)' }}>Brightness</span>
                    <span className="font-mono tabular-nums text-xs" style={{ color: 'var(--bolt-accent)' }}>
                      {prefs.nightBrightness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={prefs.nightBrightness}
                    onChange={(e) => updatePrefs({ nightBrightness: Number(e.target.value) })}
                    className="w-full accent-[var(--bolt-accent)]"
                  />
                </div>
              </>
            )}
          </div>

          <SectionLabel>Layout</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              title="Address bar at bottom"
              subtitle="Dock the address bar under your thumb (Opera-style)"
              trailing={<BoltSwitch checked={prefs.urlBarBottom} onChange={(v) => updatePrefs({ urlBarBottom: v })} />}
            />
            <div className="p-3.5 space-y-2">
              <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                Home logo
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Icon + Bolt', 'Wordmark', 'Hidden'] as const).map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => updatePrefs({ homeLogo: idx as 0 | 1 | 2 })}
                    className="rounded-xl py-2 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: prefs.homeLogo === idx ? 'var(--bolt-accent)' : 'var(--bolt-surface2)',
                      color: prefs.homeLogo === idx ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-text)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <ListRow
              title="Show suggested shortcuts"
              subtitle="Show speed-dial shortcuts and quick links on the start page"
              trailing={<BoltSwitch checked={prefs.showSuggestedSites} onChange={(v) => updatePrefs({ showSuggestedSites: v })} />}
            />
            <div className="px-4 py-3.5 space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span style={{ color: 'var(--bolt-text)' }}>Default page zoom</span>
                <span className="font-mono tabular-nums" style={{ color: 'var(--bolt-accent)' }}>
                  {prefs.fontSize}%
                </span>
              </div>
              <input
                type="range"
                min={75}
                max={150}
                step={5}
                value={prefs.fontSize}
                onChange={(e) => updatePrefs({ fontSize: Number(e.target.value) })}
                className="w-full accent-[var(--bolt-accent)]"
              />
            </div>
            <div className="px-4 py-3.5 space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span style={{ color: 'var(--bolt-text)' }}>Settings text size</span>
                <span className="font-mono tabular-nums" style={{ color: 'var(--bolt-accent)' }}>
                  {prefs.settingsFontOffset >= 0 ? `+${prefs.settingsFontOffset}` : prefs.settingsFontOffset}px
                </span>
              </div>
              <input
                type="range"
                min={-2}
                max={4}
                step={1}
                value={prefs.settingsFontOffset}
                onChange={(e) => updatePrefs({ settingsFontOffset: Number(e.target.value) })}
                className="w-full accent-[var(--bolt-accent)]"
              />
            </div>
          </div>

          <SectionLabel>Interaction &amp; gestures</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              title="Long-press toolbar buttons"
              subtitle="Remap hold actions on Back, Forward, Home, Tabs, Menu"
              chevron
              onClick={() => setScreen('quick_actions')}
            />
            <ListRow
              title="Hide bars on scroll"
              subtitle="Auto-hide toolbars while scrolling down web pages"
              trailing={<BoltSwitch checked={prefs.hideBarsOnScroll} onChange={(v) => updatePrefs({ hideBarsOnScroll: v })} />}
            />
            <ListRow
              title="Hide bottom bar while typing"
              subtitle="Give extra room to search suggestions"
              trailing={<BoltSwitch checked={prefs.hideBarWhileTyping} onChange={(v) => updatePrefs({ hideBarWhileTyping: v })} />}
            />
            <ListRow
              title="Haptic feedback"
              subtitle="Subtle vibration on long-press actions"
              trailing={<BoltSwitch checked={prefs.haptics} onChange={(v) => updatePrefs({ haptics: v })} />}
            />
            <ListRow
              title="Pull to refresh"
              subtitle="Reload pages with a downward drag"
              trailing={<BoltSwitch checked={prefs.pullToRefresh} onChange={(v) => updatePrefs({ pullToRefresh: v })} />}
            />
            <ListRow
              title="Edge swipe back/forward"
              subtitle="Swipe from screen edges to navigate history"
              trailing={<BoltSwitch checked={prefs.edgeSwipe} onChange={(v) => updatePrefs({ edgeSwipe: v })} />}
            />
            <ListRow
              title="Swipe toolbar to switch tabs"
              subtitle="Slide across the bottom bar to move between tabs"
              trailing={<BoltSwitch checked={prefs.toolbarSwipe} onChange={(v) => updatePrefs({ toolbarSwipe: v })} />}
            />
            <ListRow
              title="Lightning effects"
              subtitle="Plays when opening a new tab or submitting a typed search"
              trailing={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerLightning({ iconId: prefs.appIcon, intensity: 'full' })}
                    className="bolt-btn-ghost rounded-lg border px-2.5 py-1 text-xs font-medium"
                    style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-accent)' }}
                  >
                    Strike
                  </button>
                  <BoltSwitch
                    checked={prefs.lightningFx}
                    onChange={(v) => {
                      updatePrefs({ lightningFx: v });
                      if (v) window.setTimeout(() => triggerLightning({ iconId: prefs.appIcon, intensity: 'full' }), 40);
                    }}
                  />
                </div>
              }
            />
            <ListRow
              title="Lightning sound"
              subtitle="Synthesized crackle & chime matching active icon"
              trailing={
                <BoltSwitch
                  checked={prefs.lightningSound}
                  onChange={(v) => {
                    updatePrefs({ lightningSound: v });
                    if (v) window.setTimeout(() => triggerLightning({ iconId: prefs.appIcon, intensity: 'subtle' }), 40);
                  }}
                />
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeepSettingsView() {
  const { prefs, updatePrefs, clearBrowsingData, resetAllSiteKey, goBackScreen, setScreen, showToast } = useBolt();
  const [clearOpen, setClearOpen] = useState(false);
  const [wipe, setWipe] = useState({ history: true, sites: false, downloads: false, vault: false, tabs: false });

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="All settings" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto px-4 pb-10">
        <div className="mx-auto max-w-3xl space-y-2">
          <SectionLabel>General</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                Search engine
              </div>
              <select
                value={prefs.searchEngine}
                onChange={(e) => updatePrefs({ searchEngine: Number(e.target.value) })}
                className="bolt-surface2 px-3 py-1.5 text-sm outline-none"
                style={{ color: 'var(--bolt-text)' }}
              >
                {BUILTIN_ENGINES.map((eng, idx) => (
                  <option key={eng.name} value={idx}>
                    {eng.name}
                  </option>
                ))}
              </select>
            </div>
            <ListRow
              title="Suggest bookmarks & shortcuts first"
              subtitle="Rank local items above history while typing"
              trailing={<BoltSwitch checked={prefs.suggestLocalFirst} onChange={(v) => updatePrefs({ suggestLocalFirst: v })} />}
            />
            <ListRow
              title="Live search suggestions"
              subtitle="Fetch autocomplete suggestions while typing (paused in Incognito)"
              trailing={<BoltSwitch checked={prefs.suggestNetwork} onChange={(v) => updatePrefs({ suggestNetwork: v })} />}
            />
            <ListRow
              title="Data saver"
              subtitle="Prefer lighter responses where supported"
              trailing={<BoltSwitch checked={prefs.dataSaver} onChange={(v) => updatePrefs({ dataSaver: v })} />}
            />
            <ListRow
              title="Restore tabs on start"
              subtitle="Keep open normal tabs between sessions"
              trailing={<BoltSwitch checked={prefs.restoreTabs} onChange={(v) => updatePrefs({ restoreTabs: v })} />}
            />
            <ListRow
              title="Confirm before closing tab"
              subtitle="Ask before removing an open tab"
              trailing={<BoltSwitch checked={prefs.confirmTabClose} onChange={(v) => updatePrefs({ confirmTabClose: v })} />}
            />
            <ListRow
              title="Open new tabs in background"
              subtitle="Keep reading the current tab when opening links"
              trailing={<BoltSwitch checked={prefs.newTabBackground} onChange={(v) => updatePrefs({ newTabBackground: v })} />}
            />
            <ListRow
              title="Keep screen awake"
              subtitle="Prevent dimming while reading long pages"
              trailing={<BoltSwitch checked={prefs.keepScreenOn} onChange={(v) => updatePrefs({ keepScreenOn: v })} />}
            />
            <ListRow
              title="Recently closed tab trash"
              subtitle="Keep closed tabs for 7 days"
              trailing={<BoltSwitch checked={prefs.tabTrash} onChange={(v) => updatePrefs({ tabTrash: v })} />}
            />
          </div>

          <SectionLabel>Privacy & security</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              title="Clean tracking parameters"
              subtitle="Strip utm_*, fbclid, gclid, msclkid, si from URLs"
              trailing={<BoltSwitch checked={prefs.cleanTrackers} onChange={(v) => updatePrefs({ cleanTrackers: v })} />}
            />
            <ListRow
              title="Block popups"
              subtitle="Prevent unexpected popup windows"
              trailing={<BoltSwitch checked={prefs.popupBlock} onChange={(v) => updatePrefs({ popupBlock: v })} />}
            />
            <ListRow
              title="Send Do-Not-Track"
              subtitle="Include DNT preference header"
              trailing={<BoltSwitch checked={prefs.dnt} onChange={(v) => updatePrefs({ dnt: v })} />}
            />
            <ListRow
              title="Reset all site dark overrides"
              subtitle="Clear per-site dark mode exceptions"
              onClick={() => {
                const n = resetAllSiteKey('dark');
                showToast(`Reset ${n} site exception${n === 1 ? '' : 's'}`);
              }}
            />
            <ListRow
              icon={<Trash2 className="h-4.5 w-4.5" />}
              title="Clear browsing data"
              subtitle="History, site overrides, downloads, tabs"
              danger
              onClick={() => setClearOpen(true)}
            />
          </div>

          <SectionLabel>Media</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              title="Background playback"
              subtitle="Allow audio playback while switching tabs"
              trailing={<BoltSwitch checked={prefs.bgPlay} onChange={(v) => updatePrefs({ bgPlay: v })} />}
            />
            <ListRow
              title="Silence skipper"
              subtitle={`Relative ${prefs.skipFactor}x · attack ${prefs.skipAttack}ms · min ${prefs.skipMinSilence}ms`}
              trailing={<BoltSwitch checked={prefs.mediaSkip} onChange={(v) => updatePrefs({ mediaSkip: v })} />}
            />
          </div>

          <SectionLabel>Advanced</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                Global user agent
              </div>
              <select
                value={prefs.uaIndex}
                onChange={(e) => updatePrefs({ uaIndex: Number(e.target.value) })}
                className="bolt-surface2 px-3 py-1.5 text-sm outline-none"
                style={{ color: 'var(--bolt-text)' }}
              >
                {UA_PRESETS.map((ua, idx) => (
                  <option key={ua.name} value={idx}>
                    {ua.name}
                  </option>
                ))}
              </select>
            </div>
            <ListRow title="Saved sessions" chevron onClick={() => setScreen('sessions')} />
            <ListRow title="Address profiles" chevron onClick={() => setScreen('profiles')} />
            <ListRow title="Per-site dark overrides" chevron onClick={() => setScreen('site_dark')} />
            <ListRow title="Home wallpaper" chevron onClick={() => setScreen('wallpaper')} />
            <ListRow title="Long-press toolbar buttons" chevron onClick={() => setScreen('quick_actions')} />
            <ListRow title="Customize quick settings" chevron onClick={() => setScreen('quick_tiles')} />
            <ListRow title="DevTools" chevron onClick={() => setScreen('devtools')} />
            <ListRow title="Filter lists" chevron onClick={() => setScreen('filters')} />
            <ListRow title="Userscripts" chevron onClick={() => setScreen('userscripts')} />
            <ListRow title="Custom engines & !bangs" chevron onClick={() => setScreen('engines')} />
          </div>
        </div>
      </div>

      <ModalSheet open={clearOpen} title="Clear browsing data" onClose={() => setClearOpen(false)}>
        <div className="space-y-3">
          {(
            [
              ['history', 'History'],
              ['sites', 'Per-site settings & exceptions'],
              ['downloads', 'Downloads list'],
              ['tabs', 'All open tabs & groups'],
              ['vault', 'Encrypted password vault'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between py-1">
              <span className="text-sm" style={{ color: 'var(--bolt-text)' }}>
                {label}
              </span>
              <BoltSwitch
                checked={wipe[key]}
                onChange={(v) => setWipe((prev) => ({ ...prev, [key]: v }))}
              />
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setClearOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                clearBrowsingData(wipe);
                setClearOpen(false);
              }}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--bolt-danger)' }}
            >
              Clear selected
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}

export function AboutView() {
  const { prefs, goBackScreen, setDashOpen, showToast } = useBolt();
  const [checkText, setCheckText] = useState('Compares against the latest release on the public mirror.');
  const [checking, setChecking] = useState(false);
  const eggTaps = useRef(0);
  const eggLast = useRef(0);

  const handleVersionTap = () => {
    const now = Date.now();
    if (now - eggLast.current > 4000) eggTaps.current = 0;
    eggLast.current = now;
    eggTaps.current++;
    if (eggTaps.current >= 7) {
      eggTaps.current = 0;
      showToast('You found it!');
      setDashOpen(true);
    } else if (eggTaps.current >= 3) {
      const left = 7 - eggTaps.current;
      showToast(`Keep tapping — ${left} more…`);
    }
  };

  const checkUpdates = async () => {
    if (checking) return;
    setChecking(true);
    setCheckText('Checking…');
    try {
      const res = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();
      const tag = String(data.tag_name || '');
      if (isNewerVersion(tagParts(tag), tagParts(BOLT_VERSION))) {
        setCheckText(`Update available: ${tag}`);
        showToast(`Update available: ${tag}`);
      } else {
        setCheckText('Bolt is up to date.');
        showToast('Bolt is up to date');
      }
    } catch {
      setCheckText('Could not check right now — try again later.');
      showToast('Could not check — try again later');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="About Bolt" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ListRow
              icon={<BoltAppIcon iconId={prefs.appIcon} className="h-8 w-8" />}
              title="Bolt"
              subtitle="A fast, private browser — no trackers, no bloat."
              value={`${BOLT_VERSION} (${BOLT_BUILD})`}
              onClick={handleVersionTap}
            />
            <ListRow
              icon={<Globe className="h-4.5 w-4.5" />}
              title="Engine"
              value="Browser Runtime"
            />
            <ListRow
              icon={<RotateCw className={`h-4.5 w-4.5 ${checking ? 'animate-spin' : ''}`} />}
              title="Check for updates"
              subtitle={checkText}
              onClick={checkUpdates}
            />
            <ListRow
              icon={<Download className="h-4.5 w-4.5" />}
              title="Public releases"
              subtitle="github.com/arfan1210/bolt-browser-releases"
              onClick={() => {
                navigator.clipboard?.writeText(RELEASES_PAGE).catch(() => {});
                showToast('Releases URL copied');
              }}
            />
          </div>

          <SectionLabel>Recent updates</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            {CHANGELOG_ENTRIES.map((entry) => (
              <div key={entry.version} className="px-4 py-3.5">
                <div className="font-mono text-xs font-semibold" style={{ color: 'var(--bolt-accent)' }}>
                  v{entry.version}
                </div>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--bolt-text-dim)' }}>
                  {entry.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
