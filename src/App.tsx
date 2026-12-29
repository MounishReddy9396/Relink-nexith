import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  HandHeart,
  Gift,
  ClipboardList,
  Truck,
  BarChart3,
  RefreshCw,
  CloudOff,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Donation, Match, Request } from '@/types';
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-emerald-50/60 text-gray-900">
      {/* Role switcher */}
      <div className="bg-emerald-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-100">
            <HandHeart className="h-5 w-5" />
            Demo as:
          </div>
          <div className="flex gap-2">
            {ROLES.map(({ key, icon: Icon, blurb }) => (
              <button
                key={key}
                type="button"
                onClick={() => switchRole(key)}
                title={blurb}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  role === key
                    ? 'bg-white text-emerald-900 shadow'
                    : 'bg-emerald-800 text-emerald-100 hover:bg-emerald-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-emerald-100 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                <span className="text-emerald-700">RE</span>LINK
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Smart Community Resource Rescue Network
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium">
              {connected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Live · Firebase connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700">
                  <CloudOff className="h-3.5 w-3.5" />
                  Offline · check connection
                </span>
              )}
              {loading && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-gray-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Loading data...
                </span>
              )}
            </div>
          </div>

          {/* Tabs */}
          <nav className="mt-5 flex gap-1 overflow-x-auto">
            {visibleTabs.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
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
        {tab === 'dashboard' && <DashboardTab matches={matches} />}
      </main>

      <footer className="border-t border-emerald-100 bg-white py-6 text-center text-xs text-gray-400">
        RELINK · connecting surplus with need, together
      </footer>
    </div>
  );
}
