import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  RefreshCw,
  CloudOff,
  HeartHandshake,
  LogOut,
  Repeat,
  Loader2,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Donation, Match, Request, Role } from '@/types';
import { loadSession, saveSession } from '@/lib/session';
import { DonorView } from '@/components/DonorView';
import { ReceiverView } from '@/components/ReceiverView';
import { AgentView } from '@/components/AgentView';
import { AdminView } from '@/components/AdminView';
import { LoginPortal, HeaderSession } from '@/components/LoginPortal';

const ROLE_TABS: Record<Role, { label: string; icon: string }[]> = {
  donor: [{ label: 'Donor', icon: 'Gift' }],
  receiver: [{ label: 'Receiver', icon: 'ClipboardList' }],
  agent: [{ label: 'Dispatch', icon: 'Truck' }],
  admin: [{ label: 'Admin Analytics', icon: 'BarChart3' }],
};

interface Session {
  role: Role;
  userId: string;
  name: string;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSession(loadSession());
    function subscribe<T>(name: string, setter: (rows: T[]) => void) {
      return onSnapshot(
        query(collection(db, name), orderBy('createdAt', 'asc')),
        (snap) => {
          setter(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
          setConnected(true);
          setLoading(false);
        },
        (err) => {
          console.error(err);
          setConnected(false);
          setLoading(false);
        },
      );
    }
    const unsubs = [
      subscribe<Donation>('donations', setDonations),
      subscribe<Request>('requests', setRequests),
      subscribe<Match>('matches', setMatches),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  async function enterSession(s: Session) {
    saveSession(s);
    setSession(s);
  }

  function logout() {
    saveSession(null);
    setSession(null);
  }

  if (!session) {
    return (
      <LoginPortal
        onSession={async (role, userId, name) => {
          // quickLogin runs inside the portal; here we just persist the role mapping.
          await enterSession({ role, userId: userId || `${role}-demo`, name });
        }}
      />
    );
  }

  const role = session?.role || 'receiver';
  const tabs = ROLE_TABS[role] || ROLE_TABS.receiver;
  const activeTab = tabs[0]?.label || 'Receiver';

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      {/* Sticky glassmorphism navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                <span className="text-emerald-600">RE</span>LINK
              </h1>
              <p className="-mt-0.5 text-[11px] text-slate-500">
                Role-Based Resource Rescue &amp; Social Commerce
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {connected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Live
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                <CloudOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}
            {loading && <RefreshCw className="h-4 w-4 animate-spin text-slate-400" />}
            <HeaderSession
              name={session?.name || 'User'}
              role={role}
              onSwitch={() => {
                // Quick switch cycles through demo accounts.
                logout();
              }}
              onLogout={logout}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">{activeTab}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {role === 'donor' && 'Post free donations or commercial listings. Only you see your data.'}
            {role === 'receiver' && 'Browse nearby listings, claim instantly or pay via UPI.'}
            {role === 'agent' && 'Minimalist dispatch screen — verify OTP to unlock each route.'}
            {role === 'admin' && 'Master control: platform KPIs, users and moderation.'}
          </p>
        </div>

        {role === 'donor' && (
          <DonorView donations={donations} userId={session?.userId || 'demo-user'} userName={session?.name || 'Donor'} />
        )}
        {role === 'receiver' && (
          <ReceiverView
            donations={donations}
            matches={matches}
            userId={session?.userId || 'demo-user'}
            userName={session?.name || 'Receiver'}
          />
        )}
        {role === 'agent' && <AgentView matches={matches} userId={session?.userId || 'demo-agent'} />}
        {role === 'admin' && (
          <AdminView matches={matches} userCount={new Set([...donations.map((d) => d?.ownerId || 'demo-user'), ...matches.map((m) => m?.ownerId || 'demo-user')]).size} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        RELINK · connecting surplus with need, together
      </footer>
      {/* Unused icons kept imported for tab rendering parity */}
      <span className="hidden">
        <Repeat className="h-3 w-3" />
        <LogOut className="h-3 w-3" />
        <Loader2 className="h-3 w-3" />
      </span>
    </div>
  );
}
