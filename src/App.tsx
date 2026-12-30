import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Gift,
  ClipboardList,
  Truck,
  BarChart3,
  RefreshCw,
  CloudOff,
  HeartHandshake,
  IndianRupee,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Donation, Match, Request } from '@/types';
import { matchTotal } from '@/types';
import { DonorTab } from '@/components/DonorTab';
import { ReceiverTab } from '@/components/ReceiverTab';
import { TrackerTab } from '@/components/TrackerTab';
import { DashboardTab } from '@/components/DashboardTab';

const TABS = [
  { key: 'donor', label: 'Donor', icon: Gift },
  { key: 'receiver', label: 'Receiver', icon: ClipboardList },
  { key: 'tracker', label: 'Delivery Tracker', icon: Truck },
  { key: 'dashboard', label: 'Impact Dashboard', icon: BarChart3 },
];

export default function App() {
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

  const freeRescued = matches
    .filter((m) => (m?.listingType || 'free') === 'free')
    .reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const totalValue = matches.reduce((s, m) => s + matchTotal(m), 0);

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
                Smart Community Resource Rescue Network
              </p>
            </div>
          </div>

          <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-2 md:w-auto">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="order-2 flex items-center gap-2 md:order-3">
            <span className="hidden items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 sm:inline-flex">
              <IndianRupee className="h-3 w-3" />
              ₹{totalValue.toLocaleString('en-IN')} mobilized
            </span>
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
            {loading && (
              <RefreshCw className="h-4 w-4 animate-spin text-slate-400" />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Community Rescue Feed
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {freeRescued} free items rescued so far — donate freely or list commercially.
          </p>
        </div>

        {tab === 'donor' && <DonorTab donations={donations} />}
        {tab === 'receiver' && (
          <ReceiverTab requests={requests} donations={donations} matches={matches} />
        )}
        {tab === 'tracker' && <TrackerTab matches={matches} />}
        {tab === 'dashboard' && <DashboardTab matches={matches} />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        RELINK · connecting surplus with need, together
      </footer>
    </div>
  );
}
