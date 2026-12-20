import { useMemo, useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  Check,
  Clock,
  CornerUpLeft,
  Download,
  FileText,
  Folder,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { BoltSwitch, EmptyState, ListRow, ModalSheet, ScreenHeader } from './BoltUI';
import { formatBytes, formatRelativeTime } from '../lib/themes';
import { queryOf } from '../lib/engines';

export function BookmarksView() {
  const { bookmarks, addBookmark, removeBookmark, navigateTab, goBackScreen } = useBolt();
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState<string>('ALL');
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [newFolder, setNewFolder] = useState('');

  const folders = useMemo(() => {
    const set = new Set<string>();
    bookmarks.forEach((b) => {
      if (b.folder) set.add(b.folder);
    });
    return Array.from(set).sort();
  }, [bookmarks]);

  const filtered = bookmarks.filter((b) => {
    const matchF = folder === 'ALL' || (folder === 'ROOT' ? !b.folder : b.folder === folder);
    const q = query.trim().toLowerCase();
    return matchF && (!q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q));
  });

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Bookmarks"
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
      <div className="border-b px-4 py-2.5 space-y-2" style={{ borderColor: 'var(--bolt-outline)' }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search bookmarks…"
          className="bolt-surface2 w-full px-3 py-2 text-sm outline-none"
          style={{ color: 'var(--bolt-text)' }}
        />
        {folders.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {['ALL', 'ROOT', ...folders].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: folder === f ? 'var(--bolt-accent-soft)' : 'var(--bolt-surface2)',
                  color: folder === f ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)',
                }}
              >
                {f === 'ALL' ? 'All' : f === 'ROOT' ? 'Unfiled' : f}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<BookmarkIcon className="h-6 w-6" />}
            title="No bookmarks yet"
            subtitle="Star a page to find it here later."
          />
        ) : (
          <div className="mx-auto max-w-3xl divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {filtered.map((b) => (
              <ListRow
                key={b.id}
                icon={b.folder ? <Folder className="h-4.5 w-4.5" /> : <BookmarkIcon className="h-4.5 w-4.5" />}
                title={b.title}
                subtitle={`${b.url}${b.folder ? ` · ${b.folder}` : ''}`}
                onClick={() => navigateTab(b.url)}
                trailing={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeBookmark(b.id);
                    }}
                    aria-label="Delete bookmark"
                    className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                }
              />
            ))}
          </div>
        )}
      </div>

      <ModalSheet open={addOpen} title="Add bookmark" onClose={() => setAddOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!url.trim()) return;
            const norm = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
            addBookmark(title.trim() || norm, norm, newFolder.trim());
            setTitle('');
            setUrl('');
            setNewFolder('');
            setAddOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            placeholder="Folder (optional)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Save
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}

export function HistoryView() {
  const { history, customEngines, navigateTab, removeHistoryItem, clearHistory, openOmnibox, goBackScreen } = useBolt();
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...history]
      .reverse()
      .filter((h) => !q || h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q));
  }, [history, query]);

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="History"
        onBack={goBackScreen}
        actions={
          history.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="bolt-btn-ghost px-3 py-2 text-xs font-semibold"
              style={{ color: 'var(--bolt-danger)' }}
            >
              Clear all
            </button>
          )
        }
      />
      <div className="border-b px-4 py-2.5" style={{ borderColor: 'var(--bolt-outline)' }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search history…"
          className="bolt-surface2 w-full px-3 py-2 text-sm outline-none"
          style={{ color: 'var(--bolt-text)' }}
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-6 w-6" />}
            title="No history yet"
            subtitle="Pages you visit will appear here."
          />
        ) : (
          <div className="mx-auto max-w-3xl divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {items.map((h) => {
              const qText = queryOf(h.url, customEngines);
              return (
                <ListRow
                  key={h.id}
                  icon={<Clock className="h-4.5 w-4.5" />}
                  title={h.title}
                  subtitle={`${h.url} · ${formatRelativeTime(h.time)}`}
                  onClick={() => navigateTab(h.url)}
                  trailing={
                    <div className="flex items-center gap-0.5">
                      {qText && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openOmnibox(qText);
                          }}
                          title="Fill search bar"
                          className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        >
                          <CornerUpLeft className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHistoryItem(h.id);
                        }}
                        aria-label="Remove history entry"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function WatchLaterView() {
  const { watchLater, navigateTab, toggleWatchLaterRead, removeWatchLater, clearReadWatchLater, goBackScreen, showToast } = useBolt();

  const sorted = useMemo(
    () => [...watchLater].sort((a, b) => Number(a.read) - Number(b.read) || b.addedAt - a.addedAt),
    [watchLater]
  );

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Watch later"
        onBack={goBackScreen}
        actions={
          watchLater.some((w) => w.read) && (
            <button
              type="button"
              onClick={() => {
                const n = clearReadWatchLater();
                showToast(`Cleared ${n} read item${n === 1 ? '' : 's'}`);
              }}
              className="bolt-btn-ghost px-3 py-2 text-xs font-semibold"
              style={{ color: 'var(--bolt-accent)' }}
            >
              Clear read
            </button>
          )
        }
      />
      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-6 w-6" />}
            title="Watch later is empty"
            subtitle="Save pages from the menu to read or watch later."
          />
        ) : (
          <div className="mx-auto max-w-3xl divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {sorted.map((w) => (
              <ListRow
                key={w.id}
                icon={<Clock className="h-4.5 w-4.5" />}
                title={w.title}
                subtitle={`${w.read ? 'Read · ' : 'Unread · '}${w.url}`}
                onClick={() => {
                  if (!w.read) toggleWatchLaterRead(w.id);
                  navigateTab(w.url);
                }}
                trailing={
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWatchLaterRead(w.id);
                      }}
                      title={w.read ? 'Mark unread' : 'Mark read'}
                      className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                    >
                      <Check className="h-4 w-4" style={{ color: w.read ? 'var(--bolt-accent)' : 'var(--bolt-text-dim)' }} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeWatchLater(w.id);
                      }}
                      aria-label="Remove item"
                      className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DownloadsView() {
  const {
    downloads,
    prefs,
    updatePrefs,
    toggleDownloadPause,
    retryDownload,
    removeDownload,
    clearFinishedDownloads,
    queueDownload,
    goBackScreen,
  } = useBolt();

  const [newUrl, setNewUrl] = useState('');

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Downloads"
        onBack={goBackScreen}
        actions={
          downloads.some((d) => d.status === 'complete' || d.status === 'failed') && (
            <button
              type="button"
              onClick={clearFinishedDownloads}
              className="bolt-btn-ghost px-3 py-2 text-xs font-semibold"
              style={{ color: 'var(--bolt-accent)' }}
            >
              Clear finished
            </button>
          )
        }
      />

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-y-auto px-4 py-4 space-y-4">
        <div className="bolt-surface flex items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
              Ask every time
            </div>
            <div className="text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
              Prompt for filename before starting downloads
            </div>
          </div>
          <BoltSwitch checked={prefs.downloadAsk} onChange={(v) => updatePrefs({ downloadAsk: v })} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newUrl.trim()) return;
            const u = newUrl.trim();
            const name = u.split('/').pop()?.split('?')[0] || 'download.bin';
            queueDownload(name, u);
            setNewUrl('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="Paste URL to queue download…"
            className="bolt-surface2 min-w-0 flex-1 px-3 py-2.5 text-sm outline-none"
            style={{ color: 'var(--bolt-text)' }}
          />
          <button type="submit" className="bolt-btn-accent rounded-xl px-4 text-xs font-semibold">
            Queue
          </button>
        </form>

        {downloads.length === 0 ? (
          <EmptyState
            icon={<Download className="h-6 w-6" />}
            title="No downloads"
            subtitle="Files you download will show up here with pause, resume, and retry."
          />
        ) : (
          <div className="space-y-2.5">
            {downloads.map((d) => {
              const pct = d.totalBytes > 0 ? Math.round((d.downloadedBytes / d.totalBytes) * 100) : 0;
              return (
                <div key={d.id} className="bolt-surface p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                        {d.filename}
                      </div>
                      <div className="truncate text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                        {d.status === 'complete'
                          ? `Complete · ${formatBytes(d.totalBytes)}`
                          : d.status === 'paused'
                            ? `Paused · ${pct}% · ${formatBytes(d.downloadedBytes)} / ${formatBytes(d.totalBytes)}`
                            : `${pct}% · ${formatBytes(d.downloadedBytes)} / ${formatBytes(d.totalBytes)}`}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {(d.status === 'downloading' || d.status === 'paused') && (
                        <button
                          type="button"
                          onClick={() => toggleDownloadPause(d.id)}
                          className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        >
                          {d.status === 'downloading' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>
                      )}
                      {d.status === 'failed' && (
                        <button
                          type="button"
                          onClick={() => retryDownload(d.id)}
                          className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeDownload(d.id)}
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {d.status !== 'complete' && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bolt-surface2)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--bolt-accent)' }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function OfflinePagesView() {
  const { offlinePages, removeOfflinePage, navigateTab, goBackScreen } = useBolt();
  const [readingId, setReadingId] = useState<string | null>(null);
  const reading = offlinePages.find((p) => p.id === readingId) || null;

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader title="Offline pages" onBack={goBackScreen} />
      <div className="flex-1 overflow-y-auto">
        {offlinePages.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No saved pages"
            subtitle="Save a page from the menu to read it offline."
          />
        ) : (
          <div className="mx-auto max-w-3xl divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {offlinePages.map((p) => (
              <ListRow
                key={p.id}
                icon={<FileText className="h-4.5 w-4.5" />}
                title={p.title}
                subtitle={`${formatBytes(p.sizeBytes)} · ${formatRelativeTime(p.savedAt)}`}
                onClick={() => setReadingId(p.id)}
                trailing={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOfflinePage(p.id);
                    }}
                    className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                }
              />
            ))}
          </div>
        )}
      </div>

      <ModalSheet open={Boolean(reading)} title={reading?.title || 'Saved page'} onClose={() => setReadingId(null)}>
        {reading && (
          <div className="space-y-4">
            <pre
              className="bolt-surface2 whitespace-pre-wrap p-3.5 font-mono text-xs leading-relaxed"
              style={{ color: 'var(--bolt-text)' }}
            >
              {reading.content}
            </pre>
            <button
              type="button"
              onClick={() => {
                setReadingId(null);
                navigateTab(reading.url);
              }}
              className="bolt-btn-accent w-full rounded-xl py-2.5 text-sm font-medium"
            >
              Open original URL
            </button>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
