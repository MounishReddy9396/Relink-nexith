import { FormEvent, useState } from 'react';
import { addDoc, collection, doc, runTransaction } from 'firebase/firestore';
import { ClipboardList, Handshake, Sparkles, MapPin, Loader2, Navigation, Route } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, Request, Urgency } from '@/types';
import { CATEGORIES, LOCATION_OPTIONS, URGENCIES, distanceKm, formatDistance, CATEGORY_META } from '@/types';
import { rankDonations, pickAutoMatch, freshnessInfo } from '@/lib/matching';

import {
  Card,
  CategoryBadge,
  CategoryFields,
  EmptyState,
  ErrorNote,
  Field,
  FreshnessBadge,
  GradientProgress,
  SubmitButton,
  UrgencyBadge,
  inputClass,
  CategoryIcon,
} from './ui';
import { ExtraChips } from './DonorTab';

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function createMatch(request: Request, selected: Donation[]) {
  const filled = selected.reduce((sum, d) => sum + d.quantity, 0);
  const donorLocation = selected[0]?.location ?? '';
  const dist = distanceKm(donorLocation, request.location);
  const matchRef = doc(collection(db, 'matches'));
  await runTransaction(db, async (tx) => {
    tx.set(matchRef, {
      requestId: request.id,
      requestName: request.itemName,
      receiverName: request.receiverName,
      receiverLocation: request.location,
      donorLocation,
      distanceKm: Number.isFinite(dist) ? dist : -1,
      category: request.category,
      quantityNeeded: request.quantityNeeded,
      quantityFilled: filled,
      urgency: request.urgency,
      status: 'Matched',
      pickupPin: generatePin(),
      donationIds: selected.map((d) => d.id),
      donationNames: selected.map((d) => `${d.itemName} (x${d.quantity})`),
      createdAt: Date.now(),
    });
    for (const d of selected) {
      tx.update(doc(db, 'donations', d.id), { matchId: matchRef.id });
    }
  });
}

export function ReceiverTab({
  requests,
  donations,
}: {
  requests: Request[];
  donations: Donation[];
}) {
  const [category, setCategory] = useState<Category>('Food');
  const [itemName, setItemName] = useState('');
  const [quantityNeeded, setQuantityNeeded] = useState('1');
  const [urgency, setUrgency] = useState<Urgency>('Medium');
  const [location, setLocation] = useState('Kuppam');
  const [customLocation, setCustomLocation] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [extra, setExtra] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  const resolvedLocation = location === 'Other (specify)' ? customLocation.trim() : location;

  function updateField(name: string, value: unknown) {
    setExtra((prev) => ({ ...prev, [name]: value }));
  }

  function useMyGps() {
    if (!navigator.geolocation) {
      setError('GPS is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setError(null);
        setLocation('Kuppam');
      },
      () => setError('Could not read your location. Pick a hub instead.'),
    );
  }

  async function handleSubmit(e: FormEvent) {    e.preventDefault();
    const qty = Number(quantityNeeded);
    if (
      !itemName.trim() ||
      !resolvedLocation ||
      !receiverName.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0
    ) {
      setError('Please fill in every field with a valid quantity and location.');
      return;
    }
    const missing = CATEGORY_META[category].fields.filter(
      (f) => f.required && (extra[f.name] === undefined || extra[f.name] === '' || extra[f.name] === false),
    );
    if (missing.length > 0) {
      setError(`Please complete required ${category} fields: ${missing.map((m) => m.label.replace(' (required)', '')).join(', ')}`);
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
        location: resolvedLocation,
        receiverName: receiverName.trim(),
        extra,
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantityNeeded('1');
      setExtra({});
    } catch (err) {
      console.error(err);
      setError('Could not save the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function claim(request: Request, selected: Donation[]) {
    if (selected.length === 0) return;
    setMatchError(null);
    try {
      await createMatch(request, selected);
    } catch (err) {
      console.error(err);
      setMatchError('Could not create the match. Please try again.');
    }
  }

  async function autoMatch(request: Request) {
    setMatchError(null);
    const picked = pickAutoMatch(request, donations);
    if (picked.length === 0) {
      setMatchError(`No unclaimed ${request.category.toLowerCase()} donations available for "${request.itemName}".`);
      return;
    }
    try {
      await createMatch(request, picked);
    } catch (err) {
      console.error(err);
      setMatchError('Auto-match failed. Please try again.');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
            <ClipboardList className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-emerald-50">Request items</h2>
            <p className="text-xs text-emerald-200/50">For NGOs, schools and shelters</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Organisation name">
            <input
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="e.g. Kuppam Public School"
              className={inputClass}
            />
          </Field>
          <Field label="Category">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Category);
                setExtra({});
              }}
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
            <div className="flex gap-2">
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
              >
                {LOCATION_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={useMyGps}
                title="Use my GPS"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-400/20"
              >
                <Navigation className="h-4 w-4" />
                GPS
              </button>
            </div>
          </Field>
          {location === 'Other (specify)' && (
            <Field label="Your location">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/50" />
                <input
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  placeholder="e.g. Village near Kuppam"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </Field>
          )}

          <CategoryFields category={category} values={extra} onChange={updateField} />

          <ErrorNote message={error} />
          <SubmitButton submitting={submitting}>Submit Request</SubmitButton>
        </form>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-200/50">
          Requests &amp; suggested matches
        </h2>
        {requests.length === 0 ? (
          <EmptyState
            title="No requests yet"
            hint="Submitted requests appear here with matching donations and distances."
          />
        ) : (
          <div className="space-y-4">
            {matchError && <ErrorNote message={matchError} />}
            {requests.map((r) => (
              <RequestRow
                key={r.id}
                request={r}
                donations={donations}
                onClaim={claim}
                onAutoMatch={autoMatch}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RequestRow({
  request,
  donations,
  onClaim,
  onAutoMatch,
}: {
  request: Request;
  donations: Donation[];
  onClaim: (request: Request, selected: Donation[]) => Promise<void>;
  onAutoMatch: (request: Request) => Promise<void>;
}) {
  const ranked = rankDonations(request, donations);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<'manual' | 'auto' | null>(null);

  const selected = ranked.filter((d) => checked[d.id]);
  const selectedQty = selected.reduce((sum, d) => sum + d.quantity, 0);
  const availableQty = ranked.reduce((sum, d) => sum + d.quantity, 0);

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleClaim() {
    setBusy('manual');
    try {
      await onClaim(request, selected);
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
    <Card className="hover:-translate-y-0.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
            <CategoryIcon category={request.category} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-emerald-50">{request.itemName}</p>
              <CategoryBadge category={request.category} />
              <UrgencyBadge urgency={request.urgency} />
            </div>
            <p className="mt-1 text-sm text-emerald-200/50">
              {request.receiverName} · needs {request.quantityNeeded} · {request.location}
            </p>
            <ExtraChips extra={request.extra} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleAutoMatch}
          disabled={busy !== null || ranked.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3.5 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20 hover:shadow-lg hover:shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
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
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-200/50">
          <Route className="h-3.5 w-3.5" />
          Matching {request.category.toLowerCase()} donations · ranked by distance &amp; freshness
        </p>
        {ranked.length === 0 ? (
          <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-emerald-200/50">
            No unclaimed {request.category.toLowerCase()} donations available right now.
          </p>
        ) : (
          <ul className="divide-y divide-emerald-400/10 rounded-lg border border-emerald-400/15">
            {ranked.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <label className="flex flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!checked[d.id]}
                    onChange={() => toggle(d.id)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="text-sm text-emerald-100/90">
                    {d.itemName}{' '}
                    <span className="text-emerald-200/50">
                      · qty {d.quantity} · {d.condition}
                    </span>
                  </span>
                </label>
                <div className="flex shrink-0 items-center gap-2">
                  <FreshnessBadge {...freshnessInfo(d)} />
                  <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                    {formatDistance(d.distKm)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 space-y-3">
          <GradientProgress value={selectedQty} max={request.quantityNeeded} />
          <div className="flex items-center justify-between">
            <p className="text-sm text-emerald-200/60">
              {availableQty} items available · {selected.length} selected
            </p>
            <button
              type="button"
              onClick={handleClaim}
              disabled={selected.length === 0 || busy !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-[1.02] hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
            >
              {busy === 'manual' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Handshake className="h-4 w-4" />
              )}
              Claim / Match
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
