import { useMemo, useState } from 'react';
import { Copy, Play, Trash2 } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { MOTION_LABELS, hostOf, skinById } from '../lib/themes';
import { UA_PRESETS } from '../lib/engines';
import { getInstantAnswer } from '../lib/instantAnswers';
import { ScreenHeader } from './BoltUI';

type DevTab = 'console' | 'network' | 'elements' | 'page';

export function DevToolsView() {
  const {
    prefs,
    activeTab,
    devConsole,
    devNetwork,
    logDevConsole,
    clearDevLogs,
    goBackScreen,
    showToast,
    getSiteOverride,
  } = useBolt();

  const [tab, setTab] = useState<DevTab>('console');
  const [conFilter, setConFilter] = useState<'all' | 'error' | 'warn'>('all');
  const [netBlockedOnly, setNetBlockedOnly] = useState(false);
  const [expr, setExpr] = useState('');

  const filteredConsole = useMemo(() => {
    if (conFilter === 'all') return devConsole;
    return devConsole.filter((e) => e.level === conFilter);
  }, [devConsole, conFilter]);

  const filteredNetwork = useMemo(() => {
    if (!netBlockedOnly) return devNetwork;
    return devNetwork.filter((e) => e.verdict === 'block');
  }, [devNetwork, netBlockedOnly]);

  const handleEval = (e: React.FormEvent) => {
    e.preventDefault();
    const input = expr.trim();
    if (!input) return;
    logDevConsole('log', `> ${input}`, 'eval');
    try {
      const instant = getInstantAnswer(input);
      if (instant) {
        logDevConsole('log', `← ${instant}`, 'eval');
      } else if (input === '$0') {
        logDevConsole('log', `← <tab url="${activeTab.url}" title="${activeTab.title}" />`, 'eval');
      } else if (input === 'location.href') {
        logDevConsole('log', `← "${activeTab.url}"`, 'eval');
      } else if (input === 'navigator.userAgent') {
        logDevConsole('log', `← "${UA_PRESETS[prefs.uaIndex]?.value || navigator.userAgent}"`, 'eval');
      } else {
        logDevConsole('log', `← Evaluated locally: ${activeTab.title} (${hostOf(activeTab.url) || 'home'})`, 'eval');
      }
    } catch (err) {
      logDevConsole('error', String(err), 'eval');
    }
    setExpr('');
  };

  const host = hostOf(activeTab.url);
  const isHome = activeTab.url === 'bolt:home';
  const skin = skinById(prefs.skin);
  const darkSite = !isHome && (getSiteOverride(host, 'dark', prefs.webDark) ?? prefs.webDark);
  const desktopSite = !isHome && (getSiteOverride(host, 'desktop', false) ?? false);
  const adblockSite = !isHome && (getSiteOverride(host, 'adblock', prefs.adblock) ?? prefs.adblock);

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="DevTools"
        onBack={goBackScreen}
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const text = devConsole.map((e) => `[${e.level}] ${e.source}: ${e.message}`).join('\n');
                navigator.clipboard?.writeText(text).catch(() => {});
                showToast('Console copied');
              }}
              aria-label="Copy log"
              className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearDevLogs();
                showToast('DevTools cleared');
              }}
              aria-label="Clear logs"
              className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        }
      />

      {/* 4-tab bar mirroring DevToolsActivity */}
      <div
        className="grid shrink-0 grid-cols-4 border-b px-2 pt-2"
        style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-surface)' }}
      >
        {(
          [
            ['console', `Console (${devConsole.length})`],
            ['network', `Network (${devNetwork.length})`],
            ['elements', 'Elements'],
            ['page', 'Page'],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="truncate border-b-2 px-1 py-2.5 text-xs font-semibold transition-colors"
              style={{
                borderColor: active ? 'var(--bolt-accent)' : 'transparent',
                color: active ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          {tab === 'console' && (
            <>
              <div className="flex items-center gap-2">
                {(['all', 'error', 'warn'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setConFilter(lvl)}
                    className="rounded-full border px-3 py-1 text-xs font-medium capitalize"
                    style={{
                      backgroundColor: conFilter === lvl ? 'var(--bolt-accent-soft)' : 'var(--bolt-surface)',
                      borderColor: conFilter === lvl ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                      color: conFilter === lvl ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="bolt-surface divide-y overflow-hidden font-mono text-xs" style={{ borderColor: 'var(--bolt-outline)' }}>
                {filteredConsole.length === 0 ? (
                  <div className="p-6 text-center" style={{ color: 'var(--bolt-text-dim)' }}>
                    No console entries yet. Navigate or run an expression below.
                  </div>
                ) : (
                  filteredConsole.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-2.5 px-3.5 py-2.5">
                      <span
                        className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                        style={{
                          backgroundColor:
                            entry.level === 'error'
                              ? 'rgba(239,68,68,0.14)'
                              : entry.level === 'warn'
                                ? 'rgba(245,158,11,0.16)'
                                : 'var(--bolt-surface2)',
                          color:
                            entry.level === 'error'
                              ? 'var(--bolt-danger)'
                              : entry.level === 'warn'
                                ? '#D97706'
                                : 'var(--bolt-text-dim)',
                        }}
                      >
                        {entry.level}
                      </span>
                      <span className="min-w-0 flex-1 break-all" style={{ color: 'var(--bolt-text)' }}>
                        {entry.message}
                      </span>
                      <span className="shrink-0 text-[10px]" style={{ color: 'var(--bolt-text-dim)' }}>
                        {entry.source}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleEval} className="bolt-surface flex items-center gap-2 px-3 py-2">
                <span className="font-mono text-xs font-semibold" style={{ color: 'var(--bolt-accent)' }}>
                  &gt;
                </span>
                <input
                  type="text"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  placeholder="Try $0, location.href, navigator.userAgent, or 24*7"
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none"
                  style={{ color: 'var(--bolt-text)' }}
                />
                <button
                  type="submit"
                  className="bolt-btn-accent flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-medium"
                >
                  <Play className="h-3 w-3" /> Run
                </button>
              </form>
            </>
          )}

          {tab === 'network' && (
            <>
              <div className="flex items-center gap-2">
                {[
                  { label: 'All', value: false },
                  { label: 'Blocked only', value: true },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setNetBlockedOnly(opt.value)}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: netBlockedOnly === opt.value ? 'var(--bolt-accent-soft)' : 'var(--bolt-surface)',
                      borderColor: netBlockedOnly === opt.value ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                      color: netBlockedOnly === opt.value ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="bolt-surface divide-y overflow-hidden font-mono text-xs" style={{ borderColor: 'var(--bolt-outline)' }}>
                {filteredNetwork.length === 0 ? (
                  <div className="p-6 text-center" style={{ color: 'var(--bolt-text-dim)' }}>
                    No navigation events logged in this session yet.
                  </div>
                ) : (
                  filteredNetwork.map((req) => (
                    <div key={req.id} className="space-y-1 px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold" style={{ color: 'var(--bolt-text)' }}>
                          {req.host}
                        </span>
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                          style={{
                            backgroundColor: req.verdict === 'block' ? 'rgba(239,68,68,0.14)' : 'var(--bolt-accent-soft)',
                            color: req.verdict === 'block' ? 'var(--bolt-danger)' : 'var(--bolt-accent)',
                          }}
                        >
                          {req.verdict}
                        </span>
                      </div>
                      <div className="truncate text-[11px]" style={{ color: 'var(--bolt-text-dim)' }}>
                        {req.url}
                      </div>
                      {req.rule && (
                        <div className="text-[11px]" style={{ color: 'var(--bolt-danger)' }}>
                          Rule: {req.rule}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'elements' && (
            <div className="bolt-surface space-y-3 p-4 font-mono text-xs">
              <div style={{ color: 'var(--bolt-accent)' }}>$0 · Active tab node</div>
              <pre
                className="overflow-x-auto rounded-xl p-3 leading-relaxed"
                style={{ backgroundColor: 'var(--bolt-surface2)', color: 'var(--bolt-text)' }}
              >
{`<bolt-tab id="${activeTab.id.slice(0, 8)}"
  incognito="${activeTab.incognito}"
  reader-mode="${activeTab.readerMode}"
  desktop="${desktopSite}"
  dark="${darkSite}"
  adblock="${adblockSite}">
  <title>${activeTab.title}</title>
  <url>${activeTab.url}</url>
</bolt-tab>`}
              </pre>
              <p className="font-sans text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                Cross-origin iframe internals are isolated by browser security; per-site rules and cosmetic zaps are managed in Site settings.
              </p>
            </div>
          )}

          {tab === 'page' && (
            <div className="bolt-surface divide-y overflow-hidden text-sm" style={{ borderColor: 'var(--bolt-outline)' }}>
              {[
                ['Title', activeTab.title],
                ['URL', activeTab.url],
                ['Host', host || 'bolt:home'],
                ['Mode', activeTab.incognito ? 'Incognito' : 'Normal'],
                ['Skin', `${skin.name} (id ${skin.id})`],
                ['Animation speed', MOTION_LABELS[prefs.animSpeed]],
                ['Adaptive glass', prefs.glassAdapt ? 'On' : 'Off'],
                ['User agent', UA_PRESETS[prefs.uaIndex]?.name || 'Default'],
                ['Site dark', darkSite ? 'On' : 'Off'],
                ['Site adblock', adblockSite ? 'On' : 'Off'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-3">
                  <span className="shrink-0 text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
                    {k}
                  </span>
                  <span className="truncate font-mono text-xs" style={{ color: 'var(--bolt-text)' }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
