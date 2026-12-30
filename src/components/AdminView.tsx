import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Gift,
  ShoppingCart,
  Leaf,
  IndianRupee,
  ShieldCheck,
  Lock,
  Users,
  Loader2,
} from 'lucide-react';
import type { Category, Match } from '@/types';
import { CATEGORIES, ADMIN_PASSCODE, matchTotal } from '@/types';
import { Card, inputClass, ListingPill } from './ui';

const CO2_PER_ITEM_KG = 2.5;

export function AdminView({
  matches,
  userCount,
}: {
  matches: Match[];
  userCount: number;
}) {
  const { unlocked, checking, error, submit, pass, setPass } = useGate();

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-sm">
        <Card className="p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
            <Lock className="h-7 w-7 text-violet-700" />
          </span>
          <h2 className="text-lg font-bold text-gray-900">Admin Master Control</h2>
          <p className="mt-1 text-sm text-gray-500">
            Restricted area. Enter the admin passcode to view platform analytics.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="mt-5 space-y-3"
          >
            <input
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="Admin passcode"
              type="password"
              className={inputClass}
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={checking || !pass}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
            >
              {checking && <Loader2 className="h-4 w-4 animate-spin" />}
              Unlock Admin
            </button>
          </form>
        </Card>
      </div>
    );
  }

  const delivered = matches.filter((m) => (m?.status || '') === 'Delivered');
  const freeRescued = delivered
    .filter((m) => (m?.listingType || 'free') === 'free')
    .reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const commercialOrders = matches.filter((m) => m?.listingType === 'commercial').length;
  const totalItems = delivered.reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const co2 = Math.round(totalItems * CO2_PER_ITEM_KG);
  const revenue = matches.reduce((s, m) => s + matchTotal(m), 0);

  const chartData: { name: Category; value: number }[] = CATEGORIES.map((c) => ({
    name: c,
    value: delivered.filter((m) => m?.category === c).reduce((s, m) => s + (m?.quantityFilled || 0), 0),
  }));
  const COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-semibold text-gray-900">Global Analytics</h2>
          <p className="text-xs text-gray-500">
            Platform-wide KPIs · {userCount} registered {userCount === 1 ? 'user' : 'users'}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Gift} label="Free Items Rescued" value={String(freeRescued)} tone="emerald" />
        <Kpi icon={ShoppingCart} label="Commercial Orders" value={String(commercialOrders)} tone="indigo" />
        <Kpi icon={Leaf} label="CO₂ & Waste Saved" value={`${co2.toLocaleString()} kg`} tone="teal" />
        <Kpi icon={IndianRupee} label="Total Value Mobilized" value={`₹${revenue.toLocaleString('en-IN')}`} tone="amber" />
      </div>

      <Card>
        <h3 className="mb-4 font-semibold text-gray-900">Category Impact</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} stroke="#cbd5e1" interval={0} />
            <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} stroke="#cbd5e1" />
            <Tooltip
              contentStyle={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
              }}
            />
            <Bar dataKey="value" radius={[8, 8, 0, 0]}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
          <Users className="h-4 w-4 text-slate-400" />
          All platform transactions
        </h3>
        {matches.length === 0 ? (
          <p className="text-sm text-gray-500">No transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-4">Item</th>
                  <th className="py-2 pr-4">Receiver</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={m.id} className="border-b border-slate-50">
                    <td className="py-2 pr-4 font-medium text-gray-900">{m?.requestName || '—'}</td>
                    <td className="py-2 pr-4 text-gray-500">{m?.receiverName || '—'}</td>
                    <td className="py-2 pr-4">
                      <ListingPill listingType={m?.listingType || 'free'} price={m?.price ?? 0} />
                    </td>
                    <td className="py-2 pr-4 text-gray-500">
                      {m?.listingType === 'commercial'
                        ? m?.paymentStatus === 'Paid'
                          ? `Paid · ${m?.transactionId || ''}`
                          : 'Pending'
                        : 'Free'}
                    </td>
                    <td className="py-2 pr-4 font-medium text-gray-900">₹{matchTotal(m)}</td>
                    <td className="py-2 text-slate-600">{m?.status || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// Gate state kept local so the passcode never leaves this file.
function useGate() {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pass, setPass] = useState('');
  function submit() {
    setChecking(true);
    setTimeout(() => {
      if (pass === ADMIN_PASSCODE) {
        setUnlocked(true);
        setError(null);
      } else {
        setError('Incorrect passcode.');
      }
      setChecking(false);
    }, 800);
  }
  return { unlocked, checking, error, submit, pass, setPass };
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Gift;
  label: string;
  value: string;
  tone: 'emerald' | 'indigo' | 'teal' | 'amber';
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  } as const;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tracking-tight text-gray-900">{value}</p>
          <p className="text-xs font-medium text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
