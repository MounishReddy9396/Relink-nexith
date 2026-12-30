import { Gift, ShoppingCart, Truck, IndianRupee } from 'lucide-react';
import type { Match } from '@/types';
import { matchTotal } from '@/types';
import { Card } from './ui';

export function DashboardTab({ matches }: { matches: Match[] }) {
  const delivered = matches.filter((m) => (m?.status || '') === 'Delivered');
  const deliveredFood = delivered.filter((m) => m?.category === 'Food').reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const deliveredClothes = delivered.filter((m) => m?.category === 'Clothes').reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const deliveredEdu = delivered.filter((m) => m?.category === 'Education').reduce((s, m) => s + (m?.quantityFilled || 0), 0);

  const freeRescued = matches.filter((m) => (m?.listingType || 'free') === 'free').reduce((s, m) => s + (m?.quantityFilled || 0), 0);
  const commercialOrders = matches.filter((m) => m?.listingType === 'commercial').length;
  const activeHandovers = matches.filter((m) => m?.status && m.status !== 'Delivered').length;
  const totalValue = matches.reduce((s, m) => s + matchTotal(m), 0);

  return (
    <div className="space-y-8">
      {/* KPI bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Gift} label="Free Items Rescued" value={String(freeRescued)} tone="emerald" />
        <KpiCard icon={ShoppingCart} label="Commercial Orders" value={String(commercialOrders)} tone="indigo" />
        <KpiCard icon={Truck} label="Active Handovers" value={String(activeHandovers)} tone="sky" />
        <KpiCard icon={IndianRupee} label="Total Value Mobilized" value={`₹${totalValue.toLocaleString('en-IN')}`} tone="amber" />
      </div>

      {/* Category totals */}
      <div className="grid gap-5 sm:grid-cols-3">
        {[
          { label: 'Food', value: deliveredFood, ring: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
          { label: 'Clothes', value: deliveredClothes, ring: 'bg-sky-50 border-sky-200', text: 'text-sky-700' },
          { label: 'Education', value: deliveredEdu, ring: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
        ].map(({ label, value, ring, text }) => (
          <div key={label} className={`rounded-2xl border p-6 text-center shadow-sm ${ring}`}>
            <p className={`text-5xl font-bold tracking-tight ${text}`}>{value}</p>
            <p className="mt-1 text-sm font-medium text-gray-600">{label} items delivered</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Recent deliveries
        </h2>
        {delivered.length === 0 ? (
          <Card>
            <p className="text-sm text-gray-500">
              No deliveries marked as complete yet. Move matches to “Delivered” in the
              Delivery Tracker and they will be counted here.
            </p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {delivered.map((m) => (
              <Card key={m.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-gray-900">
                    {m?.requestName || 'Item'} → {m?.receiverName || 'Receiver'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {(m?.donationNames || []).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-sm font-semibold text-emerald-700">
                    {m?.quantityFilled || 0} {m?.category?.toLowerCase() || ''} items
                  </span>
                  {m?.listingType === 'commercial' && (
                    <span className="text-xs text-indigo-600">₹{matchTotal(m)} paid</span>
                  )}
                </div>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Gift;
  label: string;
  value: string;
  tone: 'emerald' | 'indigo' | 'sky' | 'amber';
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    sky: 'bg-sky-50 text-sky-700 border-sky-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  } as const;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
