import { RotateCcw, Trash2 } from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { EmptyState, ListRow, ScreenHeader } from './BoltUI';
import { formatRelativeTime } from '../lib/themes';

export function TabTrashView() {
  const { trash, restoreTrashedTab, restoreAllTrash, clearTrash, goBackScreen, showToast } = useBolt();

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Recently closed tabs"
        onBack={goBackScreen}
        actions={
          trash.length > 0 && (
            <>
              <button
                type="button"
                onClick={restoreAllTrash}
                className="bolt-btn-ghost px-3 py-2 text-xs font-semibold"
                style={{ color: 'var(--bolt-accent)' }}
              >
                Restore all
              </button>
              <button
                type="button"
                onClick={() => {
                  clearTrash();
                  showToast('Trash cleared');
                }}
                aria-label="Clear trash"
                className="bolt-btn-ghost flex h-10 w-10 items-center justify-center"
              >
                <Trash2 className="h-4.5 w-4.5" />
              </button>
            </>
          )
        }
      />
      <div className="flex-1 overflow-y-auto">
        {trash.length === 0 ? (
          <EmptyState
            icon={<Trash2 className="h-6 w-6" />}
            title="Trash is empty"
            subtitle="Closed tabs rest here for 7 days so you can restore them anytime."
          />
        ) : (
          <div className="mx-auto max-w-3xl divide-y" style={{ borderColor: 'var(--bolt-outline)' }}>
            {trash.map((t) => (
              <ListRow
                key={t.id}
                icon={<RotateCcw className="h-4.5 w-4.5" />}
                title={t.title || t.url}
                subtitle={`${t.url} · ${formatRelativeTime(t.closedAt)}`}
                onClick={() => restoreTrashedTab(t.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
