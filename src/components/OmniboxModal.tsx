import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  Calculator,
  Camera,
  ChevronDown,
  Clock,
  ClipboardPaste,
  Copy,
  CopyPlus,
  CornerUpLeft,
  Globe,
  Mic,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BUILTIN_ENGINES, normalizeInputToUrl, queryOf, resolveBang } from '../lib/engines';
import { getInstantAnswer } from '../lib/instantAnswers';
import { cleanUrl, countTrackers } from '../lib/urlClean';
import { hostOf } from '../lib/themes';
import { triggerLightning } from '../lib/lightningFx';

interface Suggestion {
  key: string;
  kind: 'shortcut' | 'bookmark' | 'history' | 'bang' | 'web';
  title: string;
  subtitle: string;
  url: string;
  fillQuery?: string;
}

export function OmniboxModal() {
  const {
    omniboxOpen,
    omniboxSeed,
    closeOmnibox,
    navigateTab,
    activeTab,
    prefs,
    updatePrefs,
    bookmarks,
    speedDial,
    speedDialFolders,
    history,
    customEngines,
    createTab,
    showToast,
  } = useBolt();

  const [input, setInput] = useState('');
  const [netSuggestions, setNetSuggestions] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typedRef = useRef(false);

  useEffect(() => {
    if (omniboxOpen) {
      const seed =
        omniboxSeed ||
        (activeTab.url === 'bolt:home'
          ? ''
          : activeTab.url.startsWith('bolt:search?q=')
            ? (() => {
                try {
                  return decodeURIComponent(activeTab.url.slice('bolt:search?q='.length));
                } catch {
                  return '';
                }
              })()
            : activeTab.url);
      setInput(seed);
      typedRef.current = false;
      setNetSuggestions([]);
      setPickerOpen(false);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 30);
    }
  }, [omniboxOpen, omniboxSeed, activeTab.url]);

  useEffect(() => {
    if (!omniboxOpen || !prefs.suggestNetwork || activeTab.incognito) {
      setNetSuggestions([]);
      return;
    }
    const q = input.trim();
    const looksLikeUrl = /^(https?:\/\/|[a-z0-9.-]+\.[a-z]{2,})/i.test(q) && !q.includes(' ');
    if (q.length < 2 || q.startsWith('!') || looksLikeUrl) {
      setNetSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: string[] | { suggestions?: string[] }) => {
          const list = Array.isArray(data) ? data : Array.isArray(data?.suggestions) ? data.suggestions : [];
          setNetSuggestions(list.filter((s) => typeof s === 'string').slice(0, 5));
        })
        .catch(() => {});
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [omniboxOpen, input, prefs.suggestNetwork, activeTab.incognito]);

  const instantAnswer = useMemo(() => getInstantAnswer(input), [input]);
  const bangHit = useMemo(() => resolveBang(input, customEngines), [input, customEngines]);
  const trackerCount = useMemo(() => (input.startsWith('http') ? countTrackers(input) : 0), [input]);

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = input.trim().toLowerCase();
    const folderName = (id: string | null) =>
      id ? speedDialFolders.find((f) => f.id === id)?.name : undefined;

    const scMatches: Suggestion[] = speedDial
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.url.toLowerCase().includes(q))
      .slice(0, 6)
      .map((s) => ({
        key: `sc-${s.id}`,
        kind: 'shortcut',
        title: s.title,
        subtitle: folderName(s.folderId) ? `Shortcut in ${folderName(s.folderId)}` : s.url,
        url: s.url,
      }));

    const bmMatches: Suggestion[] = bookmarks
      .filter((b) => !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q))
      .slice(0, 6)
      .map((b) => ({
        key: `bm-${b.id}`,
        kind: 'bookmark',
        title: b.title,
        subtitle: b.url,
        url: b.url,
      }));

    const histMatches: Suggestion[] = activeTab.incognito
      ? []
      : [...history]
          .reverse()
          .filter((h) => !q || h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q))
          .slice(0, 6)
          .map((h) => ({
            key: `hi-${h.id}`,
            kind: 'history',
            title: h.title,
            subtitle: h.url,
            url: h.url,
            fillQuery: queryOf(h.url, customEngines) || undefined,
          }));

    const bangSuggestions: Suggestion[] =
      q.startsWith('!') && !q.includes(' ')
        ? customEngines
            .filter((e) => e.bang && `!${e.bang}`.startsWith(q))
            .slice(0, 6)
            .map((e) => ({
              key: `bg-${e.bang}`,
              kind: 'bang',
              title: `!${e.bang}  ${e.name}`,
              subtitle: e.url.replace('%s', '…'),
              url: '',
              fillQuery: `!${e.bang} `,
            }))
        : [];

    const webMatches: Suggestion[] = netSuggestions.map((term, idx) => ({
      key: `web-${idx}-${term}`,
      kind: 'web',
      title: term,
      subtitle: `Search with ${(BUILTIN_ENGINES[prefs.searchEngine] ?? BUILTIN_ENGINES[0]).name}`,
      url: `bolt:search?q=${encodeURIComponent(term)}`,
      fillQuery: term,
    }));

    const ordered = prefs.suggestLocalFirst
      ? [...bangSuggestions, ...bmMatches, ...scMatches, ...histMatches, ...webMatches]
      : [...bangSuggestions, ...webMatches, ...histMatches, ...bmMatches, ...scMatches];

    const seen = new Set<string>();
    return ordered
      .filter((s) => {
        if (s.kind === 'bang') return true;
        if (seen.has(s.url)) return false;
        seen.add(s.url);
        return true;
      })
      .slice(0, 12);
  }, [
    input,
    speedDial,
    speedDialFolders,
    bookmarks,
    history,
    activeTab.incognito,
    prefs.suggestLocalFirst,
    prefs.searchEngine,
    customEngines,
    netSuggestions,
  ]);

  const submit = (raw?: string) => {
    const target = (raw ?? input).trim();
    if (!target) return;
    const isBang = Boolean(resolveBang(target, customEngines));
    const looksLikeUrl =
      target.startsWith('bolt:') ||
      /^https?:\/\//i.test(target) ||
      (/^[a-z0-9.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(target) && !target.includes(' '));

    const shouldAnimateSearch = !raw && typedRef.current && !isBang && !looksLikeUrl;
    const url =
      isBang || looksLikeUrl
        ? normalizeInputToUrl(target, prefs.searchEngine, customEngines)
        : `bolt:search?q=${encodeURIComponent(target)}`;
    typedRef.current = false;
    closeOmnibox();
    if (shouldAnimateSearch) {
      triggerLightning({ iconId: prefs.appIcon, intensity: 'full', originX: 0.5, originY: 0.25 });
    }
    navigateTab(url);
  };

  const handleCopy = async () => {
    const text = input || activeTab.url;
    if (!text || text === 'bolt:home') return;
    const cleaned = prefs.cleanTrackers && text.startsWith('http') ? cleanUrl(text) : text;
    try {
      await navigator.clipboard.writeText(cleaned);
      showToast(cleaned !== text ? 'Clean URL copied' : 'Copied');
    } catch {
      showToast('Copy unavailable');
    }
  };

  const handlePaste = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        setInput(txt);
        inputRef.current?.focus();
      }
    } catch {
      showToast('Clipboard read denied');
    }
  };

  const handleDuplicate = () => {
    const url = activeTab.url || 'bolt:home';
    createTab(url, { incognito: activeTab.incognito, groupId: activeTab.groupId });
    closeOmnibox();
    showToast('Tab duplicated');
  };

  const handleVoiceSearch = () => {
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      start: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      showToast('Voice search is not supported in this browser');
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = navigator.language || 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      showToast('Listening…');
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput(transcript);
          submit(transcript);
        }
      };
      rec.onerror = () => {
        showToast('Could not capture speech');
      };
      rec.start();
    } catch {
      showToast('Voice search unavailable');
    }
  };

  if (!omniboxOpen) return null;

  const activeEngine = BUILTIN_ENGINES[prefs.searchEngine] ?? BUILTIN_ENGINES[0];

  return (
    <div
      className="bolt-backdrop-enter fixed inset-0 z-50 flex flex-col bg-black/55 backdrop-blur-xs sm:items-center sm:justify-start sm:pt-14 sm:px-4"
      onClick={closeOmnibox}
    >
      <div
        className="bolt-surface bolt-omnibox-enter flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-none sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Row 1 (dialog_omnibox.xml): [Engine + chevron] [17sp input] [Clear X] */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex h-16 items-center gap-2 border-b px-3"
          style={{ borderColor: 'var(--bolt-outline)' }}
        >
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            aria-label="Choose search engine"
            title={`Engine: ${activeEngine.name}`}
            className="bolt-btn-ghost flex h-10 shrink-0 items-center gap-1 rounded-xl px-2"
          >
            <img
              src={activeEngine.icon}
              alt={activeEngine.name}
              className="h-5.5 w-5.5 rounded-full object-contain"
            />
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${pickerOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--bolt-text-dim)' }}
            />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              typedRef.current = true;
              setInput(e.target.value);
            }}
            placeholder="Search or enter address"
            className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[var(--bolt-text-dim)]"
            style={{ color: 'var(--bolt-text)' }}
          />
          {input && (
            <button
              type="button"
              onClick={() => {
                typedRef.current = false;
                setInput('');
                inputRef.current?.focus();
              }}
              aria-label="Clear"
              className="bolt-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </form>

        {/* Inline engine selector dropdown when engine button is tapped */}
        {pickerOpen && (
          <div
            className="flex items-center gap-2 overflow-x-auto border-b px-3 py-2"
            style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-surface2)' }}
          >
            {BUILTIN_ENGINES.map((eng, idx) => (
              <button
                key={eng.name}
                type="button"
                onClick={() => {
                  updatePrefs({ searchEngine: idx });
                  setPickerOpen(false);
                }}
                className="flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: prefs.searchEngine === idx ? 'var(--bolt-accent-soft)' : 'transparent',
                  color: prefs.searchEngine === idx ? 'var(--bolt-accent)' : 'var(--bolt-text)',
                  outline: prefs.searchEngine === idx ? '1px solid var(--bolt-accent)' : 'none',
                }}
              >
                <img src={eng.icon} alt={eng.name} className="h-4 w-4 object-contain" />
                {eng.name}
              </button>
            ))}
          </div>
        )}

        {/* Row 2 (dialog_omnibox.xml): 5 evenly-weighted 44px icon slots */}
        <div
          className="grid grid-cols-5 border-b"
          style={{ borderColor: 'var(--bolt-outline)' }}
        >
          <button
            type="button"
            onClick={handleCopy}
            title="Copy URL"
            aria-label="Copy URL"
            className="bolt-btn-ghost flex h-11 items-center justify-center rounded-none"
          >
            <Copy className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={handlePaste}
            title="Paste"
            aria-label="Paste"
            className="bolt-btn-ghost flex h-11 items-center justify-center rounded-none"
          >
            <ClipboardPaste className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={handleDuplicate}
            title="Duplicate tab"
            aria-label="Duplicate tab"
            className="bolt-btn-ghost flex h-11 items-center justify-center rounded-none"
          >
            <CopyPlus className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => showToast('Visual search requires camera capture on Android')}
            title="Image search"
            aria-label="Image search"
            className="bolt-btn-ghost flex h-11 items-center justify-center rounded-none"
          >
            <Camera className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={handleVoiceSearch}
            title="Voice search"
            aria-label="Voice search"
            className="bolt-btn-ghost flex h-11 items-center justify-center rounded-none"
          >
            <Mic className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Optional tracker-strip banner when a URL with tracking params is entered */}
        {trackerCount > 0 && (
          <div
            className="flex items-center justify-between border-b px-4 py-2"
            style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-accent-soft)' }}
          >
            <span className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--bolt-accent)' }}>
              <Sparkles className="h-3.5 w-3.5" />
              {trackerCount} tracking parameter{trackerCount === 1 ? '' : 's'} detected
            </span>
            <button
              type="button"
              onClick={() => setInput(cleanUrl(input))}
              className="text-xs font-semibold"
              style={{ color: 'var(--bolt-accent)' }}
            >
              Strip
            </button>
          </div>
        )}

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
          {/* Instant answer card */}
          {instantAnswer && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(instantAnswer);
                  showToast(`Copied ${instantAnswer}`);
                } catch {
                  showToast(instantAnswer);
                }
              }}
              className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
              style={{ backgroundColor: 'var(--bolt-accent-soft)' }}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--bolt-accent)', color: 'var(--bolt-accent-fg, #FFF)' }}
              >
                <Calculator className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium" style={{ color: 'var(--bolt-accent)' }}>
                  Instant answer · tap to copy
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: 'var(--bolt-text)' }}>
                  = {instantAnswer}
                </div>
              </div>
            </button>
          )}

          {/* Bang keyword match */}
          {bangHit && (
            <button
              type="button"
              onClick={() => submit()}
              className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
            >
              <Zap className="h-5 w-5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                  Search {bangHit.engine.name} (!{bangHit.engine.bang})
                </div>
                <div className="truncate text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  {bangHit.url}
                </div>
              </div>
            </button>
          )}

          {/* Primary search / open row */}
          {input.trim() && !bangHit && (
            <button
              type="button"
              onClick={() => submit()}
              className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
            >
              {/^(https?:\/\/|[a-z0-9.-]+\.[a-z]{2,})/i.test(input.trim()) && !input.trim().includes(' ') ? (
                <Globe className="h-5 w-5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
              ) : (
                <Search className="h-5 w-5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                  {input.trim()}
                </div>
                <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                  {/^(https?:\/\/|[a-z0-9.-]+\.[a-z]{2,})/i.test(input.trim()) && !input.trim().includes(' ')
                    ? `Open ${hostOf(normalizeInputToUrl(input, prefs.searchEngine, customEngines)) || input.trim()}`
                    : `Search with ${activeEngine.name}`}
                </div>
              </div>
            </button>
          )}

          {/* Suggestions */}
          {suggestions.map((s) => (
            <div
              key={s.key}
              className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--bolt-surface2)]"
            >
              <button
                type="button"
                onClick={() => {
                  if (s.kind === 'bang' && s.fillQuery) {
                    setInput(s.fillQuery);
                    inputRef.current?.focus();
                  } else {
                    closeOmnibox();
                    navigateTab(s.url);
                  }
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                {s.kind === 'bookmark' && <BookmarkIcon className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />}
                {s.kind === 'shortcut' && <Globe className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-tint)' }} />}
                {s.kind === 'history' && <Clock className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />}
                {s.kind === 'bang' && <Zap className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />}
                {s.kind === 'web' && <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {s.title}
                  </div>
                  <div className="truncate text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                    {s.subtitle}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput(s.fillQuery || s.url);
                  inputRef.current?.focus();
                }}
                title="Fill address bar"
                className="bolt-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center"
              >
                <CornerUpLeft className="h-4 w-4" />
              </button>
            </div>
          ))}

          {suggestions.length === 0 && !input.trim() && (
            <div className="px-4 py-10 text-center text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
              Type a URL, search query, <span className="font-mono">!w cats</span>, or math like{' '}
              <span className="font-mono">15% of 200</span>
            </div>
          )}
        </div>

        {/* Footer hint */}
        {activeTab.incognito && (
          <div
            className="flex items-center justify-center gap-2 border-t px-4 py-2 text-xs"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text-dim)' }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Incognito searches are not saved to history
          </div>
        )}
      </div>
    </div>
  );
}
