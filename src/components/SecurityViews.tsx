import { useEffect, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useBolt } from '../state/BoltContext';
import { EmptyState, ModalSheet, ScreenHeader } from './BoltUI';
import {
  formatCode,
  generateTotp,
  looksLikeSecret,
  normalizeSecret,
  parseOtpAuth,
  secondsLeft,
  toOtpAuthUri,
} from '../lib/totp';
import { decryptSecret, encryptSecret } from '../lib/vaultCrypto';

export function AuthenticatorView() {
  const { totpAccounts, addTotpAccount, removeTotpAccount, goBackScreen, showToast } = useBolt();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [addOpen, setAddOpen] = useState(false);
  const [uriOrKey, setUriOrKey] = useState('');
  const [issuer, setIssuer] = useState('');
  const [account, setAccount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      const t = Date.now();
      if (!mounted) return;
      setNowMs(t);
      const next: Record<string, string> = {};
      for (const acc of totpAccounts) {
        const c = await generateTotp(acc.secret, acc.algorithm, acc.digits, acc.period, t);
        if (c) next[acc.id] = c;
      }
      if (mounted) setCodes(next);
    };
    refresh();
    const iv = window.setInterval(refresh, 1000);
    return () => {
      mounted = false;
      window.clearInterval(iv);
    };
  }, [totpAccounts]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const raw = uriOrKey.trim();
    if (raw.toLowerCase().startsWith('otpauth://')) {
      const parsed = parseOtpAuth(raw);
      if (!parsed) {
        setError('Invalid otpauth:// URI');
        return;
      }
      addTotpAccount({
        issuer: issuer.trim() || parsed.issuer,
        account: account.trim() || parsed.account,
        secret: parsed.secret,
        algorithm: parsed.algorithm,
        digits: parsed.digits,
        period: parsed.period,
      });
    } else {
      const norm = normalizeSecret(raw);
      if (!looksLikeSecret(norm)) {
        setError('Enter a valid Base32 setup key (at least 8 characters)');
        return;
      }
      addTotpAccount({
        issuer: issuer.trim(),
        account: account.trim() || 'Account',
        secret: norm,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
      });
    }
    setUriOrKey('');
    setIssuer('');
    setAccount('');
    setAddOpen(false);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Authenticator"
        onBack={goBackScreen}
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
          >
            <Plus className="h-4 w-4" /> Add 2FA
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl space-y-3">
          {totpAccounts.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="No 2FA accounts"
              subtitle="Add a Base32 setup key or paste an otpauth://totp/... URI. Codes are generated locally using Web Crypto HMAC."
              action={
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium"
                >
                  Add account
                </button>
              }
            />
          ) : (
            totpAccounts.map((acc) => {
              const left = secondsLeft(acc.period, nowMs);
              const pct = (left / acc.period) * 100;
              const code = codes[acc.id] || null;
              return (
                <div key={acc.id} className="bolt-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
                        {acc.issuer ? `${acc.issuer} · ${acc.account}` : acc.account}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!code) return;
                          try {
                            await navigator.clipboard.writeText(code);
                            showToast('Code copied');
                          } catch {
                            showToast(code);
                          }
                        }}
                        className="mt-1 font-mono text-3xl font-semibold tracking-wider tabular-nums"
                        style={{ color: left <= 5 ? 'var(--bolt-danger)' : 'var(--bolt-accent)' }}
                      >
                        {formatCode(code)}
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <span
                        className="font-mono text-xs font-semibold tabular-nums px-2"
                        style={{ color: left <= 5 ? 'var(--bolt-danger)' : 'var(--bolt-text-dim)' }}
                      >
                        {left}s
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const uri = toOtpAuthUri(acc);
                          try {
                            await navigator.clipboard.writeText(uri);
                            showToast('otpauth:// URI copied');
                          } catch {
                            showToast('Copy unavailable');
                          }
                        }}
                        title="Copy export URI"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTotpAccount(acc.id)}
                        aria-label="Delete 2FA account"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        style={{ color: 'var(--bolt-danger)' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bolt-surface2)' }}>
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: left <= 5 ? 'var(--bolt-danger)' : 'var(--bolt-accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ModalSheet open={addOpen} title="Add 2FA account" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--bolt-text-dim)' }}>
              Setup key or otpauth:// URI
            </label>
            <input
              type="text"
              required
              value={uriOrKey}
              onChange={(e) => setUriOrKey(e.target.value)}
              placeholder="JBSW Y3DP EHPK 3PXP  or  otpauth://totp/..."
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 font-mono text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              placeholder="Issuer (e.g. GitHub)"
              className="rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
            <input
              type="text"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="Account email"
              className="rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
          </div>
          {error && <p className="text-xs font-medium" style={{ color: 'var(--bolt-danger)' }}>{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Add account
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}

export function VaultView() {
  const {
    vaultEntries,
    vaultUnlocked,
    vaultPassphrase,
    unlockVault,
    lockVault,
    addVaultEntry,
    removeVaultEntry,
    goBackScreen,
    showToast,
  } = useBolt();

  const [passInput, setPassInput] = useState('');
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [host, setHost] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [search, setSearch] = useState('');

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.length < 4) {
      showToast('Use at least 4 characters');
      return;
    }
    unlockVault(passInput);
    setPassInput('');
  };

  const handleReveal = async (id: string, cipher: string) => {
    if (revealed[id]) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    if (!vaultPassphrase) return;
    const plain = await decryptSecret(cipher, vaultPassphrase);
    if (plain === null) {
      showToast('Wrong passphrase for this entry');
      return;
    }
    setRevealed((prev) => ({ ...prev, [id]: plain }));
  };

  const handleCopy = async (cipher: string) => {
    if (!vaultPassphrase) return;
    const plain = await decryptSecret(cipher, vaultPassphrase);
    if (plain === null) {
      showToast('Wrong passphrase for this entry');
      return;
    }
    try {
      await navigator.clipboard.writeText(plain);
      showToast('Password copied');
    } catch {
      showToast('Copy unavailable');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultPassphrase || !host.trim() || !pass) return;
    const cipherPass = await encryptSecret(pass, vaultPassphrase);
    addVaultEntry({ host: host.trim().toLowerCase(), user: user.trim(), cipherPass });
    setHost('');
    setUser('');
    setPass('');
    setAddOpen(false);
  };

  const filtered = vaultEntries.filter((e) => {
    const q = search.trim().toLowerCase();
    return !q || e.host.includes(q) || e.user.toLowerCase().includes(q);
  });

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bolt-bg)' }}>
      <ScreenHeader
        title="Password vault"
        onBack={goBackScreen}
        actions={
          vaultUnlocked && (
            <>
              <button
                type="button"
                onClick={lockVault}
                className="bolt-btn-ghost flex h-9 items-center gap-1.5 px-3 text-xs font-medium"
              >
                <Lock className="h-3.5 w-3.5" /> Lock
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="bolt-btn-accent flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </>
          )
        }
      />

      <div className="flex-1 overflow-y-auto px-4 py-6">
        {!vaultUnlocked ? (
          <form onSubmit={handleUnlock} className="bolt-surface mx-auto max-w-sm space-y-4 p-6 text-center">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'var(--bolt-accent-soft)', color: 'var(--bolt-accent)' }}
            >
              <KeyRound className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--bolt-text)' }}>
                Unlock vault
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                Entries are encrypted locally with AES-256-GCM using your session passphrase.
                {vaultEntries.length > 0 ? ` (${vaultEntries.length} saved)` : ''}
              </p>
            </div>
            <input
              type="password"
              autoFocus
              required
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Vault passphrase"
              className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
              style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
            />
            <button type="submit" className="bolt-btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium">
              <Unlock className="h-4 w-4" /> Unlock
            </button>
          </form>
        ) : (
          <div className="mx-auto max-w-2xl space-y-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter saved logins…"
              className="bolt-surface2 w-full px-3 py-2 text-sm outline-none"
              style={{ color: 'var(--bolt-text)' }}
            />
            {filtered.length === 0 ? (
              <EmptyState
                icon={<KeyRound className="h-6 w-6" />}
                title="No saved logins"
                subtitle="Store encrypted site credentials locally."
              />
            ) : (
              filtered.map((entry) => (
                <div key={entry.id} className="bolt-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
                        {entry.host}
                      </div>
                      <div className="truncate text-xs" style={{ color: 'var(--bolt-text-dim)' }}>
                        {entry.user || '(no username)'}
                      </div>
                      <div className="mt-1 font-mono text-xs" style={{ color: 'var(--bolt-accent)' }}>
                        {revealed[entry.id] ?? '••••••••••••'}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleReveal(entry.id, entry.cipherPass)}
                        title={revealed[entry.id] ? 'Hide' : 'Reveal'}
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                      >
                        {revealed[entry.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.cipherPass)}
                        title="Copy password"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeVaultEntry(entry.id)}
                        aria-label="Delete entry"
                        className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
                        style={{ color: 'var(--bolt-danger)' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <ModalSheet open={addOpen} title="Add login" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3">
          <input
            type="text"
            required
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="Site host (e.g. github.com)"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="text"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="Username or email"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <input
            type="password"
            required
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none"
            style={{ borderColor: 'var(--bolt-outline)', color: 'var(--bolt-text)' }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="bolt-btn-ghost px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" className="bolt-btn-accent rounded-xl px-4 py-2 text-sm font-medium">
              Encrypt & Save
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
