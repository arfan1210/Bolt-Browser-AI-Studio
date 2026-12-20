import { ArrowDown, ArrowUp, Plus, RotateCcw, X } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { QUICK_DOCK_POOL, QUICK_TILES_ALL, quickTileById } from '../lib/quickTiles';
import { DEFAULT_QS_DOCK, DEFAULT_QS_TILES } from '../types/bolt';
import { ScreenHeader, SectionLabel } from './BoltUI';
import { QuickTileIcon } from './QuickSettingsSheet';

const DOCK_SLOT_LABELS = ['Left dock slot', 'Middle dock slot', 'Right dock slot'] as const;

export function QuickTilesEditorView() {
  const { prefs, updatePrefs, goBackScreen, showToast } = useBolt();

  const activeTiles = prefs.qsTiles.map((id) => quickTileById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const poolTiles = QUICK_TILES_ALL.filter((t) => !prefs.qsTiles.includes(t.id));

  const moveTile = (idx: number, delta: number) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= prefs.qsTiles.length) return;
    const copy = [...prefs.qsTiles];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    updatePrefs({ qsTiles: copy });
  };

  const removeTile = (id: string) => {
    if (prefs.qsTiles.length <= 1) {
      showToast('Keep at least one tile');
      return;
    }
    updatePrefs({ qsTiles: prefs.qsTiles.filter((t) => t !== id) });
  };

  const addTile = (id: string) => {
    if (prefs.qsTiles.includes(id)) return;
    updatePrefs({ qsTiles: [...prefs.qsTiles, id] });
  };

  const setDockSlot = (slot: 0 | 1 | 2, id: string) => {
    const next: [string, string, string] = [...prefs.qsDock] as [string, string, string];
    next[slot] = id;
    updatePrefs({ qsDock: next });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Customize quick settings"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => {
              updatePrefs({ qsTiles: [...DEFAULT_QS_TILES], qsDock: [...DEFAULT_QS_DOCK] });
              showToast('Reset to 4×3 defaults');
            }}
            className="bolt-btn-ghost flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 pb-10 pt-2">
        <div className="mx-auto max-w-3xl space-y-2">
          <SectionLabel>Active matrix ({activeTiles.length} + pinned Customize)</SectionLabel>
          <p className="px-4 pb-1 text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
            11 tiles plus the pinned Customize tile fill one exact 4×3 Quick Settings page.
          </p>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            {activeTiles.map((tile, idx) => (
              <div key={tile.id} className="flex items-center gap-3 px-4 py-3">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--bolt-accent-soft)', color: 'var(--bolt-accent)' }}
                >
                  <QuickTileIcon id={tile.id} className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {tile.label}
                  </div>
                  <div className="truncate text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                    {tile.hint}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTile(idx, -1)}
                    aria-label="Move up"
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeTiles.length - 1}
                    onClick={() => moveTile(idx, 1)}
                    aria-label="Move down"
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTile(tile.id)}
                    aria-label="Remove tile"
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                    style={{ color: 'var(--bolt-danger)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <SectionLabel>Bottom dock (3 position-locked slots)</SectionLabel>
          <div className="bolt-surface divide-y overflow-hidden" style={{ borderColor: 'var(--bolt-outline)' }}>
            {([0, 1, 2] as const).map((slot) => (
              <div key={slot} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'var(--bolt-surface2)', color: 'var(--bolt-text)' }}
                  >
                    <QuickTileIcon id={prefs.qsDock[slot]} className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium" style={{ color: 'var(--bolt-text)' }}>
                    {DOCK_SLOT_LABELS[slot]}
                  </span>
                </div>
                <select
                  value={prefs.qsDock[slot]}
                  onChange={(e) => setDockSlot(slot, e.target.value)}
                  className="bolt-surface2 px-3 py-1.5 text-sm outline-none"
                  style={{ color: 'var(--bolt-text)' }}
                >
                  {QUICK_DOCK_POOL.map((id) => {
                    const def = quickTileById(id);
                    return def ? (
                      <option key={id} value={id}>
                        {def.label}
                      </option>
                    ) : null;
                  })}
                </select>
              </div>
            ))}
          </div>

          <SectionLabel>Available pool ({poolTiles.length})</SectionLabel>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {poolTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => addTile(tile.id)}
                className="bolt-surface flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-[var(--bolt-surface2)]"
              >
                <QuickTileIcon id={tile.id} className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium" style={{ color: 'var(--bolt-text)' }}>
                  {tile.label}
                </span>
                <Plus className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
