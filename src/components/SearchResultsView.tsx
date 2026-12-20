import { useEffect, useState } from 'react';
import { ExternalLink, Globe, Loader2, Search } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BUILTIN_ENGINES } from '../lib/engines';

interface SearchResult {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  source: string;
}

interface SearchResponse {
  query: string;
  provider: string;
  abstract?: { heading: string; text: string; url: string };
  results: SearchResult[];
  error?: string;
}

export function SearchResultsView({ query }: { query: string }) {
  const { prefs, navigateTab, openOmnibox, logDevConsole } = useBolt();
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const engine = BUILTIN_ENGINES[prefs.searchEngine] ?? BUILTIN_ENGINES[0];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/search?q=${encodeURIComponent(query)}&engine=${encodeURIComponent(engine.name.toLowerCase())}`)
      .then(async (r) => {
        const json = (await r.json()) as SearchResponse;
        if (!active) return;
        if (!r.ok && json.error) throw new Error(json.error);
        setData(json);
        logDevConsole('log', `search "${query}" → ${json.results.length} results (${json.provider})`, 'search');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Search failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, engine.name, logDevConsole]);

  const externalEngineUrl = engine.url.replace('%s', encodeURIComponent(query));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 pb-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={engine.icon} alt={engine.name} className="h-5 w-5 shrink-0 rounded-full object-contain" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
              {query}
            </h1>
            <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
              {loading
                ? 'Searching the web…'
                : `${data?.results.length ?? 0} live results · ${data?.provider === 'wikipedia' ? 'Wikipedia fallback' : 'Web'}`}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openOmnibox(query)}
            className="bolt-zen-tile flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
            style={{ color: 'var(--bolt-text)' }}
          >
            <Search className="h-3.5 w-3.5" /> Edit query
          </button>
          <a
            href={externalEngineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bolt-zen-tile flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
            style={{ color: 'var(--bolt-accent)' }}
          >
            <ExternalLink className="h-3.5 w-3.5" /> {engine.name}
          </a>
        </div>
      </div>

      {loading && (
        <div className="bolt-surface flex flex-col items-center justify-center gap-3 py-16">
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--bolt-accent)' }} />
          <span className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
            Fetching live results…
          </span>
        </div>
      )}

      {!loading && error && (
        <div className="bolt-surface p-6 text-center space-y-3">
          <p className="text-sm font-medium" style={{ color: 'var(--bolt-danger)' }}>
            {error}
          </p>
          <a
            href={externalEngineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bolt-btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
          >
            Open on {engine.name} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-3">
          {data.abstract && (
            <button
              type="button"
              onClick={() => navigateTab(data.abstract!.url)}
              className="bolt-surface w-full p-4 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
            >
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--bolt-accent)' }}>
                Quick summary
              </div>
              <div className="text-base font-semibold" style={{ color: 'var(--bolt-text)' }}>
                {data.abstract.heading}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--bolt-text-dim)' }}>
                {data.abstract.text}
              </p>
            </button>
          )}

          {data.results.length === 0 ? (
            <div className="bolt-surface p-8 text-center space-y-3">
              <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
                No results returned for &ldquo;{query}&rdquo;.
              </p>
              <a
                href={externalEngineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bolt-btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
              >
                Search on {engine.name} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            data.results.map((r, idx) => (
              <div key={`${r.url}-${idx}`} className="bolt-surface p-4 transition-colors hover:bg-[var(--bolt-surface2)]">
                <button
                  type="button"
                  onClick={() => navigateTab(r.url)}
                  className="w-full text-left"
                >
                  <div className="mb-1 flex items-center gap-2 text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                    <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
                    <span className="truncate font-mono">{r.displayUrl}</span>
                    {r.source !== 'Web' && (
                      <span
                        className="ml-auto shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                        style={{ backgroundColor: 'var(--bolt-accent-soft)', color: 'var(--bolt-accent)' }}
                      >
                        {r.source}
                      </span>
                    )}
                  </div>
                  <div className="text-[15px] font-semibold leading-snug" style={{ color: 'var(--bolt-accent)' }}>
                    {r.title}
                  </div>
                  {r.snippet && (
                    <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--bolt-text-dim)' }}>
                      {r.snippet}
                    </p>
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
