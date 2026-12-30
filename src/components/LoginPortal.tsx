import { useState } from 'react';
import {
  Gift,
  ClipboardList,
  Truck,
  ShieldCheck,
  Sparkles,
  LogOut,
  HeartHandshake,
  Loader2,
  Lock,
} from 'lucide-react';
import type { Role } from '@/types';
import {
  DEMO_ACCOUNTS,
  quickLogin,
  loginWithEmail,
  registerWithEmail,
  guestLogin,
} from '@/lib/session';

const ROLE_META: Record<Role, { label: string; icon: typeof Gift; blurb: string; ring: string }> = {
  donor: { label: 'Donor', icon: Gift, blurb: 'Post free or commercial listings', ring: 'hover:border-emerald-400 hover:shadow-emerald-100' },
  receiver: { label: 'Receiver', icon: ClipboardList, blurb: 'Browse listings and claim orders', ring: 'hover:border-sky-400 hover:shadow-sky-100' },
  agent: { label: 'Delivery Agent', icon: Truck, blurb: 'Minimalist dispatch screen', ring: 'hover:border-amber-400 hover:shadow-amber-100' },
  admin: { label: 'Admin Master', icon: ShieldCheck, blurb: 'Passcode-protected master control', ring: 'hover:border-violet-400 hover:shadow-violet-100' },
};

export function LoginPortal({
  onSession,
}: {
  onSession: (role: Role, userId: string, name: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rolePick, setRolePick] = useState<Role>('receiver');

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (err) {
      console.error(err);
      setError('Sign-in failed. Check your connection and try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30">
            <HeartHandshake className="h-7 w-7 text-white" />
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-white">
            <span className="text-emerald-400">RE</span>LINK
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Smart Community Resource Rescue Network — private, role-based access
          </p>
        </div>

        <div className="glass rounded-3xl border border-white/10 p-6 shadow-2xl sm:p-8">
          <p className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-300">
            <Sparkles className="h-4 w-4" />
            Judge Demo Accounts — 1-click access
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const meta = ROLE_META[acc.role];
              const Icon = meta.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => run(acc.role, () => onSession(acc.role, '', acc.name).then(() => quickLogin(acc)).then(() => undefined))}
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300 transition group-hover:scale-110">
                    {busy === acc.role ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </span>
                  <span>
                    <span className="block font-semibold text-white">{meta.label}</span>
                    <span className="block text-xs text-slate-400">{meta.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
            <span className="h-px flex-1 bg-white/10" />
            or
            <span className="h-px flex-1 bg-white/10" />
          </div>

          {!showEmail ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowEmail(true)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                Sign in with email
              </button>
              <button
                type="button"
                onClick={() => run('guest', async () => {
                  const s = await guestLogin();
                  await onSession(s.role, s.userId, s.name);
                })}
                disabled={busy !== null}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
              >
                {busy === 'guest' ? 'Loading...' : 'Continue as guest'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(ROLE_META) as Role[]).map((r) => {
                  const Meta = ROLE_META[r];
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRolePick(r)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        rolePick === r
                          ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
                          : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {Meta.label}
                    </button>
                  );
                })}
              </div>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400/50"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400/50"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => run('login', async () => {
                    const s = await loginWithEmail(email, password);
                    await onSession(s.role, s.userId, s.name);
                  })}
                  disabled={busy !== null || !email || !password}
                  className="flex-1 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {busy === 'login' ? 'Signing in...' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => run('register', async () => {
                    const s = await registerWithEmail(email, password, rolePick);
                    await onSession(s.role, s.userId, s.name);
                  })}
                  disabled={busy !== null || !email || !password}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 disabled:opacity-50"
                >
                  {busy === 'register' ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </div>
          )}

          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
            <Lock className="h-3 w-3" />
            Each role sees only its own private data. Shared links never expose orders or OTPs.
          </p>
        </div>
      </div>
    </div>
  );
}

export function HeaderSession({
  name,
  role,
  onSwitch,
  onLogout,
}: {
  name: string;
  role: Role;
  onSwitch: () => void;
  onLogout: () => void;
}) {
  const meta = ROLE_META[role];
  const Icon = meta.icon;
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        <Icon className="h-3.5 w-3.5" />
        {meta.label} · {name}
      </span>
      <button
        type="button"
        onClick={onSwitch}
        title="Switch role"
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
      >
        Switch
      </button>
      <button
        type="button"
        onClick={onLogout}
        title="Sign out"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
