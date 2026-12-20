import { useState } from 'react';
import { Check, Layers, Plus, Share2, Trash2 } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { ModalSheet, ScreenHeader } from './BoltUI';

export function WorkspacesView() {
  const {
    workspaces,
    prefs,
    tabs,
    switchWorkspace,
    createWorkspace,
    updateWorkspaceProfile,
    deleteWorkspace,
    goBackScreen,
    showToast,
  } = useBolt();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [profile, setProfile] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createWorkspace(name, profile)) {
      showToast('Workspace name already exists');
      return;
    }
    setName('');
    setProfile('');
    setCreateOpen(false);
  };

  const handleShare = async (wName: string, wTabs: { title: string; url: string }[]) => {
    const text = [
      `${wName} (${wTabs.length} tabs)`,
      '',
      ...wTabs.map((t) => `${t.title || t.url}\n${t.url}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Workspace links copied');
    } catch {
      showToast('Copy unavailable');
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Workspaces"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> New
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-3xl space-y-4">
          <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
            Named spaces with their own tab sets and backup profile name. Switching snapshots your open tabs into the outgoing workspace.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {workspaces.map((w) => {
              const isActive = w.name === prefs.activeWorkspace;
              const liveCount = tabs.filter((t) => !t.incognito && t.url.startsWith('http')).length;
              const displayCount = isActive ? liveCount : w.tabs.length;
              return (
                <div
                  key={w.name}
                  className="bolt-surface flex flex-col justify-between p-4"
                  style={{
                    borderColor: isActive ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
                    borderWidth: isActive ? '1.5px' : '1px',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: isActive ? 'var(--bolt-accent)' : 'var(--bolt-accent-soft)',
                            color: isActive ? 'var(--bolt-accent-fg, #FFF)' : 'var(--bolt-accent)',
                          }}
                        >
                          {isActive ? <Check className="h-4.5 w-4.5" /> : <Layers className="h-4.5 w-4.5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-base font-semibold" style={{ color: 'var(--bolt-text)' }}>
                            {w.name}
                          </div>
                          <div className="text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                            {isActive ? 'Active · ' : ''}
                            {displayCount} tab{displayCount === 1 ? '' : 's'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="mb-1 block text-[11px] font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
                        Profile name (for backups)
                      </label>
                      <input
                        type="text"
                        value={isActive ? prefs.profileName : w.profile}
                        onChange={(e) => updateWorkspaceProfile(w.name, e.target.value)}
                        placeholder="Not set"
                        className="w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs outline-none"
                        style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isActive}
                      onClick={() => switchWorkspace(w.name)}
                      className={`flex-1 rounded-xl py-2 text-xs font-semibold transition-opacity ${
                        isActive ? 'bolt-surface2 opacity-60' : 'bolt-btn-accent'
                      }`}
                    >
                      {isActive ? 'Current space' : 'Switch to space'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleShare(
                          w.name,
                          isActive
                            ? tabs.filter((t) => !t.incognito && t.url.startsWith('http')).map((t) => ({ title: t.title, url: t.url }))
                            : w.tabs
                        )
                      }
                      title="Copy link list"
                      className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => deleteWorkspace(w.name)}
                        title="Delete workspace"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        style={{ color: 'var(--bolt-danger)' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ModalSheet open={createOpen} title="New workspace" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Workspace name (e.g. Research)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
            placeholder="Profile name (optional)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Create
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
