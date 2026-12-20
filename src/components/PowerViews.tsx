import { useMemo, useState } from 'react';
import { Code2, Plus, Search, Shield, Trash2, Zap } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BoltSwitch, EmptyState, ModalSheet, ScreenHeader, SectionLabel } from './BoltUI';
import {
  collectActiveRulesText,
  FILTER_TIERS,
  parseFilterLines,
  testUrlAgainstRules,
} from '../lib/filterEngine';
import { parseUserscript, scriptMatchesUrl } from '../lib/userscripts';

export function FilterListsView() {
  const { prefs, updatePrefs, customLists, addCustomList, toggleCustomList, removeCustomList, goBackScreen } = useBolt();
  const [testUrl, setTestUrl] = useState('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  const [addOpen, setAddOpen] = useState(false);
  const [listName, setListName] = useState('');
  const [listRules, setListRules] = useState('');

  const parsedRules = useMemo(() => {
    const combined = collectActiveRulesText({
      customRules: prefs.customRules,
      listPeterlowe: prefs.listPeterlowe,
      listEasylist: prefs.listEasylist,
      listEasyprivacy: prefs.listEasyprivacy,
      filterTiers: prefs.filterTiers,
      customListRules: customLists.filter((l) => l.enabled).map((l) => l.rules),
    });
    return parseFilterLines(combined);
  }, [prefs.customRules, prefs.listPeterlowe, prefs.listEasylist, prefs.listEasyprivacy, prefs.filterTiers, customLists]);

  const toggleTier = (key: string, next: boolean) => {
    updatePrefs({ filterTiers: { ...prefs.filterTiers, [key]: next } });
  };

  const bundledTiers = FILTER_TIERS.filter((t) => t.group === 'bundled');
  const catalogTiers = FILTER_TIERS.filter((t) => t.group === 'catalog');

  const testResult = useMemo(() => testUrlAgainstRules(testUrl, parsedRules), [testUrl, parsedRules]);

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Filter lists"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> Add list
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="bolt-surface divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                  Block ads & trackers (master)
                </div>
                <div className="text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                  {parsedRules.length} active rules loaded
                </div>
              </div>
              <BoltSwitch checked={prefs.adblock} onChange={(v) => updatePrefs({ adblock: v })} />
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                  Peter Lowe&apos;s list (offline floor)
                </div>
                <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  Lightweight built-in ad &amp; tracking server floor
                </div>
              </div>
              <BoltSwitch checked={prefs.listPeterlowe} onChange={(v) => updatePrefs({ listPeterlowe: v })} />
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                  EasyList
                </div>
                <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  Core ad &amp; cosmetic blocking rules
                </div>
              </div>
              <BoltSwitch checked={prefs.listEasylist} onChange={(v) => updatePrefs({ listEasylist: v })} />
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                  EasyPrivacy
                </div>
                <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  Analytics, pixels, and hidden trackers
                </div>
              </div>
              <BoltSwitch checked={prefs.listEasyprivacy} onChange={(v) => updatePrefs({ listEasyprivacy: v })} />
            </div>
            {bundledTiers.map((tier) => (
              <div key={tier.key} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {tier.name}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                    {tier.description}
                  </div>
                </div>
                <BoltSwitch
                  checked={Boolean(prefs.filterTiers?.[tier.key])}
                  onChange={(v) => toggleTier(tier.key, v)}
                />
              </div>
            ))}
            {customLists.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {l.name}
                  </div>
                  <div className="text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                    {parseFilterLines(l.rules).length} rules
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <BoltSwitch checked={l.enabled} onChange={() => toggleCustomList(l.id)} />
                  <button
                    type="button"
                    onClick={() => removeCustomList(l.id)}
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                    style={{ color: 'var(--bolt-danger)' }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <SectionLabel>Opt-in power catalog</SectionLabel>
          <div className="bolt-surface divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {catalogTiers.map((tier) => (
              <div key={tier.key} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {tier.name}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                    {tier.description}
                  </div>
                </div>
                <BoltSwitch
                  checked={Boolean(prefs.filterTiers?.[tier.key])}
                  onChange={(v) => toggleTier(tier.key, v)}
                />
              </div>
            ))}
          </div>

          <SectionLabel>Live URL rule tester</SectionLabel>
          <div className="bolt-surface p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
              <input
                type="text"
                value={testUrl}
                onChange={(e) => setTestUrl(e.target.value)}
                className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none"
                style={{ color: 'var(--bolt-text)' }}
              />
            </div>
            <div
              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: testResult.blocked ? 'rgba(239,68,68,0.12)' : 'var(--bolt-accent-soft)',
                color: testResult.blocked ? 'var(--bolt-danger)' : 'var(--bolt-accent)',
              }}
            >
              <span>{testResult.blocked ? 'Blocked' : 'Allowed'}</span>
              <span className="font-mono">{testResult.matchedRule || 'No rule matched'}</span>
            </div>
          </div>

          <SectionLabel>Custom rules</SectionLabel>
          <textarea
            rows={5}
            value={prefs.customRules}
            onChange={(e) => updatePrefs({ customRules: e.target.value })}
            placeholder={'||example-ads.com^\n@@||trusted.example.com^\n##.annoying-banner'}
            className="bolt-surface w-full p-3.5 font-mono text-xs outline-none"
            style={{ color: 'var(--bolt-text)' }}
          />
        </div>
      </div>

      <ModalSheet open={addOpen} title="Add custom filter list" onClose={() => setAddOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!listName.trim() || !listRules.trim()) return;
            addCustomList(listName, '', listRules);
            setListName('');
            setListRules('');
            setAddOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            placeholder="List name"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <textarea
            rows={6}
            required
            value={listRules}
            onChange={(e) => setListRules(e.target.value)}
            placeholder="Paste EasyList-syntax rules…"
            className="w-full rounded-xl border bg-transparent p-3 font-mono text-xs outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Add list
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}

const SCRIPT_TEMPLATE = `// ==UserScript==
// @name         Example Cleaner
// @namespace    https://bolt.local
// @version      1.0
// @description  Hide clutter banners on example.com
// @match        https://*.example.com/*
// @run-at       document-idle
// @grant        GM_addStyle
// ==/UserScript==

GM_addStyle('.promo-banner { display: none !important; }');`;

export function UserscriptsView() {
  const { prefs, updatePrefs, userscripts, addUserscript, updateUserscript, removeUserscript, goBackScreen } = useBolt();
  const [addOpen, setAddOpen] = useState(false);
  const [code, setCode] = useState(SCRIPT_TEMPLATE);
  const [testUrl, setTestUrl] = useState('https://www.example.com/article');

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Userscripts"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> New script
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="bolt-surface flex items-center justify-between px-4 py-3">
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                Userscripts enabled
              </div>
              <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                Tampermonkey-compatible metadata parser & @match engine
              </div>
            </div>
            <BoltSwitch checked={prefs.scriptsEnabled} onChange={(v) => updatePrefs({ scriptsEnabled: v })} />
          </div>

          <div className="bolt-surface2 flex items-center gap-2 px-3 py-2">
            <span className="text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
              Test URL:
            </span>
            <input
              type="text"
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none"
              style={{ color: 'var(--bolt-text)' }}
            />
          </div>

          {userscripts.length === 0 ? (
            <EmptyState
              icon={<Code2 className="h-6 w-6" />}
              title="No userscripts"
              subtitle="Install or create a .user.js script with ==UserScript== headers."
            />
          ) : (
            <div className="space-y-2.5">
              {userscripts.map((s) => {
                const hits = scriptMatchesUrl(s, testUrl);
                return (
                  <div key={s.id} className="bolt-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                          {s.name} <span className="font-mono text-xs font-normal" style={{ color: 'var(--bolt-text-dim)' }}>v{s.version}</span>
                        </div>
                        {s.description && (
                          <p className="mt-0.5 text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                            {s.description}
                          </p>
                        )}
                        <div className="mt-1.5 text-[11px] font-mono" style={{ color: 'var(--bolt-text-dim)' }}>
                          {s.runAt} · {s.matches.join(', ') || 'no @match'} ·{' '}
                          <span style={{ color: hits ? 'var(--bolt-accent)' : undefined }}>
                            {hits ? 'matches test URL' : 'no match'}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <BoltSwitch
                          checked={s.enabled}
                          onChange={(v) => updateUserscript(s.id, { enabled: v })}
                        />
                        <button
                          type="button"
                          onClick={() => removeUserscript(s.id)}
                          className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                          style={{ color: 'var(--bolt-danger)' }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ModalSheet open={addOpen} title="Install userscript" onClose={() => setAddOpen(false)}>
        <div className="space-y-3">
          <textarea
            rows={11}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-xl border bg-transparent p-3 font-mono text-xs outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                addUserscript(parseUserscript(code));
                setAddOpen(false);
              }}
              className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium"
            >
              Install
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}

export function EnginesView() {
  const { customEngines, addCustomEngine, removeCustomEngine, goBackScreen, showToast } = useBolt();
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [bang, setBang] = useState('');
  const [err, setErr] = useState('');

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Custom engines & !bangs"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-2">
          <p className="mb-3 text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
            Type <span className="font-mono">!w cats</span> or <span className="font-mono">!gh react</span> in the omnibox to jump straight to that engine.
          </p>
          <div className="bolt-surface divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {customEngines.map((e, idx) => (
              <div key={`${e.name}-${e.bang}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold"
                    style={{ backgroundColor: 'var(--bolt-accent-soft)', color: 'var(--bolt-accent)' }}
                  >
                    !{e.bang || '?'}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                      {e.name}
                    </div>
                    <div className="truncate font-mono text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                      {e.url}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    removeCustomEngine(idx);
                    showToast('Engine removed');
                  }}
                  className="bolt-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center"
                  style={{ color: 'var(--bolt-danger)' }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ModalSheet open={addOpen} title="Add custom engine" onClose={() => setAddOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = addCustomEngine(name, url, bang);
            if (res) {
              setErr(res);
              return;
            }
            setName('');
            setUrl('');
            setBang('');
            setErr('');
            setAddOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. MDN)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://developer.mozilla.org/en-US/search?q=%s"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 font-mono text-xs outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            required
            value={bang}
            onChange={(e) => setBang(e.target.value)}
            placeholder="Bang keyword (e.g. mdn)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 font-mono text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          {err && <p className="text-xs font-medium" style={{ color: 'var(--bolt-danger)' }}>{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Add engine
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
