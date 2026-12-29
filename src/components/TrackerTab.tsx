import { updateDoc, doc } from 'firebase/firestore';
import { Truck, PackageCheck, Home } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Match, MatchStatus } from '@/types';
import { Card, CategoryBadge, EmptyState, UrgencyBadge } from './ui';

const FLOW: MatchStatus[] = ['Matched', 'Collected', 'Delivered'];

const STATUS_STYLES: Record<MatchStatus, string> = {
  Matched: 'bg-amber-100 text-amber-800 border-amber-200',
  Collected: 'bg-sky-100 text-sky-800 border-sky-200',
  Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function TrackerTab({ matches }: { matches: Match[] }) {
  async function advance(match: Match) {
    const next = FLOW[FLOW.indexOf(match.status) + 1];
    if (!next) return;
    try {
      await updateDoc(doc(db, 'matches', match.id), { status: next });
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Matched deliveries ({matches.length})
      </h2>
      {matches.length === 0 ? (
        <EmptyState
          title="Nothing in transit yet"
          hint="Create a match in the Receiver tab and it will show up here."
        />
      ) : (
        matches.map((m) => (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-gray-900">
                    {m.requestName} → {m.receiverName}
                  </p>
                  <CategoryBadge category={m.category} />
                  <UrgencyBadge urgency={m.urgency} />
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {m.quantityFilled} of {m.quantityNeeded} items · from:{' '}
                  {m.donationNames.join(', ')}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[m.status]}`}
                >
                  {m.status}
                </span>
                <StatusMeter status={m.status} />
                {m.status !== 'Delivered' ? (
                  <button
                    type="button"
                    onClick={() => advance(m)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    {m.status === 'Matched' ? (
                      <>
                        <Truck className="h-4 w-4" /> Mark Collected
                      </>
                    ) : (
                      <>
                        <Home className="h-4 w-4" /> Mark Delivered
                      </>
                    )}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
                    <PackageCheck className="h-4 w-4" /> Complete
                  </span>
                )}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

function StatusMeter({ status }: { status: MatchStatus }) {
  const activeIndex = FLOW.indexOf(status);
  return (
    <div className="flex items-center gap-1">
      {FLOW.map((step, i) => (
        <div
          key={step}
          className={`h-1.5 w-10 rounded-full transition-colors ${
            i <= activeIndex ? 'bg-emerald-500' : 'bg-gray-200'
          }`}
          title={step}
        />
      ))}
    </div>
  );
}
