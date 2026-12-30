import { FormEvent, useState } from 'react';
import { addDoc, collection, doc, runTransaction, updateDoc } from 'firebase/firestore';
import { ClipboardList, Handshake, Sparkles, MapPin, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, Match, Request, Urgency } from '@/types';
import { CATEGORIES, URGENCIES, EXPRESS_FEE, generateOtp, matchTotal } from '@/types';
import {
  Card,
  CategoryBadge,
  EmptyState,
  ErrorNote,
  Field,
  ListingPill,
  GradientProgress,
  SubmitButton,
  UrgencyBadge,
  inputClass,
} from './ui';
import { UpiCheckoutModal } from './UpiCheckoutModal';

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

type PendingClaim = {
  request: Request;
  selected: Donation[];
  includeExpress: boolean;
};

export function ReceiverTab({
  requests,
  donations,
  matches,
}: {
  requests: Request[];
  donations: Donation[];
  matches: Match[];
}) {
  const [category, setCategory] = useState<Category>('Food');
  const [itemName, setItemName] = useState('');
  const [quantityNeeded, setQuantityNeeded] = useState('1');
  const [urgency, setUrgency] = useState<Urgency>('Medium');
  const [location, setLocation] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingClaim | null>(null);
  const [lastPin, setLastPin] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantityNeeded);
    if (
      !itemName.trim() ||
      !location.trim() ||
      !receiverName.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0
    ) {
      setError('Please fill in every field with a valid quantity.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'requests'), {
        category,
        itemName: itemName.trim(),
        quantityNeeded: qty,
        urgency,
        location: location.trim(),
        receiverName: receiverName.trim(),
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantityNeeded('1');
      setLocation('');
    } catch (err) {
      console.error(err);
      setError('Could not save the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function claim(request: Request, selected: Donation[], includeExpress: boolean) {
    if (selected.length === 0) return;
    setMatchError(null);
    const paid = selected.some((d) => d?.listingType === 'commercial') || includeExpress;
    if (paid) {
      setPending({ request, selected, includeExpress });
      return;
    }
    await finalizeMatch(request, selected, includeExpress, null);
  }

  async function finalizeMatch(
    request: Request,
    selected: Donation[],
    includeExpress: boolean,
    transactionId: string | null,
  ) {
    const filled = selected.reduce((sum, d) => sum + (d?.quantity || 0), 0);
    const commercial = selected.some((d) => d?.listingType === 'commercial');
    const total = selected.reduce(
      (s, d) => s + (d?.listingType === 'commercial' ? d?.price || 0 : 0),
      0,
    ) + (includeExpress ? EXPRESS_FEE : 0);
    const matchRef = doc(collection(db, 'matches'));
    try {
      await runTransaction(db, async (tx) => {
        tx.set(matchRef, {
          requestId: request.id,
          requestName: request.itemName,
          receiverName: request.receiverName,
          category: request.category,
          quantityNeeded: request.quantityNeeded,
          quantityFilled: filled,
          urgency: request.urgency,
          status: 'Matched',
          pickupOtp: generateOtp(),
          pickupPin: generatePin(),
          listingType: commercial ? 'commercial' : 'free',
          price: commercial ? total - (includeExpress ? EXPRESS_FEE : 0) : 0,
          expressFee: includeExpress ? 1 : 0,
          paymentStatus: commercial || includeExpress ? 'Paid' : 'Unpaid',
          transactionId: transactionId || null,
          donationIds: selected.map((d) => d.id),
          donationNames: selected.map((d) => `${d?.itemName || 'Item'} (x${d?.quantity || 0})`),
          createdAt: Date.now(),
        });
        for (const d of selected) {
          tx.update(doc(db, 'donations', d.id), { matchId: matchRef.id });
        }
      });
      setLastPin(null);
    } catch (err) {
      console.error(err);
      setMatchError('Could not create the match. Please try again.');
    }
  }

  async function handlePaid(transactionId: string) {
    if (!pending) return;
    await finalizeMatch(pending.request, pending.selected, pending.includeExpress, transactionId);
    setPending(null);
  }

  async function autoMatch(request: Request) {
    setMatchError(null);
    const available = donations.filter(
      (d) => !d?.matchId && d?.category === request.category,
    );
    // Rank by urgency first, then location match.
    const ranked = [...available].sort((a, b) => {
      const locA = (a?.location || '').toLowerCase() === request.location.toLowerCase() ? 1 : 0;
      const locB = (b?.location || '').toLowerCase() === request.location.toLowerCase() ? 1 : 0;
      return locB - locA;
    });
    const picked: Donation[] = [];
    let filled = 0;
    for (const d of ranked) {
      if (filled >= request.quantityNeeded) break;
      picked.push(d);
      filled += d?.quantity || 0;
    }
    if (picked.length === 0) {
      setMatchError(`No unclaimed ${request.category.toLowerCase()} donations available for "${request.itemName}".`);
      return;
    }
    try {
      const includeExpress = request.urgency === 'High';
      const paid = picked.some((d) => d?.listingType === 'commercial') || includeExpress;
      if (paid) {
        setPending({ request, selected: picked, includeExpress });
        return;
      }
      await finalizeMatch(request, picked, false, null);
    } catch (err) {
      console.error(err);
      setMatchError('Auto-match failed. Please try again.');
    }
  }

  return (
    <div className="space-y-6">
      {lastPin && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          Match created. Pickup PIN: <span className="font-mono text-lg font-bold">{lastPin}</span>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-gray-900">Request items</h2>
              <p className="text-xs text-gray-500">For NGOs, schools and shelters</p>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Field label="Organisation name">
              <input
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="e.g. Sunrise Public School"
                className={inputClass}
              />
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Item name">
              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Notebooks, Blankets"
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity needed">
                <input
                  type="number"
                  min={1}
                  value={quantityNeeded}
                  onChange={(e) => setQuantityNeeded(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Urgency">
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as Urgency)}
                  className={inputClass}
                >
                  {URGENCIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Location">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </Field>
            <ErrorNote message={error} />
            <SubmitButton submitting={submitting}>Submit Request</SubmitButton>
          </form>
        </Card>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Requests &amp; suggested matches
          </h2>
          {requests.length === 0 ? (
            <EmptyState
              title="No requests yet"
              hint="Submitted requests appear here with matching donations."
            />
          ) : (
            <div className="space-y-4">
              {matchError && <ErrorNote message={matchError} />}
              {requests.map((r) => (
                <RequestRow
                  key={r.id}
                  request={r}
                  donations={donations}
                  matches={matches}
                  onClaim={claim}
                  onAutoMatch={autoMatch}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <UpiCheckoutModal
        open={!!pending}
        onClose={() => setPending(null)}
        match={
          pending
            ? ({
                id: '',
                requestName: pending.request.itemName,
                listingType: pending.selected.some((d) => d?.listingType === 'commercial')
                  ? 'commercial'
                  : 'free',
                price: pending.selected.reduce(
                  (s, d) => s + (d?.listingType === 'commercial' ? d?.price || 0 : 0),
                  0,
                ),
              } as Match)
            : null
        }
        includeExpress={pending?.includeExpress || false}
        onPaid={handlePaid}
      />
    </div>
  );
}

function RequestRow({
  request,
  donations,
  matches,
  onClaim,
  onAutoMatch,
}: {
  request: Request;
  donations: Donation[];
  matches: Match[];
  onClaim: (r: Request, s: Donation[], express: boolean) => Promise<void>;
  onAutoMatch: (r: Request) => Promise<void>;
}) {
  const available = donations.filter((d) => !d?.matchId && d?.category === request.category);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<'manual' | 'auto' | null>(null);
  const [express, setExpress] = useState(false);

  const selected = available.filter((d) => checked[d.id]);
  const selectedQty = selected.reduce((sum, d) => sum + (d?.quantity || 0), 0);
  const selectedTotal = selected.reduce(
    (s, d) => s + (d?.listingType === 'commercial' ? d?.price || 0 : 0),
    0,
  ) + (express ? EXPRESS_FEE : 0);

  // Show OTP/PIN for this request's matches on the order card.
  const linked = matches.filter((m) => m?.requestId === request.id);

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleClaim() {
    setBusy('manual');
    try {
      await onClaim(request, selected, express);
      setChecked({});
    } finally {
      setBusy(null);
    }
  }

  async function handleAutoMatch() {
    setBusy('auto');
    try {
      await onAutoMatch(request);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-gray-900">{request?.itemName || 'Request'}</p>
            <CategoryBadge category={request?.category || 'Food'} />
            <UrgencyBadge urgency={request?.urgency || 'Medium'} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {request?.receiverName || '—'} · needs {request?.quantityNeeded || 0} · {request?.location || '—'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAutoMatch}
          disabled={busy !== null || available.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy === 'auto' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Auto-Match Best Donors
        </button>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Matching {request?.category?.toLowerCase() || ''} donations ready to claim
        </p>
        {available.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-gray-500">
            No unclaimed {request?.category?.toLowerCase() || ''} donations available right now.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {available.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <label className="flex flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!checked[d.id]}
                    onChange={() => toggle(d.id)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="text-sm text-gray-800">
                    {d?.itemName || 'Item'}{' '}
                    <span className="text-gray-500">
                      · qty {d?.quantity || 0} · {d?.condition || '—'} · {d?.location || '—'}
                    </span>
                  </span>
                </label>
                <ListingPill listingType={d?.listingType || 'free'} price={d?.price || 0} />
              </li>
            ))}
          </ul>
        )}

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={express}
            onChange={(e) => setExpress(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          Add ₹{EXPRESS_FEE} express pickup sponsorship
        </label>

        <div className="mt-3 space-y-3">
          <GradientProgress value={selectedQty} max={request?.quantityNeeded || 1} />
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {selected.length} selected
              {selectedTotal > 0 ? (
                <span className="ml-2 font-semibold text-indigo-700">· Pay ₹{selectedTotal} via UPI</span>
              ) : (
                <span className="ml-2 font-semibold text-emerald-700">· Free claim (₹0)</span>
              )}
            </p>
            <button
              type="button"
              onClick={handleClaim}
              disabled={selected.length === 0 || busy !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy === 'manual' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : selectedTotal > 0 ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Handshake className="h-4 w-4" />
              )}
              {selectedTotal > 0 ? 'Pay & Claim' : 'Claim / Match'}
            </button>
          </div>
        </div>
      </div>

      {/* Order card with Pickup PIN */}
      {linked.map((m) => (
        <div
          key={m.id}
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="text-sm">
            <p className="font-semibold text-gray-900">Order · {m?.requestName || 'Item'}</p>
            <p className="text-xs text-gray-500">
              {m?.paymentStatus === 'Paid' ? 'Paid via UPI' : 'Free claim'}
              {m?.transactionId ? ` · ${m.transactionId}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span className="text-xs text-gray-500">Pickup PIN</span>
            <span className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 font-mono text-base font-bold tracking-[0.25em] text-emerald-700">
              {m?.pickupOtp || m?.pickupPin || '----'}
            </span>
          </div>
        </div>
      ))}
    </Card>
  );
}
