import { FormEvent, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { PackagePlus, MapPin, Gift, Tag, Sparkles, Clock } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, ListingType, Urgency } from '@/types';
import { CATEGORIES, URGENCIES, LOCATION_NAMES } from '@/types';
import { parseQuickFill } from '@/lib/quickfill';
import {
  Card,
  CategoryBadge,
  EmptyState,
  ErrorNote,
  Field,
  ListingPill,
  SubmitButton,
  inputClass,
} from './ui';

const CONDITIONS = ['New', 'Like New', 'Good', 'Used'];

export function DonorView({
  donations,
  userId,
  userName,
}: {
  donations: Donation[];
  userId: string;
  userName: string;
}) {
  const [quickLine, setQuickLine] = useState('');
  const [category, setCategory] = useState<Category>('Food');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [urgency, setUrgency] = useState<Urgency>('Medium');
  const [expiryHrs, setExpiryHrs] = useState('');
  const [condition, setCondition] = useState('Good');
  const [location, setLocation] = useState(LOCATION_NAMES[0]);
  const [listingType, setListingType] = useState<ListingType>('free');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // STRICT PRIVACY: donors see ONLY their own listings.
  const mine = donations.filter((d) => (d?.ownerId || 'demo-user') === userId);

  function applyQuickFill() {
    const q = parseQuickFill(quickLine);
    if (q.category) setCategory(q.category);
    if (q.itemName) setItemName(q.itemName);
    if (q.quantity) setQuantity(String(q.quantity));
    if (q.urgency) setUrgency(q.urgency);
    if (q.location) setLocation(q.location);
    if (q.expiryHrs) setExpiryHrs(String(q.expiryHrs));
    if (!q.category && !q.quantity && !q.location) {
      setError('Could not read that. Try: "50 veg meals near Kuppam Town, valid 4 hrs"');
    } else {
      setError(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    const parsedPrice = Number(price);
    if (!itemName.trim() || !location.trim() || !Number.isFinite(qty) || qty <= 0) {
      setError('Please fill in every field with a valid quantity.');
      return;
    }
    if (listingType === 'commercial' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      setError('Please enter a valid price in rupees for a commercial listing.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'donations'), {
        category,
        itemName: itemName.trim(),
        quantity: qty,
        condition,
        urgency,
        location: location.trim(),
        matchId: null,
        ownerId: userId,
        ownerName: userName,
        listingType,
        price: listingType === 'commercial' ? parsedPrice : 0,
        expiryHrs: Number(expiryHrs) || undefined,
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantity('1');
      setPrice('');
      setExpiryHrs('');
      setQuickLine('');
    } catch (err) {
      console.error(err);
      setError('Could not save the listing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <PackagePlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-gray-900">Post an item</h2>
            <p className="text-xs text-gray-500">Visible to receivers nearby</p>
          </div>
        </div>

        {/* AI 1-Line Quick Fill */}
        <div className="mb-4 rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <Sparkles className="h-3.5 w-3.5" />
            AI 1-Line Quick Fill
          </p>
          <div className="flex gap-2">
            <input
              value={quickLine}
              onChange={(e) => setQuickLine(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), applyQuickFill())}
              placeholder='e.g. "50 veg meals near Kuppam Town, valid 4 hrs"'
              className={inputClass}
            />
            <button
              type="button"
              onClick={applyQuickFill}
              className="shrink-0 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Fill
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className={inputClass}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Urgency">
              <select value={urgency} onChange={(e) => setUrgency(e.target.value as Urgency)} className={inputClass}>
                {URGENCIES.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Item name">
            <input
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Veg meals, Winter jackets"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity">
              <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Condition">
              <select value={condition} onChange={(e) => setCondition(e.target.value)} className={inputClass}>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Valid (hrs)">
              <input type="number" min={0} value={expiryHrs} onChange={(e) => setExpiryHrs(e.target.value)} placeholder="e.g. 4" className={inputClass} />
            </Field>
          </div>
          <Field label="Pickup location">
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <select value={location} onChange={(e) => setLocation(e.target.value)} className={`${inputClass} pl-9`}>
                {LOCATION_NAMES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setListingType('free')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                listingType === 'free' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gift className="h-4 w-4" />
              Free (₹0)
            </button>
            <button
              type="button"
              onClick={() => setListingType('commercial')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                listingType === 'commercial' ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tag className="h-4 w-4" />
              Commercial
            </button>
          </div>

          {listingType === 'commercial' && (
            <Field label="Price (₹)">
              <input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 250" className={inputClass} />
            </Field>
          )}

          <ErrorNote message={error} />
          <SubmitButton submitting={submitting}>
            {listingType === 'commercial' ? 'Post Commercial Listing' : 'Post Free Donation'}
          </SubmitButton>
        </form>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          My listings ({mine.length}) — private to you
        </h2>
        {mine.length === 0 ? (
          <EmptyState
            title="You haven't posted anything yet"
            hint="Use the AI quick-fill or the form — only you can see your listings and claim statuses."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {mine.map((d) => {
              const listedAt = d?.createdAt || 0;
              const hrsLeft =
                d?.expiryHrs && listedAt
                  ? Math.max(0, d.expiryHrs - (Date.now() - listedAt) / 3600000)
                  : null;
              return (
                <Card key={d.id} className="p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-gray-900">{d?.itemName || 'Item'}</p>
                    <CategoryBadge category={d?.category || 'Food'} />
                    <ListingPill listingType={d?.listingType || 'free'} price={d?.price ?? 0} />
                    {d?.matchId ? (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-medium text-white">
                        Claimed
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        Awaiting claim
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-500">
                    Qty {d?.quantity ?? 0} · {d?.condition || '—'} · {d?.location || '—'}
                  </p>
                  {hrsLeft !== null && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      <Clock className="h-3 w-3" />
                      {hrsLeft <= 0 ? 'Expired' : `${hrsLeft.toFixed(1)} hrs left`}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
