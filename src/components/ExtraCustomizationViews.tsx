import { useRef, useState } from 'react';
import { Copy, History, Image as ImageIcon, Moon, Plus, RotateCcw, Sparkles, Trash2, Upload, User } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BUILTIN_WALLPAPERS, iconWallpaperId, wallpaperDataCss } from '../lib/wallpapers';
import { WallpaperId } from '../types/bolt';
import { BoltSwitch, EmptyState, ModalSheet, ScreenHeader, SectionLabel } from './BoltUI';
import { formatRelativeTime } from '../lib/themes';

export function WallpaperView() {
  const { prefs, isDark, updatePrefs, goBackScreen, showToast } = useBolt();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const previewCss = wallpaperDataCss(prefs.wallpaperId, isDark, prefs.wallpaperCustomUrl);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image must be under 4 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePrefs({ wallpaperId: 'custom', wallpaperCustomUrl: reader.result });
        showToast('Custom wallpaper applied');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Home wallpaper"
        onBack={goBackScreen}
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const match = iconWallpaperId(prefs.appIcon);
                updatePrefs({ wallpaperId: match });
                const label = BUILTIN_WALLPAPERS.find((w) => w.id === match)?.name ?? match;
                showToast(`Matched ${label} wallpaper`);
              }}
              className="bolt-btn-ghost flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
              style={{ color: 'var(--bolt-accent)' }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Match icon
            </button>
            <button
              type="button"
              onClick={() => {
                updatePrefs({ wallpaperDim: 12, wallpaperBlur: 0, wallpaperZoom: 100 });
                showToast('Style reset');
              }}
              className="bolt-btn-ghost flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset style
            </button>
          </div>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 pb-10 pt-4">
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Live preview card */}
          <div
            className="relative h-44 overflow-hidden rounded-[18px] border"
            style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-surface)' }}
          >
            {previewCss ? (
              <div
                className="absolute inset-0 transition-transform"
                style={{
                  backgroundImage: previewCss,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  transform: `scale(${prefs.wallpaperZoom / 100})`,
                  filter: prefs.wallpaperBlur > 0 ? `blur(${(prefs.wallpaperBlur / 100) * 16}px)` : undefined,
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                No wallpaper selected
              </div>
            )}
            {previewCss && (
              <div
                className="absolute inset-0"
                style={{ backgroundColor: `rgba(0,0,0,${(prefs.wallpaperDim / 100).toFixed(2)})` }}
              />
            )}
            <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 p-4">
              <div className="text-xl font-bold tracking-tight" style={{ color: previewCss ? '#FFFFFF' : 'var(--bolt-text)' }}>
                Bolt
              </div>
              <div
                className="w-48 rounded-full border px-4 py-1.5 text-center text-xs"
                style={{
                  backgroundColor: 'var(--bolt-bar)',
                  borderColor: 'var(--bolt-outline)',
                  color: 'var(--bolt-text-dim)',
                }}
              >
                Search or enter address
              </div>
            </div>
          </div>

          <SectionLabel>Icon &amp; theme wallpapers</SectionLabel>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <button
              type="button"
              onClick={() => updatePrefs({ wallpaperId: 'none' })}
              className="bolt-surface flex h-24 flex-col items-center justify-center gap-1 text-xs font-medium"
              style={{
                borderColor: prefs.wallpaperId === 'none' ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                borderWidth: prefs.wallpaperId === 'none' ? 2 : 1,
                color: 'var(--bolt-text-dim)',
              }}
            >
              <span>None</span>
            </button>
            {BUILTIN_WALLPAPERS.filter((wp) => wp.iconId !== undefined).map((wp) => {
              const selected = prefs.wallpaperId === wp.id;
              const useLightText = isDark || Boolean(wp.alwaysLightLabel);
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => updatePrefs({ wallpaperId: wp.id as WallpaperId })}
                  className="relative flex h-24 flex-col items-center justify-end overflow-hidden rounded-2xl border p-1.5 text-xs font-semibold"
                  style={{
                    backgroundImage: wallpaperDataCss(wp.id, isDark),
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    borderColor: selected ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                    borderWidth: selected ? 2 : 1,
                    color: useLightText ? '#FFFFFF' : '#1A1A1C',
                  }}
                >
                  {useLightText && (
                    <span
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-9"
                      style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.58), transparent)' }}
                    />
                  )}
                  <span className="relative z-10">{wp.name}</span>
                </button>
              );
            })}
          </div>

          <SectionLabel>Classic wallpapers</SectionLabel>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {BUILTIN_WALLPAPERS.filter((wp) => wp.iconId === undefined).map((wp) => {
              const selected = prefs.wallpaperId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => updatePrefs({ wallpaperId: wp.id as WallpaperId })}
                  className="relative flex h-20 flex-col items-center justify-end overflow-hidden rounded-2xl border p-1.5 text-xs font-semibold"
                  style={{
                    backgroundImage: wallpaperDataCss(wp.id, isDark),
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    borderColor: selected ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                    borderWidth: selected ? 2 : 1,
                    color: isDark ? '#FFFFFF' : '#1A1A1C',
                  }}
                >
                  <span className="relative z-10">{wp.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="bolt-btn-accent flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium"
            >
              <Upload className="h-4 w-4" /> Choose image
            </button>
            {prefs.wallpaperId === 'custom' && (
              <button
                type="button"
                onClick={() => updatePrefs({ wallpaperId: 'none', wallpaperCustomUrl: '' })}
                className="bolt-zen-tile flex items-center gap-2 px-4 py-2.5 text-xs font-medium"
                style={{ color: 'var(--bolt-danger)' }}
              >
                <ImageIcon className="h-4 w-4" /> Remove custom image
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </div>

          <SectionLabel>Adjustments</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            {[
              { label: 'Dim (legibility veil)', key: 'wallpaperDim' as const, min: 0, max: 70, val: prefs.wallpaperDim },
              { label: 'Blur', key: 'wallpaperBlur' as const, min: 0, max: 100, val: prefs.wallpaperBlur },
              { label: 'Crop zoom', key: 'wallpaperZoom' as const, min: 100, max: 250, val: prefs.wallpaperZoom },
            ].map((s) => (
              <div key={s.key} className="px-4 py-3.5 space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span style={{ color: 'var(--bolt-text)' }}>{s.label}</span>
                  <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--bolt-accent)' }}>
                    {s.val}%
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => updatePrefs({ [s.key]: Number(e.target.value) })}
                  className="w-full accent-[var(--bolt-accent)]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SessionsView() {
  const { sessions, saveCurrentSession, restoreSession, deleteSession, tabs, goBackScreen } = useBolt();
  const [name, setName] = useState('');
  const liveCount = tabs.filter((t) => !t.incognito && t.url !== 'bolt:home').length;

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="Saved sessions" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveCurrentSession(name);
              setName('');
            }}
            className="bolt-surface flex items-center gap-2 p-3"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Save ${liveCount} open tab${liveCount === 1 ? '' : 's'} as…`}
              className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
              style={{ color: 'var(--bolt-text)' }}
            />
            <button type="submit" className="bolt-btn-accent flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium">
              <Plus className="h-4 w-4" /> Save
            </button>
          </form>

          {sessions.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="No saved sessions"
              subtitle="Save your current tabs under a name to reopen the whole set later."
            />
          ) : (
            <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                      {s.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                      {s.tabs.length} tab{s.tabs.length === 1 ? '' : 's'} · {formatRelativeTime(s.savedAt)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => restoreSession(s.id)}
                      className="bolt-btn-accent rounded-xl px-3 py-1.5 text-xs font-medium"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSession(s.id)}
                      className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                      style={{ color: 'var(--bolt-danger)' }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProfilesView() {
  const { profiles, addProfile, removeProfile, goBackScreen, showToast } = useBolt();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    label: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postal: '',
    country: '',
  });

  const copyField = (val: string, label: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    showToast(`Copied ${label}`);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Address profiles"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          {profiles.length === 0 ? (
            <EmptyState
              icon={<User className="h-6 w-6" />}
              title="No profiles"
              subtitle="Save a contact or address profile locally for quick copy and form filling."
            />
          ) : (
            profiles.map((p) => (
              <div key={p.id} className="bolt-surface p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                    {p.label || p.fullName || 'Profile'}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeProfile(p.id)}
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                    style={{ color: 'var(--bolt-danger)' }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['Name', p.fullName],
                    ['Email', p.email],
                    ['Phone', p.phone],
                    ['Address', [p.address, p.city, p.postal, p.country].filter(Boolean).join(', ')],
                  ]
                    .filter(([, v]) => Boolean(v))
                    .map(([k, v]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => copyField(v, k)}
                        className="bolt-surface2 flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                        style={{ color: 'var(--bolt-text)' }}
                      >
                        <Copy className="h-3 w-3" style={{ color: 'var(--bolt-accent)' }} />
                        <span>{v}</span>
                      </button>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ModalSheet open={open} title="Add profile" onClose={() => setOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addProfile(form);
            setForm({ label: '', fullName: '', email: '', phone: '', address: '', city: '', postal: '', country: '' });
            setOpen(false);
          }}
          className="space-y-2.5"
        >
          {(
            [
              ['label', 'Profile name (e.g. Home)'],
              ['fullName', 'Full name'],
              ['email', 'Email'],
              ['phone', 'Phone'],
              ['address', 'Street address'],
              ['city', 'City'],
              ['postal', 'Postal code'],
              ['country', 'Country'],
            ] as const
          ).map(([k, ph]) => (
            <input
              key={k}
              type="text"
              value={form[k]}
              onChange={(e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))}
              placeholder={ph}
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Save profile
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}

export function SiteDarkView() {
  const { sites, setSiteOverride, resetAllSiteKey, goBackScreen, showToast } = useBolt();
  const darkEntries = Object.entries(sites).filter(([, o]) => typeof o.dark === 'boolean');

  const bulkSet = (val: boolean) => {
    for (const [domain] of darkEntries) {
      setSiteOverride(domain, 'dark', val);
    }
    showToast(`Turned all ${darkEntries.length} site override${darkEntries.length === 1 ? '' : 's'} ${val ? 'ON' : 'OFF'}`);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Per-site dark overrides"
        onBack={goBackScreen}
        actions={
          darkEntries.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                const n = resetAllSiteKey('dark');
                showToast(`Reset ${n} site dark override${n === 1 ? '' : 's'}`);
              }}
              aria-label="Reset all"
              className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
              style={{ color: 'var(--bolt-danger)' }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : undefined
        }
      />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          {darkEntries.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => bulkSet(true)}
                className="bolt-zen-tile h-10 text-xs font-semibold"
                style={{ color: 'var(--bolt-text)' }}
              >
                Turn all ON
              </button>
              <button
                type="button"
                onClick={() => bulkSet(false)}
                className="bolt-zen-tile h-10 text-xs font-semibold"
                style={{ color: 'var(--bolt-text)' }}
              >
                Turn all OFF
              </button>
            </div>
          )}

          {darkEntries.length === 0 ? (
            <EmptyState
              icon={<Moon className="h-6 w-6" />}
              title="No per-site dark overrides"
              subtitle="Toggle dark mode for a specific site from Site settings to manage it here."
            />
          ) : (
            <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
              {darkEntries.map(([domain, override]) => (
                <div key={domain} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="truncate font-mono text-sm" style={{ color: 'var(--bolt-text)' }}>
                    {domain}
                  </span>
                  <BoltSwitch
                    checked={Boolean(override.dark)}
                    onChange={(v) => setSiteOverride(domain, 'dark', v)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const LP_BUTTONS = [
  { key: 'back', label: 'Back button' },
  { key: 'forward', label: 'Forward button' },
  { key: 'home', label: 'Home button' },
  { key: 'tabs', label: 'Tabs counter' },
  { key: 'overflow', label: 'More (3-dot) button' },
  { key: 'bars', label: 'Quick Settings (3-bar) button' },
] as const;

const LP_OPTIONS = [
  { id: 'none', label: 'None' },
  { id: 'history', label: 'History' },
  { id: 'new_tab', label: 'New tab' },
  { id: 'close_tab', label: 'Close tab' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'tabs', label: 'Tab board' },
  { id: 'find', label: 'Find in page' },
  { id: 'reader', label: 'Reader mode' },
  { id: 'night', label: 'Toggle Night screen' },
  { id: 'fullscreen', label: 'Toggle Fullscreen' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'devtools', label: 'DevTools' },
] as const;

export function QuickActionsView() {
  const { prefs, updatePrefs, goBackScreen } = useBolt();

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="Long-press toolbar buttons" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          <p className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
            Choose what happens when you hold each toolbar button.
          </p>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            {LP_BUTTONS.map((btn) => (
              <div key={btn.key} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                  {btn.label}
                </span>
                <select
                  value={prefs.longPress?.[btn.key] || 'none'}
                  onChange={(e) =>
                    updatePrefs({
                      longPress: { ...(prefs.longPress || {}), [btn.key]: e.target.value },
                    })
                  }
                  className="bolt-surface2 px-3 py-1.5 text-sm outline-none"
                  style={{ color: 'var(--bolt-text)' }}
                >
                  {LP_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
