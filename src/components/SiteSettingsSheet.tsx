import { useState } from 'react';
import {
  Cookie,
  Eraser,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  Shield,
  ShieldOff,
  Sparkles,
  Code2,
  Ban,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BoltSwitch, ModalSheet } from './BoltUI';
import { baseDomain, hostOf } from '../lib/themes';

export function SiteSettingsSheet() {
  const {
    siteSheetOpen,
    setSiteSheetOpen,
    activeTab,
    prefs,
    getSiteOverride,
    setSiteOverride,
    addSiteZap,
    resetSite,
    showToast,
  } = useBolt();

  const [zapInput, setZapInput] = useState('');
  const host = hostOf(activeTab.url);
  const base = baseDomain(host);

  if (!siteSheetOpen) return null;

  const isInternal = !host || activeTab.url.startsWith('bolt:');
  const adblockOn = getSiteOverride(host, 'adblock', prefs.adblock) ?? prefs.adblock;
  const cleanOn = getSiteOverride(host, 'clean', prefs.cleanTrackers) ?? prefs.cleanTrackers;
  const desktopOn = getSiteOverride(host, 'desktop', false) ?? false;
  const blockJs = getSiteOverride(host, 'blockJs', false) ?? false;
  const blockCookies = getSiteOverride(host, 'blockCookies', false) ?? false;
  const disableScripts = getSiteOverride(host, 'disableUserscripts', false) ?? false;
  const darkOn = getSiteOverride(host, 'dark', prefs.webDark) ?? prefs.webDark;
  const zoom = getSiteOverride(host, 'zoom', prefs.fontSize) ?? prefs.fontSize;
  const zaps = getSiteOverride(host, 'zaps', []) || [];

  return (
    <ModalSheet open={siteSheetOpen} title={isInternal ? 'Site settings' : host} onClose={() => setSiteSheetOpen(false)}>
      {isInternal ? (
        <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
          Open any web page to configure per-site privacy, blocking, desktop viewport, dark mode, and zoom rules.
        </p>
      ) : (
        <div className="space-y-4">
          {/* Exact wip/v1437 HTTPS/HTTP security badge header */}
          <div className="flex items-center gap-2 px-1">
            <Shield
              className="h-4.5 w-4.5 shrink-0"
              style={{ color: activeTab.url.startsWith('https') ? '#10B981' : '#F59E0B' }}
            />
            <span
              className="text-xs font-semibold"
              style={{ color: activeTab.url.startsWith('https') ? '#10B981' : '#F59E0B' }}
            >
              {activeTab.url.startsWith('https') ? 'https' : 'http'}
            </span>
            <span className="truncate font-mono text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
              {host}
              {base && base !== host ? ` · ${base}` : ''}
            </span>
          </div>

          {/* Horizontal action card tier (exact showSiteSettings: Filters, Boost, Wipe, Reset) */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                const input = document.getElementById('bolt-site-zap-input');
                input?.focus();
              }}
              className="bolt-zen-tile flex flex-col items-center justify-center gap-1.5 py-3 text-xs font-medium"
              style={{ color: 'var(--bolt-text)' }}
            >
              <Sparkles className="h-4.5 w-4.5" style={{ color: 'var(--bolt-accent)' }} />
              Filters
            </button>
            <button
              type="button"
              onClick={() => {
                resetSite(host);
                showToast('Site settings reset');
              }}
              className="bolt-zen-tile flex flex-col items-center justify-center gap-1.5 py-3 text-xs font-medium"
              style={{ color: 'var(--bolt-text)' }}
            >
              <RotateCcw className="h-4.5 w-4.5" style={{ color: 'var(--bolt-accent)' }} />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                resetSite(host);
                showToast('Site data, cookies and storage wiped');
              }}
              className="bolt-zen-tile flex flex-col items-center justify-center gap-1.5 py-3 text-xs font-medium"
              style={{ color: 'var(--bolt-danger)' }}
            >
              <Eraser className="h-4.5 w-4.5" />
              Wipe
            </button>
          </div>

          <div className="divide-y rounded-xl border" style={{ borderColor: 'var(--bolt-outline)' }}>
            <ToggleItem
              icon={adblockOn ? <Shield className="h-4.5 w-4.5" /> : <ShieldOff className="h-4.5 w-4.5" />}
              label="Block ads & trackers"
              checked={adblockOn}
              onChange={(v) => setSiteOverride(host, 'adblock', v)}
            />
            <ToggleItem
              icon={<Sparkles className="h-4.5 w-4.5" />}
              label="Clean tracking parameters"
              checked={cleanOn}
              onChange={(v) => setSiteOverride(host, 'clean', v)}
            />
            <ToggleItem
              icon={<Monitor className="h-4.5 w-4.5" />}
              label="Desktop site (1280px)"
              checked={desktopOn}
              onChange={(v) => setSiteOverride(host, 'desktop', v)}
            />
            <ToggleItem
              icon={<Moon className="h-4.5 w-4.5" />}
              label="Darken website"
              checked={darkOn}
              onChange={(v) => setSiteOverride(host, 'dark', v)}
            />
            <ToggleItem
              icon={<Ban className="h-4.5 w-4.5" />}
              label="Block JavaScript"
              checked={blockJs}
              onChange={(v) => setSiteOverride(host, 'blockJs', v)}
            />
            <ToggleItem
              icon={<Cookie className="h-4.5 w-4.5" />}
              label="Block cookies"
              checked={blockCookies}
              onChange={(v) => setSiteOverride(host, 'blockCookies', v)}
            />
            <ToggleItem
              icon={<Code2 className="h-4.5 w-4.5" />}
              label="Disable userscripts"
              checked={disableScripts}
              onChange={(v) => setSiteOverride(host, 'disableUserscripts', v)}
            />
          </div>

          {/* Per-site text zoom */}
          <div className="bolt-surface2 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-medium">
              <span style={{ color: 'var(--bolt-text)' }}>Page zoom / font size</span>
              <span className="font-mono tabular-nums" style={{ color: 'var(--bolt-accent)' }}>
                {zoom}%
              </span>
            </div>
            <input
              type="range"
              min={75}
              max={150}
              step={5}
              value={zoom}
              onChange={(e) => setSiteOverride(host, 'zoom', Number(e.target.value))}
              className="w-full accent-[var(--bolt-accent)]"
            />
          </div>

          {/* Element zaps */}
          <div className="space-y-2">
            <div className="text-xs font-semibold" style={{ color: 'var(--bolt-text)' }}>
              Hidden element selectors (zaps)
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!zapInput.trim()) return;
                addSiteZap(host, zapInput);
                setZapInput('');
                showToast('Element rule added');
              }}
              className="flex gap-2"
            >
              <input
                id="bolt-site-zap-input"
                type="text"
                value={zapInput}
                onChange={(e) => setZapInput(e.target.value)}
                placeholder=".cookie-banner, #popup"
                className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2 font-mono text-xs outline-none"
                style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
              />
              <button
                type="submit"
                className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
            {zaps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 text-xs font-mono" style={{ color: 'var(--bolt-text-dim)' }}>
                {zaps.map((z, i) => (
                  <span key={`${z}-${i}`} className="bolt-surface2 px-2 py-1">
                    {z}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                resetSite(host);
                showToast('Site settings reset');
              }}
              className="bolt-btn-ghost flex flex-1 items-center justify-center gap-2 border py-2.5 text-sm font-medium"
              style={{ borderColor: 'var(--bolt-outline)' }}
            >
              <RotateCcw className="h-4 w-4" /> Reset site
            </button>
            <button
              type="button"
              onClick={() => {
                resetSite(host);
                showToast('Site data, cookies and storage wiped');
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
              style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: 'var(--bolt-danger)' }}
            >
              <Eraser className="h-4 w-4" /> Clear data
            </button>
          </div>
        </div>
      )}
    </ModalSheet>
  );
}

function ToggleItem({
  icon,
  label,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
      style={{ color: 'var(--bolt-text)' }}
    >
      <div className="flex items-center gap-3">
        <span style={{ color: 'var(--bolt-tint)' }}>{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <BoltSwitch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
