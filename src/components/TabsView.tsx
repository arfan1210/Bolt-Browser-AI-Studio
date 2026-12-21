import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Globe,
  History,
  LayoutGrid,
  List,
  Moon,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  VenetianMask,
  X,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { GROUP_COLORS, hostOf } from '../lib/themes';
import { ModalSheet } from './BoltUI';
import { BoltAppIcon } from './BoltAppIcon';
import { Tab, TabGroup } from '../types/bolt';

export function TabsView() {
  const {
    tabs,
    activeTab,
    groups,
    trash,
    prefs,
    updatePrefs,
    incognitoMode,
    setIncognitoMode,
    selectTab,
    createTab,
    closeTab,
    closeAllTabs,
    sleepOtherTabs,
    addGroup,
    renameGroup,
    setGroupColor,
    toggleGroupCollapsed,
    deleteGroup,
    moveTabToGroup,
    setScreen,
    goBackScreen,
    showToast,
  } = useBolt();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupColorIdx, setGroupColorIdx] = useState(5);
  const [editingGroup, setEditingGroup] = useState<TabGroup | null>(null);
  const [assignTabId, setAssignTabId] = useState<string | null>(null);
  const [confirmCloseTab, setConfirmCloseTab] = useState<Tab | null>(null);

  const requestCloseTab = (t: Tab) => {
    if (prefs.confirmTabClose) {
      setConfirmCloseTab(t);
    } else {
      closeTab(t.id);
    }
  };

  const visibleTabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tabs.filter(
      (t) =>
        t.incognito === incognitoMode &&
        (!q || t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q))
    );
  }, [tabs, incognitoMode, query]);

  const ungroupedTabs = visibleTabs.filter((t) => !t.groupId || !groups.some((g) => g.id === t.groupId));

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    addGroup(groupName.trim(), groupColorIdx);
    setGroupName('');
    setNewGroupOpen(false);
  };

  const renderTabCard = (t: Tab, idx = 0) => {
    const active = t.id === activeTab.id;
    const grp = t.groupId != null ? groups.find((g) => g.id === t.groupId) : undefined;
    const stripColor = grp
      ? GROUP_COLORS[grp.color]?.hex || 'var(--bolt-accent)'
      : active
        ? 'var(--bolt-accent)'
        : 'transparent';
    const domain = t.url === 'bolt:home' ? 'Start page' : t.url.startsWith('bolt:search?q=') ? 'Search' : hostOf(t.url) || t.url;
    const monogram = (t.title || domain || 'B')[0].toUpperCase();

    if (!prefs.tabsAsCards) {
      return (
        <div
          key={t.id}
          className="bolt-tab-card bolt-tile-enter flex items-center gap-2 rounded-xl border px-3 py-2"
          style={{
            backgroundColor: 'var(--bolt-surface)',
            borderColor: active ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
            borderWidth: active ? '1.5px' : '1px',
            animationDelay: `${Math.min(idx, 10) * 20}ms`,
          }}
        >
          <button
            type="button"
            onClick={() => selectTab(t.id)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            {t.incognito ? (
              <VenetianMask className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-incognito-accent)' }} />
            ) : (
              <Globe className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--bolt-accent)' }} />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium" style={{ color: 'var(--bolt-text)' }}>
                {t.title || 'New tab'}
              </div>
              <div className="truncate text-[11px]" style={{ color: 'var(--bolt-text-dim)' }}>
                {domain}
              </div>
            </div>
          </button>
          {!incognitoMode && (
            <button
              type="button"
              onClick={() => setAssignTabId(t.id)}
              aria-label="Move to group"
              className="bolt-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => requestCloseTab(t)}
            aria-label="Close tab"
            className="bolt-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      );
    }

    // Exact wip/v1437 item_tab_card.xml: 56dp logo-tile frame + top corner btns + text zone + 3dp strip
    return (
      <div
        key={t.id}
        className="bolt-tab-card bolt-tile-enter relative flex flex-col overflow-hidden rounded-[16px] border"
        style={{
          backgroundColor: 'var(--bolt-surface)',
          borderColor: active ? 'var(--bolt-accent)' : 'var(--bolt-outline)',
          borderWidth: active ? '2px' : '1px',
          animationDelay: `${Math.min(idx, 12) * 22}ms`,
        }}
      >
        <div
          className="relative flex h-[56px] w-full items-center justify-center"
          style={{ backgroundColor: 'var(--bolt-surface2)' }}
        >
          <button
            type="button"
            onClick={() => selectTab(t.id)}
            className="flex h-full w-full items-center justify-center"
            aria-label={`Open ${t.title || 'tab'}`}
          >
            <span
              className="flex h-[44px] w-[44px] items-center justify-center rounded-xl text-base font-bold"
              style={{
                backgroundColor: 'var(--bolt-surface)',
                color: t.incognito ? 'var(--bolt-incognito-accent)' : 'var(--bolt-accent)',
                border: '1px solid var(--bolt-outline)',
              }}
            >
              {t.incognito ? (
                <VenetianMask className="h-5 w-5" />
              ) : t.url === 'bolt:home' ? (
                <BoltAppIcon iconId={prefs.appIcon} className="h-8 w-8 rounded-[10px]" />
              ) : (
                monogram
              )}
            </span>
          </button>
          {!incognitoMode && (
            <button
              type="button"
              onClick={() => setAssignTabId(t.id)}
              title="Move to group"
              aria-label="Tab menu"
              className="absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--bolt-surface)', color: 'var(--bolt-text-dim)' }}
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => requestCloseTab(t)}
            aria-label="Close tab"
            className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--bolt-surface)', color: 'var(--bolt-text-dim)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
          {t.sleeping && (
            <span
              className="absolute right-1.5 bottom-1 text-[10px] font-medium"
              style={{ color: 'var(--bolt-text-dim)' }}
            >
              zz
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => selectTab(t.id)}
          className="flex flex-col px-[9px] pt-[7px] pb-[8px] text-left"
        >
          <span className="w-full truncate text-[14px] font-medium" style={{ color: 'var(--bolt-text)' }}>
            {t.title || 'New tab'}
          </span>
          <span className="mt-[1px] w-full truncate text-[11px]" style={{ color: 'var(--bolt-text-dim)' }}>
            {domain}
          </span>
        </button>
        <div className="h-[3px] w-full" style={{ backgroundColor: stripColor }} />
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      {/* Exact wip/v1437 activity_tabs.xml header (64dp): Close / Title / Search only */}
      <header className="flex h-[64px] shrink-0 items-center gap-2.5 px-2.5">
        <button
          type="button"
          onClick={goBackScreen}
          aria-label="Close tabs"
          className="bolt-btn-ghost flex h-11 w-11 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
        <h1 className="flex-1 text-[19px] font-semibold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
          Tabs
        </h1>
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-label="Search tabs"
          className="bolt-btn-ghost flex h-11 w-11 items-center justify-center rounded-full"
        >
          <Search className="h-5 w-5" />
        </button>
      </header>

      {/* Optional search input */}
      {searchOpen && (
        <div className="bolt-omnibox-enter px-4 pb-2">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter open tabs…"
            className="bolt-surface2 w-full rounded-xl px-3 py-2 text-sm outline-none"
            style={{ color: 'var(--bolt-text)' }}
          />
        </div>
      )}

      {/* Dual segmented groups: [ Normal | Workspaces ]  [ Incognito ] */}
      <div className="flex items-center gap-2 px-4 pt-0.5 pb-1">
        <div
          className="grid h-10 flex-[2] grid-cols-2 rounded-xl p-1"
          style={{ backgroundColor: 'var(--bolt-surface2)' }}
        >
          <button
            type="button"
            onClick={() => setIncognitoMode(false)}
            className="rounded-lg text-[13.5px] font-medium transition-colors"
            style={{
              backgroundColor: !incognitoMode ? 'var(--bolt-surface)' : 'transparent',
              color: !incognitoMode ? 'var(--bolt-text)' : 'var(--bolt-text-dim)',
            }}
          >
            Normal ({tabs.filter((t) => !t.incognito).length})
          </button>
          <button
            type="button"
            onClick={() => setScreen('workspaces')}
            className="rounded-lg text-[13.5px] font-medium transition-colors"
            style={{ color: 'var(--bolt-text-dim)' }}
          >
            Workspaces
          </button>
        </div>

        <div
          className="flex h-10 flex-1 rounded-xl p-1"
          style={{ backgroundColor: 'var(--bolt-surface2)' }}
        >
          <button
            type="button"
            onClick={() => setIncognitoMode(true)}
            className="flex w-full items-center justify-center gap-1 rounded-lg text-[13.5px] font-medium transition-colors"
            style={{
              backgroundColor: incognitoMode ? 'var(--bolt-surface)' : 'transparent',
              color: incognitoMode ? 'var(--bolt-incognito-accent)' : 'var(--bolt-text-dim)',
            }}
          >
            Private ({tabs.filter((t) => t.incognito).length})
          </button>
        </div>
      </div>

      <div className="py-1 text-center text-[11.5px]" style={{ color: 'var(--bolt-text-dim)' }}>
        Tap a card to switch · use menu to group or move
      </div>

      {/* Scrollable grid */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Groups */}
        {!incognitoMode &&
          groups.map((g) => {
            const members = visibleTabs.filter((t) => t.groupId === g.id);
            const hex = GROUP_COLORS[g.color]?.hex || '#42A5F5';
            return (
              <section
                key={g.id}
                className="rounded-2xl border p-3"
                style={{ borderColor: 'var(--bolt-outline)', backgroundColor: 'var(--bolt-surface)' }}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapsed(g.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {g.collapsed ? (
                      <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
                    )}
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
                    <span className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                      {g.name}
                    </span>
                    <span className="text-xs tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
                      {members.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => createTab('bolt:home', { groupId: g.id })}
                    title="New tab in group"
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGroup(g)}
                    title="Edit group"
                    className="bolt-btn-ghost flex h-8 w-8 items-center justify-center"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>
                {!g.collapsed && (
                  <div
                    className={`mt-3 grid gap-2.5 ${
                      prefs.tabsAsCards ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1'
                    }`}
                  >
                    {members.length === 0 ? (
                      <p className="col-span-full py-2 text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                        Empty group — move a tab here or tap +
                      </p>
                    ) : (
                      members.map(renderTabCard)
                    )}
                  </div>
                )}
              </section>
            );
          })}

        {/* Ungrouped tabs */}
        {ungroupedTabs.length > 0 ? (
          <div
            className={`grid gap-3 ${
              prefs.tabsAsCards ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1'
            }`}
          >
            {ungroupedTabs.map(renderTabCard)}
          </div>
        ) : (
          visibleTabs.length === 0 && (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
              {incognitoMode ? 'No incognito tabs open' : 'No matching tabs'}
            </div>
          )
        )}
      </div>

      {/* Exact wip/v1437 floating dock: [ Restore Clock ] — [ + New tab ] — [ More ] */}
      <footer className="flex items-center gap-2.5 px-4 pt-1.5 pb-4">
        <button
          type="button"
          onClick={() => setScreen('tab_trash')}
          title="Recently closed tabs"
          aria-label="Recently closed tabs"
          className="bolt-zen-tile relative flex h-12 flex-1 items-center justify-center"
          style={{ color: 'var(--bolt-text)' }}
        >
          <History className="h-5 w-5" />
          {trash.length > 0 && (
            <span
              className="absolute top-2 right-3 h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--bolt-accent)' }}
            />
          )}
        </button>
        <button
          type="button"
          onClick={() => createTab('bolt:home', { incognito: incognitoMode })}
          aria-label="New tab"
          className="bolt-btn-accent flex h-12 flex-[2] items-center justify-center gap-1.5 rounded-2xl text-[15px] font-medium"
        >
          <Plus className="h-5 w-5" /> New tab
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="More options"
          className="bolt-zen-tile flex h-12 flex-1 items-center justify-center"
          style={{ color: 'var(--bolt-text)' }}
        >
          <MoreVertical className="h-5 w-5" />
        </button>
      </footer>

      {/* Options menu */}
      <ModalSheet open={menuOpen} title="Tab options" onClose={() => setMenuOpen(false)}>
        <div className="space-y-1">
          {!incognitoMode && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNewGroupOpen(true);
              }}
              className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium"
            >
              <FolderPlus className="h-4.5 w-4.5" />
              New group
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              updatePrefs({ tabsAsCards: !prefs.tabsAsCards });
              setMenuOpen(false);
            }}
            className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium"
          >
            {prefs.tabsAsCards ? <List className="h-4.5 w-4.5" /> : <LayoutGrid className="h-4.5 w-4.5" />}
            Switch to {prefs.tabsAsCards ? 'compact list' : 'card grid'}
          </button>
          <button
            type="button"
            onClick={() => {
              const n = sleepOtherTabs();
              setMenuOpen(false);
              showToast(`Slept ${n} background tab${n === 1 ? '' : 's'}`);
            }}
            className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium"
          >
            <Moon className="h-4.5 w-4.5" /> Sleep other tabs
          </button>
          <button
            type="button"
            onClick={() => {
              setScreen('tab_trash');
              setMenuOpen(false);
            }}
            className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium"
          >
            <Trash2 className="h-4.5 w-4.5" /> Recently closed ({trash.length})
          </button>
          <button
            type="button"
            onClick={() => {
              closeAllTabs(incognitoMode);
              setMenuOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium"
            style={{ color: 'var(--bolt-danger)' }}
          >
            <X className="h-4.5 w-4.5" /> Close all {incognitoMode ? 'incognito' : 'normal'} tabs
          </button>
        </div>
      </ModalSheet>

      {/* New group modal */}
      <ModalSheet open={newGroupOpen} title="New tab group" onClose={() => setNewGroupOpen(false)}>
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <input
            type="text"
            autoFocus
            required
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group name (e.g. Research)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex flex-wrap gap-2">
            {GROUP_COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setGroupColorIdx(idx)}
                title={c.name}
                className="h-8 w-8 rounded-full transition-transform"
                style={{
                  backgroundColor: c.hex,
                  outline: groupColorIdx === idx ? '2.5px solid var(--bolt-text)' : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewGroupOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Create group
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Edit group modal */}
      <ModalSheet open={Boolean(editingGroup)} title="Edit group" onClose={() => setEditingGroup(null)}>
        {editingGroup && (
          <div className="space-y-4">
            <input
              type="text"
              value={editingGroup.name}
              onChange={(e) => {
                renameGroup(editingGroup.id, e.target.value);
                setEditingGroup({ ...editingGroup, name: e.target.value });
              }}
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
            <div className="flex flex-wrap gap-2">
              {GROUP_COLORS.map((c, idx) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setGroupColor(editingGroup.id, idx);
                    setEditingGroup({ ...editingGroup, color: idx });
                  }}
                  title={c.name}
                  className="h-8 w-8 rounded-full"
                  style={{
                    backgroundColor: c.hex,
                    outline: editingGroup.color === idx ? '2.5px solid var(--bolt-text)' : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  deleteGroup(editingGroup.id);
                  setEditingGroup(null);
                }}
                className="rounded-xl px-4 py-2 text-sm font-medium"
                style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: 'var(--bolt-danger)' }}
              >
                Delete group
              </button>
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Move tab to group modal */}
      <ModalSheet open={Boolean(assignTabId)} title="Move to group" onClose={() => setAssignTabId(null)}>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              if (assignTabId) moveTabToGroup(assignTabId, null);
              setAssignTabId(null);
            }}
            className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm"
          >
            Ungrouped
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                if (assignTabId) moveTabToGroup(assignTabId, g.id);
                setAssignTabId(null);
              }}
              className="bolt-btn-ghost flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-medium"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: GROUP_COLORS[g.color]?.hex || '#42A5F5' }}
              />
              {g.name}
            </button>
          ))}
        </div>
      </ModalSheet>

      <ModalSheet
        open={Boolean(confirmCloseTab)}
        title="Close tab?"
        onClose={() => setConfirmCloseTab(null)}
      >
        {confirmCloseTab && (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
              Close <span className="font-semibold" style={{ color: 'var(--bolt-text)' }}>{confirmCloseTab.title || 'this tab'}</span>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmCloseTab(null)}
                className="bolt-btn-ghost px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  closeTab(confirmCloseTab.id);
                  setConfirmCloseTab(null);
                }}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--bolt-danger)' }}
              >
                Close tab
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
