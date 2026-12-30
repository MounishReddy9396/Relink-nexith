import { useState } from 'react';
import { updateDoc, doc } from 'firebase/firestore';
import { Truck, PackageCheck, Home, Lock, ShieldCheck, BadgeCheck } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Match, MatchStatus } from '@/types';
import { Card, CategoryBadge, EmptyState, UrgencyBadge, ListingPill } from './ui';

const FLOW: MatchStatus[] = ['Matched', 'Collected', 'Delivered'];

const STATUS_STYLES: Record<MatchStatus, string> = {
  Matched: 'bg-amber-100 text-amber-800 border-amber-200',
  Collected: 'bg-sky-100 text-sky-800 border-sky-200',
  Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function TrackerTab({ matches }: { matches: Match[] }) {
  async function advance(match: Match) {
    const next = FLOW[FLOW.indexOf(match?.status || 'Matched') + 1];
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
        matches.map((m) => <MatchCard key={m.id} match={m} onAdvance={advance} />)
      )}
    </div>
  );
}

function MatchCard({
  match: m,
  onAdvance,
}: {
  match: Match;
  onAdvance: (m: Match) => Promise<void>;
}) {
  const [otpInput, setOtpInput] = useState('');
  const [verified, setVerified] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const status = m?.status || 'Matched';
  const needsOtp = !!m?.pickupOtp || !!m?.pickupPin;
  const locked = status === 'Matched' && needsOtp && !verified;

  function verifyOtp() {
    const expected = m?.pickupOtp || m?.pickupPin || '';
    if (otpInput.trim() === expected) {
      setVerified(true);
      setOtpError(null);
    } else {
      setOtpError('Incorrect OTP. Ask the receiver for the 4-digit Pickup PIN.');
    }
  }

  async function handleAdvance() {
    setBusy(true);
    try {
      await onAdvance(m);
      setOtpInput('');
      setVerified(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-gray-900">
              {m?.requestName || 'Item'} → {m?.receiverName || 'Receiver'}
            </p>
            <CategoryBadge category={m?.category || 'Food'} />
            <UrgencyBadge urgency={m?.urgency || 'Medium'} />
            <ListingPill listingType={m?.listingType || 'free'} price={m?.price || 0} />
            {m?.listingType === 'commercial' && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  m?.paymentStatus === 'Paid'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {m?.paymentStatus === 'Paid' ? `Paid · ${m?.transactionId || ''}` : 'Payment pending'}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {m?.quantityFilled || 0} of {m?.quantityNeeded || 0} items · from:{' '}
            {(m?.donationNames || []).join(', ')}
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}
          >
            {status}
          </span>
          <StatusMeter status={status} />

          {verified && needsOtp && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              OTP Verified
            </span>
          )}

          {status !== 'Delivered' ? (
            locked ? (
              <div className="w-56 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-700">
                  <Lock className="h-3.5 w-3.5" />
                  Enter 4-digit Pickup PIN
                </div>
                <div className="flex gap-2">
                  <input
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setOtpError(null);
                    }}
                    placeholder="0000"
                    inputMode="numeric"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-center font-mono text-lg tracking-[0.4em] text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    type="button"
                    onClick={verifyOtp}
                    disabled={otpInput.length !== 4}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Verify
                  </button>
                </div>
                {otpError && <p className="text-xs text-red-600">{otpError}</p>}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdvance}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === 'Matched' ? (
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
            <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
              <PackageCheck className="h-4 w-4" /> Complete
            </span>
          )}
        </div>
      </div>
    </Card>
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
            i <= activeIndex ? 'bg-emerald-500' : 'bg-slate-200'
          }`}
          title={step}
        />
      ))}
    </div>
  );
}
