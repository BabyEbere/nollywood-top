import { Lock } from 'lucide-react';
import { type FormEvent } from 'react';
import { HeadMeta } from '../../components/HeadMeta';

interface ControlAuthGateProps {
  requiresSetup: boolean;
  authMode: 'env_passcode' | 'claimed_account' | 'unclaimed';
  adminAccount: { name: string; email: string; createdAt?: string } | null;
  baseStatus: { configured: boolean; keyType: string };
  authName: string;
  setAuthName: (v: string) => void;
  authEmail: string;
  setAuthEmail: (v: string) => void;
  authPassword: string;
  setAuthPassword: (v: string) => void;
  authConfirm: string;
  setAuthConfirm: (v: string) => void;
  authBusy: boolean;
  authError: string;
  onSubmit: (e: FormEvent) => void;
}

export function ControlAuthGate({
  requiresSetup,
  authMode,
  adminAccount,
  baseStatus,
  authName,
  setAuthName,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authConfirm,
  setAuthConfirm,
  authBusy,
  authError,
  onSubmit,
}: ControlAuthGateProps) {
  const showEmailField =
    requiresSetup || (authMode !== 'env_passcode' && Boolean(adminAccount?.email));

  return (
    <>
      <HeadMeta
        title="Editorial Control Studio | Nollywood.top"
        description="Private editorial studio for Nollywood.top."
        canonicalPath="/control-nwood"
        robots="noindex, nofollow"
      />
      <main className="flex min-h-screen items-center justify-center px-4 py-14 sm:px-6">
        <div className="admin-v40-card w-full max-w-lg rounded-[28px] p-8 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E898C8]/30 bg-[#E898C8]/12 px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#F2A7D4]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{requiresSetup ? 'One-Time Admin Setup' : 'Private Control Centre'}</span>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 font-mono text-[11px] ${
                baseStatus.keyType === 'secret'
                  ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                  : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
              }`}
            >
              {baseStatus.keyType === 'secret'
                ? 'Base DB · Secret Key Ready'
                : baseStatus.configured
                  ? `Base DB · ${baseStatus.keyType} key`
                  : 'Base DB · Preview Memory'}
            </span>
          </div>

          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#F4EFF4]">
            {requiresSetup ? 'Open Admin Account' : 'Control Nwood Sign In'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#F4EFF4]/65">
            {requiresSetup
              ? 'One-time setup: open your editorial admin account below. Credentials are scrypt-hashed and persisted to Base by PookieTech (admin_settings), locking this form permanently.'
              : adminAccount?.name
                ? `Signed claim for ${adminAccount.name}. Enter your admin credentials to unlock the studio.`
                : 'Enter your editorial password to manage 1,000+ word pSEO guides, AI audits, cast portraits, and YouTube sync.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {authError}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {requiresSetup && (
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-[#F4EFF4]/85">
                  Admin Full Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g. Chidi Okafor"
                  autoComplete="name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="admin-v40-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#E898C8]"
                />
              </div>
            )}

            {showEmailField && (
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#F4EFF4]/85">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  placeholder="admin@nollywood.top"
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="admin-v40-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#E898C8]"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#F4EFF4]/85">
                {requiresSetup ? 'Create Password (min 6 chars)' : 'Admin Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={6}
                autoComplete={requiresSetup ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="admin-v40-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#E898C8]"
              />
            </div>

            {requiresSetup && (
              <div>
                <label htmlFor="admin-confirm" className="block text-xs font-medium text-[#F4EFF4]/85">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={authConfirm}
                  onChange={(e) => setAuthConfirm(e.target.value)}
                  className="admin-v40-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#E898C8]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full min-h-11 rounded-full bg-[#E898C8] px-5 py-2.5 text-sm font-semibold text-[#140D12] shadow-[0_12px_28px_-8px_rgba(232,152,200,0.45)] transition-all hover:bg-[#F2A7D4] disabled:opacity-60"
            >
              {authBusy
                ? 'Verifying...'
                : requiresSetup
                  ? 'Open Admin Account & Enter Studio'
                  : 'Sign In to Control Studio'}
            </button>
          </form>
        </div>
      </main>
    </>
  );
}

