import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  HandHeart,
  Gift,
  ClipboardList,
  Truck,
  BarChart3,
  RefreshCw,
  CloudOff,
  Leaf,
  Recycle,
  PackageCheck,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Donation, Match, Request } from '@/types';
import { CATEGORIES } from '@/types';
import { DonorTab } from '@/components/DonorTab';
import { ReceiverTab } from '@/components/ReceiverTab';
import { TrackerTab } from '@/components/TrackerTab';
import { DashboardTab } from '@/components/DashboardTab';

type Role = 'Donor' | 'Receiver' | 'Volunteer';

const ROLES: { key: Role; icon: typeof Gift; blurb: string }[] = [
  { key: 'Donor', icon: Gift, blurb: 'Give items to the network' },
  { key: 'Receiver', icon: ClipboardList, blurb: 'Request and claim items' },
  { key: 'Volunteer', icon: Truck, blurb: 'Track and deliver matches' },
];

const TABS = [
  { key: 'donor', label: 'Donor', icon: Gift, roles: ['Donor'] as Role[] },
  { key: 'receiver', label: 'Receiver', icon: ClipboardList, roles: ['Receiver'] as Role[] },
  { key: 'tracker', label: 'Delivery Tracker', icon: Truck, roles: ['Volunteer'] as Role[] },
  {
    key: 'dashboard',
    label: 'Impact Dashboard',
    icon: BarChart3,
    roles: ['Donor', 'Receiver', 'Volunteer'] as Role[],
  },
];

const CO2_PER_ITEM_KG = 2.5;

export default function App() {
  const [role, setRole] = useState<Role>('Donor');
  const [tab, setTab] = useState('donor');
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

  function switchRole(next: Role) {
    setRole(next);
    setTab(TABS.find((t) => t.roles.includes(next))!.key);
  }

  const visibleTabs = TABS.filter((t) => t.roles.includes(role));

  const ticker = useMemo(() => {
    const delivered = matches.filter((m) => m.status === 'Delivered');
    const rescued = delivered.reduce((s, m) => s + m.quantityFilled, 0);
    return {
      rescued,
      co2: Math.round(rescued * CO2_PER_ITEM_KG),
      active: matches.filter((m) => m.status !== 'Delivered').length,
    };
  }, [matches]);

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      {/* Role switcher */}
      <div className="glass-strong sticky top-0 z-40 border-b border-emerald-400/20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-200/80">
            <HandHeart className="h-5 w-5 text-emerald-300" />
            Demo as:
          </div>
          <div className="flex gap-2">
            {ROLES.map(({ key, icon: Icon, blurb }) => (
              <button
                key={key}
                type="button"
                onClick={() => switchRole(key)}
                title={blurb}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
                  role === key
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30'
                    : 'glass text-emerald-200/70 hover:scale-105 hover:text-emerald-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live ticker */}
      <div className="overflow-hidden border-b border-emerald-400/15 bg-emerald-950/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
            <PackageCheck className="h-4 w-4" />
            {ticker.rescued.toLocaleString()} resources rescued
          </span>
          <span className="inline-flex items-center gap-2 text-teal-300">
            <Leaf className="h-4 w-4" />
            {ticker.co2.toLocaleString()} kg CO2 prevented
          </span>
          <span className="inline-flex items-center gap-2 text-sky-300">
            <Truck className="h-4 w-4" />
            {ticker.active} active {ticker.active === 1 ? 'rescue' : 'rescues'}
          </span>
          <span className="inline-flex items-center gap-2 text-amber-300">
            <Recycle className="h-4 w-4" />
            {CATEGORIES.length} resource categories live
          </span>
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-emerald-400/15">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
                RELINK
              </h1>
              <p className="mt-1 text-sm text-emerald-200/50">
                Smart Community Resource Rescue Network
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium">
              {connected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Live · Firebase connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-red-300">
                  <CloudOff className="h-3.5 w-3.5" />
                  Offline · check connection
                </span>
              )}
              {loading && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-emerald-200/60">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Loading data...
                </span>
              )}
            </div>
          </div>

          {/* Tabs (desktop) */}
          <nav className="mt-5 hidden gap-1 overflow-x-auto md:flex">
            {visibleTabs.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'border-emerald-400 text-emerald-300'
                      : 'border-transparent text-emerald-200/50 hover:text-emerald-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {tab === 'donor' && <DonorTab donations={donations} />}
        {tab === 'receiver' && (
          <ReceiverTab requests={requests} donations={donations} />
        )}
        {tab === 'tracker' && <TrackerTab matches={matches} />}
        {tab === 'dashboard' && (
          <DashboardTab matches={matches} donations={donations} requests={requests} />
        )}
      </main>

      {/* Mobile bottom bar */}
      <nav className="glass-strong fixed inset-x-0 bottom-0 z-40 border-t border-emerald-400/20 md:hidden">
        <div className="flex">
          {visibleTabs.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-emerald-300' : 'text-emerald-200/50'
                }`}
              >
                <Icon className={`h-5 w-5 transition-transform ${active ? 'scale-110' : ''}`} />
                {label.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
