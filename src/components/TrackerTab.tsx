import { useState } from 'react';
import { updateDoc, doc } from 'firebase/firestore';
import { Truck, PackageCheck, Home, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Match, MatchStatus } from '@/types';
import { Card, CategoryBadge, EmptyState, UrgencyBadge, GradientProgress } from './ui';

const FLOW: MatchStatus[] = ['Matched', 'Collected', 'Delivered'];

const STATUS_STYLES: Record<MatchStatus, string> = {
  Matched: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Collected: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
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
      <h2 className="text-sm font-semibold uppercase tracking-wide text-emerald-200/50">
        Matched deliveries ({matches.length})
      </h2>
      {matches.length === 0 ? (
        <EmptyState
          title="Nothing in transit yet"
          hint="Create a match in the Receiver tab and it will show up here."
        />
      ) : (
        matches.map((m) => (
          <MatchCard key={m.id} match={m} onAdvance={advance} />
        ))
      )}
    </div>
  );
}

function MatchCard({
  match,
  onAdvance,
}: {
  match: Match;
  onAdvance: (match: Match) => Promise<void>;
}) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The pickup PIN gates 'Collected'; once collected, delivery needs no PIN.
  const pinRequired = match.status === 'Matched' && !!match.pickupPin;
  const locked = pinRequired && !unlocked;

  function verifyPin() {
    if (pinInput.trim() === match.pickupPin) {
      setUnlocked(true);
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Ask the donor for the 4-digit pickup PIN.');
    }
  }

  async function handleAdvance() {
    setBusy(true);
    try {
      await onAdvance(match);
      setPinInput('');
      setUnlocked(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="hover:-translate-y-0.5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-emerald-50">
              {match.requestName} → {match.receiverName}
            </p>
            <CategoryBadge category={match.category} />
            <UrgencyBadge urgency={match.urgency} />
          </div>
          <p className="mt-1 text-sm text-emerald-200/50">
            From: {match.donationNames.join(', ')}
          </p>

          {match.pickupPin && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span className="text-xs text-emerald-200/70">Pickup PIN</span>
              <span className="font-mono text-base font-bold tracking-[0.3em] text-emerald-300">
                {match.pickupPin}
              </span>
            </div>
          )}

          <div className="mt-3 max-w-xs">
            <GradientProgress
              value={match.quantityFilled}
              max={match.quantityNeeded}
              barClass={
                match.status === 'Delivered'
                  ? 'from-emerald-400 to-teal-500'
                  : match.status === 'Collected'
                    ? 'from-sky-400 to-blue-500'
                    : 'from-amber-400 to-orange-500'
              }
            />
          </div>
        </div>

        <div className="flex flex-col items-end gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[match.status]}`}
          >
            {match.status}
          </span>

          {match.status !== 'Delivered' ? (
            locked ? (
              <div className="w-56 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                  <Lock className="h-3.5 w-3.5" />
                  Enter pickup PIN to unlock
                </div>
                <div className="flex gap-2">
                  <input
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setPinError(null);
                    }}
                    placeholder="0000"
                    inputMode="numeric"
                    className="w-full rounded-lg border border-emerald-400/20 bg-white/5 px-3 py-2 text-center font-mono text-lg tracking-[0.4em] text-emerald-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
                  />
                  <button
                    type="button"
                    onClick={verifyPin}
                    disabled={pinInput.length !== 4}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Unlock className="h-4 w-4" />
                    Unlock
                  </button>
                </div>
                {pinError && <p className="text-xs text-red-300">{pinError}</p>}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdvance}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-[1.02] hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
              >
                {match.status === 'Matched' ? (
                  <>
                    <Truck className="h-4 w-4" /> Mark Collected
                  </>
                ) : (
                  <>
                    <Home className="h-4 w-4" /> Mark Delivered
                  </>
                )}
              </button>
            )
          ) : (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-300">
              <PackageCheck className="h-4 w-4" /> Complete
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
