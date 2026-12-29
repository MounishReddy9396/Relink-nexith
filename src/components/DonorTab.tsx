import { FormEvent, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { PackagePlus, MapPin } from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation } from '@/types';
import { CATEGORIES } from '@/types';
import {
  Card,
  CategoryBadge,
  EmptyState,
  ErrorNote,
  Field,
  SubmitButton,
  inputClass,
} from './ui';

const CONDITIONS = ['New', 'Like New', 'Good', 'Used'];

export function DonorTab({ donations }: { donations: Donation[] }) {
  const [category, setCategory] = useState<Category>('Food');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState('Good');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!itemName.trim() || !location.trim() || !Number.isFinite(qty) || qty <= 0) {
      setError('Please fill in every field with a valid quantity.');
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
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantity('1');
      setLocation('');
    } catch (err) {
      console.error(err);
      setError('Could not save the donation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <PackagePlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-gray-900">Donate an item</h2>
            <p className="text-xs text-gray-500">Saved live to the network</p>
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
          <ErrorNote message={error} />
          <SubmitButton submitting={submitting}>Add Donation</SubmitButton>
        </form>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          All donated items ({donations.length})
        </h2>
        {donations.length === 0 ? (
          <EmptyState
            title="No donations yet"
            hint="Add the first item with the form and it will appear here instantly."
          />
        ) : (
          <div className="space-y-3">
            {donations.map((d) => (
              <Card key={d.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">{d.itemName}</p>
                      <CategoryBadge category={d.category} />
                      {d.matchId && (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-medium text-white">
                          Matched
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Qty {d.quantity} · {d.condition} · {d.location}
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
