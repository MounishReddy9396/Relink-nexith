import { FormEvent, useState } from 'react';
import { addDoc, collection, doc, runTransaction, updateDoc } from 'firebase/firestore';
import { ClipboardList, Handshake } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, Request, Urgency } from '@/types';
import { CATEGORIES, URGENCIES } from '@/types';
import {
  Card,
  CategoryBadge,
  EmptyState,
  ErrorNote,
  Field,
  SubmitButton,
  UrgencyBadge,
  inputClass,
} from './ui';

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
  const [location, setLocation] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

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

  async function claim(request: Request, selected: Donation[]) {
    if (selected.length === 0) return;
    setMatchError(null);
    const filled = selected.reduce((sum, d) => sum + d.quantity, 0);
    try {
      await runTransaction(db, async (tx) => {
        const matchRef = doc(collection(db, 'matches'));
        tx.set(matchRef, {
          requestId: request.id,
          requestName: request.itemName,
          receiverName: request.receiverName,
          category: request.category,
          quantityNeeded: request.quantityNeeded,
          quantityFilled: filled,
          urgency: request.urgency,
          status: 'Matched',
          donationIds: selected.map((d) => d.id),
          donationNames: selected.map((d) => `${d.itemName} (x${d.quantity})`),
          createdAt: Date.now(),
        });
        for (const d of selected) {
          tx.update(doc(db, 'donations', d.id), { matchId: matchRef.id });
        }
      });
    } catch (err) {
      console.error(err);
      setMatchError('Could not create the match. Please try again.');
    }
  }

  return (
    <div className="space-y-6">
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
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mumbai"
                className={inputClass}
              />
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
                <RequestRow key={r.id} request={r} donations={donations} onClaim={claim} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RequestRow({
  request,
  donations,
  onClaim,
}: {
  request: Request;
  donations: Donation[];
  onClaim: (request: Request, selected: Donation[]) => Promise<void>;
}) {
  const available = donations.filter((d) => !d.matchId && d.category === request.category);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  const selected = available.filter((d) => checked[d.id]);
  const selectedQty = selected.reduce((sum, d) => sum + d.quantity, 0);

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleClaim() {
    setBusy(true);
    try {
      await onClaim(request, selected);
    } finally {
      setBusy(false);
      setChecked({});
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-gray-900">{request.itemName}</p>
            <CategoryBadge category={request.category} />
            <UrgencyBadge urgency={request.urgency} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {request.receiverName} · needs {request.quantityNeeded} · {request.location}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Matching {request.category.toLowerCase()} donations ready to claim
        </p>
        {available.length === 0 ? (
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-500">
            No unclaimed {request.category.toLowerCase()} donations available right now.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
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
                    {d.itemName}{' '}
                    <span className="text-gray-500">
                      · qty {d.quantity} · {d.condition} · {d.location}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {selected.length} selected · {selectedQty} of {request.quantityNeeded} items
          </p>
          <button
            type="button"
            onClick={handleClaim}
            disabled={selected.length === 0 || busy}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Handshake className="h-4 w-4" />
            {busy ? 'Matching...' : 'Claim / Match'}
          </button>
        </div>
      </div>
    </Card>
  );
}
