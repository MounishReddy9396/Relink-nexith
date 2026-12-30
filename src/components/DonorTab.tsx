import { FormEvent, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { PackagePlus, MapPin, Gift, Tag } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, ListingType } from '@/types';
import { CATEGORIES } from '@/types';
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
type FeedFilter = 'all' | 'free' | 'commercial';

export function DonorTab({ donations }: { donations: Donation[] }) {
  const [category, setCategory] = useState<Category>('Food');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState('Good');
  const [location, setLocation] = useState('');
  const [listingType, setListingType] = useState<ListingType>('free');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');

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
        location: location.trim(),
        matchId: null,
        listingType,
        price: listingType === 'commercial' ? parsedPrice : 0,
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantity('1');
      setLocation('');
      setPrice('');
      setListingType('free');
    } catch (err) {
      console.error(err);
      setError('Could not save the donation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = donations.filter((d) => {
    if (feedFilter === 'free') return (d.listingType || 'free') === 'free';
    if (feedFilter === 'commercial') return d.listingType === 'commercial';
    return true;
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <PackagePlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-gray-900">Post an item</h2>
            <p className="text-xs text-gray-500">Free donation or commercial listing</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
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
              placeholder="e.g. Rice bags, Winter jackets"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity">
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Condition">
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={inputClass}
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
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
                placeholder="e.g. Chennai"
                className={`${inputClass} pl-9`}
              />
            </div>
          </Field>

          {/* Listing type toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setListingType('free')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                listingType === 'free'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gift className="h-4 w-4" />
              Free Donation
            </button>
            <button
              type="button"
              onClick={() => setListingType('commercial')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                listingType === 'commercial'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tag className="h-4 w-4" />
              Commercial
            </button>
          </div>

          {listingType === 'commercial' && (
            <Field label="Price (₹)">
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 250"
                className={inputClass}
              />
            </Field>
          )}

          <ErrorNote message={error} />
          <SubmitButton submitting={submitting}>
            {listingType === 'commercial' ? 'Post Commercial Listing' : 'Add Free Donation'}
          </SubmitButton>
        </form>
      </Card>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Item feed ({filtered.length})
          </h2>
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                ['all', 'All'],
                ['free', 'Free Donations'],
                ['commercial', 'Commercial'],
              ] as [FeedFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFeedFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  feedFilter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title="No items here yet"
            hint="Posted items matching this filter will appear here instantly."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((d) => (
              <Card key={d.id} className="p-4 transition hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-900">{d?.itemName || 'Item'}</p>
                      <CategoryBadge category={d?.category || 'Food'} />
                      <ListingPill
                        listingType={d?.listingType || 'free'}
                        price={d?.price || 0}
                      />
                      {d?.matchId && (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-medium text-white">
                          Matched
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Qty {d?.quantity || 0} · {d?.condition || '—'} · {d?.location || '—'}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
