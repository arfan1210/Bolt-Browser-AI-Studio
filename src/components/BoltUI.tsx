import React from 'react';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';

export function BoltSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        backgroundColor: checked ? 'var(--bolt-accent)' : 'var(--bolt-surface2)',
        border: checked ? '1px solid transparent' : '1px solid var(--bolt-outline)',
      }}
    >
      <span
        className="inline-block h-5 w-5 rounded-full shadow-sm"
        style={{
          transform: checked ? 'translateX(23px)' : 'translateX(3px)',
          backgroundColor: checked ? 'var(--bolt-accent-fg, #FFFFFF)' : 'var(--bolt-text-dim)',
          transition:
            'transform calc(220ms * var(--bolt-motion-scale)) var(--bolt-ease-spring), background-color calc(160ms * var(--bolt-motion-scale)) var(--bolt-ease-out)',
        }}
      />
    </button>
  );
}

export function ScreenHeader({
  title,
  onBack,
  actions,
}: {
  title: string;
  onBack: () => void;
  actions?: React.ReactNode;
}) {
  return (
    <header
      className="bolt-bar sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b px-4"
      style={{ borderColor: 'var(--bolt-outline)' }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="bolt-btn-ghost flex h-11 w-11 shrink-0 items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="truncate text-lg font-semibold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
          {title}
        </h1>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  trailing,
  chevron = false,
  danger = false,
  onClick,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  trailing?: React.ReactNode;
  chevron?: boolean;
  danger?: boolean;
  onClick?: () => void;
}) {
  const content = (
    <>
      {icon && (
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: danger ? 'rgba(239,68,68,0.12)' : 'var(--bolt-accent-soft)',
            color: danger ? 'var(--bolt-danger)' : 'var(--bolt-accent)',
          }}
        >
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div
          className="truncate text-[15px] font-medium"
          style={{ color: danger ? 'var(--bolt-danger)' : 'var(--bolt-text)' }}
        >
          {title}
        </div>
        {subtitle && (
          <div className="line-clamp-2 text-[13px] leading-snug" style={{ color: 'var(--bolt-text-dim)' }}>
            {subtitle}
          </div>
        )}
      </div>
      {value && (
        <span className="shrink-0 text-[13px] tabular-nums" style={{ color: 'var(--bolt-text-dim)' }}>
          {value}
        </span>
      )}
    </>
  );

  if (onClick && trailing) {
    return (
      <div className="flex w-full min-h-[58px] items-center gap-3.5 px-4 py-3 text-left transition-all duration-150 hover:bg-[var(--bolt-surface2)]">
        <button
          type="button"
          onClick={onClick}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left active:scale-[0.99]"
        >
          {content}
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {trailing}
          {chevron && (
            <button
              type="button"
              onClick={onClick}
              aria-label={title}
              className="flex shrink-0 cursor-pointer items-center justify-center"
            >
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />
            </button>
          )}
        </div>
      </div>
    );
  }

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full min-h-[58px] items-center gap-3.5 px-4 py-3 text-left transition-all duration-150 ${
        onClick ? 'hover:bg-[var(--bolt-surface2)] active:scale-[0.99] cursor-pointer' : ''
      }`}
    >
      {content}
      {trailing}
      {chevron && <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--bolt-text-dim)' }} />}
    </Tag>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="px-4 pt-5 pb-2 text-xs font-semibold tracking-wide"
      style={{ color: 'var(--bolt-accent)' }}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
        style={{ backgroundColor: 'var(--bolt-surface2)', color: 'var(--bolt-text-dim)' }}
      >
        {icon}
      </div>
      <div className="text-base font-semibold" style={{ color: 'var(--bolt-text)' }}>
        {title}
      </div>
      <p className="mt-1 max-w-xs text-sm" style={{ color: 'var(--bolt-text-dim)' }}>
        {subtitle}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ModalSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="bolt-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bolt-surface bolt-sheet-enter flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full" style={{ backgroundColor: 'var(--bolt-outline)' }} />
        </div>
        <div
          className="flex items-center justify-between border-b px-5 py-3"
          style={{ borderColor: 'var(--bolt-outline)' }}
        >
          <h2 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--bolt-text)' }}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
