import { UtensilsCrossed, Shirt, GraduationCap } from 'lucide-react';
import type { Category, Match } from '@/types';
import { Card } from './ui';

const CONFIG: { key: Category; label: string; icon: typeof UtensilsCrossed; ring: string; text: string }[] = [
  { key: 'Food', label: 'Food', icon: UtensilsCrossed, ring: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  { key: 'Clothes', label: 'Clothes', icon: Shirt, ring: 'bg-sky-50 border-sky-200', text: 'text-sky-700' },
  { key: 'Education', label: 'Education', icon: GraduationCap, ring: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
];

export function DashboardTab({ matches }: { matches: Match[] }) {
  const delivered = matches.filter((m) => m.status === 'Delivered');
  const totals: Record<Category, number> = { Food: 0, Clothes: 0, Education: 0 };
  for (const m of delivered) {
    totals[m.category] += m.quantityFilled;
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-3">
        {CONFIG.map(({ key, label, icon: Icon, ring, text }) => (
          <div
            key={key}
            className={`rounded-2xl border p-6 text-center shadow-sm ${ring}`}
          >
            <Icon className={`mx-auto h-8 w-8 ${text}`} />
            <p className={`mt-3 text-5xl font-bold tracking-tight ${text}`}>
              {totals[key]}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-600">
              {label} items delivered
            </p>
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
                    {m.requestName} → {m.receiverName}
                  </p>
                  <p className="text-sm text-gray-500">
                    {m.donationNames.join(', ')}
                  </p>
                </div>
                <span className="text-sm font-semibold text-emerald-700">
                  {m.quantityFilled} {m.category.toLowerCase()} items
                </span>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
