import { FormEvent, useMemo, useState } from 'react';
import { addDoc, collection, doc, runTransaction, updateDoc } from 'firebase/firestore';
import {
  ClipboardList,
  MapPin,
  Sparkles,
  Loader2,
  Lock,
  ShoppingBag,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import type { Category, Donation, Match, Request } from '@/types';
import {
  CATEGORIES,
  EXPRESS_FEE,
  LOCATION_NAMES,
  formatDistMins,
  haversineKm,
  generateOtp,
  matchTotal,
} from '@/types';
import {
  Card,
  CategoryBadge,
  EmptyState,
  ErrorNote,
  Field,
  ListingPill,
  SubmitButton,
  UrgencyBadge,
  inputClass,
} from './ui';
import { UpiCheckoutModal } from './UpiCheckoutModal';

type FeedFilter = 'all' | 'free' | 'commercial';
type SortMode = 'nearest' | 'recent';

export function ReceiverView({
  donations,
  matches,
  userId,
  userName,
}: {
  donations: Donation[];
  matches: Match[];
  userId: string;
  userName: string;
}) {
  const [myLocation, setMyLocation] = useState(LOCATION_NAMES[0]);
  const [orgName, setOrgName] = useState(userName === 'Guest' ? '' : userName);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<Category>('Food');
  const [quantityNeeded, setQuantityNeeded] = useState('1');
  const [urgency, setUrgency] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [sortByNearest, setSortByNearest] = useState(true);
  const [pendingClaim, setPendingClaim] = useState<{ donation: Donation; express: boolean } | null>(null);

  // STRICT PRIVACY: receivers see only their own orders + OTPs.
  const myOrders = matches.filter((m) => (m?.ownerId || 'demo-user') === userId);

  async function handlePostRequest(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantityNeeded);
    if (!itemName.trim() || !orgName.trim() || !Number.isFinite(qty) || qty <= 0) {
      setError('Please fill in your organisation, item name and quantity.');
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
        location: myLocation,
        receiverName: orgName.trim(),
        ownerId: userId,
        createdAt: Date.now(),
      });
      setItemName('');
      setQuantityNeeded('1');
    } catch (err) {
      console.error(err);
      setError('Could not save the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function claim(d: Donation, express: boolean) {
    setClaimError(null);
    const paid = (d?.listingType || 'free') === 'commercial' || express;
    if (paid) {
      setPendingClaim({ donation: d, express });
      return;
    }
    await finalizeClaim(d, express, null, null);
  }

  async function finalizeClaim(
    d: Donation,
    express: boolean,
    txnId: string | null,
    totalPaid: number | null,
  ) {
    const otp = generateOtp();
    try {
      await runTransaction(db, async (tx) => {
        const matchRef = doc(collection(db, 'matches'));
        tx.set(matchRef, {
          requestId: d.id,
          requestName: d?.itemName || 'Item',
          receiverName: orgName || 'Receiver',
          receiverLocation: myLocation,
          donorLocation: d?.location || '',
          category: d?.category || 'Food',
          quantityNeeded: d?.quantity ?? 1,
          quantityFilled: d?.quantity ?? 1,
          urgency: d?.urgency || 'Medium',
          status: 'Matched',
          pickupOtp: otp,
          ownerId: userId,
          donorId: d?.ownerId || 'demo-user',
          listingType: d?.listingType || 'free',
          price: (d?.listingType || 'free') === 'commercial' ? d?.price ?? 0 : 0,
          expressFee: express ? 1 : 0,
          paymentStatus: paid(d) ? 'Paid' : 'Unpaid',
          transactionId: txnId,
          donationIds: [d.id],
          donationNames: [`${d?.itemName || 'Item'} (x${d?.quantity ?? 1})`],
          createdAt: Date.now(),
        });
        tx.update(doc(db, 'donations', d.id), { matchId: matchRef.id });
      });
      // Mark the donation's match on the feed copy too.
      await updateDoc(doc(db, 'donations', d.id), { claimedTotal: totalPaid ?? 0 }).catch(() => undefined);
    } catch (err) {
      console.error(err);
      setClaimError('Could not complete the claim. Please try again.');
    }
  }

  function paid(d: Donation): boolean {
    return (d?.listingType || 'free') === 'commercial';
  }

  const filtered = useMemo(() => {
    let list = donations.filter((d) => !d?.matchId);
    if (feedFilter === 'free') list = list.filter((d) => (d?.listingType || 'free') === 'free');
    if (feedFilter === 'commercial') list = list.filter((d) => d?.listingType === 'commercial');
    if (sortByNearest) {
      list = [...list].sort(
        (a, b) => haversineKm(myLocation, a?.location) - haversineKm(myLocation, b?.location),
      );
    }
    return list;
  }, [donations, feedFilter, sortByNearest, myLocation]);

  const nearestKm = filtered.length
    ? Math.min(...filtered.map((d) => haversineKm(myLocation, d?.location)))
    : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-4">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-gray-900">My location</h2>
              <p className="text-xs text-gray-500">Distances are measured from here</p>
            </div>
          </div>
          <select value={myLocation} onChange={(e) => setMyLocation(e.target.value)} className={inputClass}>
            {LOCATION_NAMES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </Card>

        <Card>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-gray-900">Post a request</h2>
              <p className="text-xs text-gray-500">NGOs, schools and buyers</p>
            </div>
          </div>
          <form onSubmit={handlePostRequest} className="space-y-3">
            <Field label="Organisation / your name">
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. Sunrise Public School" className={inputClass} />
            </Field>
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className={inputClass}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Item name">
                <input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Notebooks" className={inputClass} />
              </Field>
              <Field label="Qty needed">
                <input type="number" min={1} value={quantityNeeded} onChange={(e) => setQuantityNeeded(e.target.value)} className={inputClass} />
              </Field>
            </div>
            <Field label="Urgency">
              <select value={urgency} onChange={(e) => setUrgency(e.target.value as 'High' | 'Medium' | 'Low')} className={inputClass}>
                {['High', 'Medium', 'Low'].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </Field>
            <ErrorNote message={error} />
            <SubmitButton submitting={submitting}>Post Request</SubmitButton>
          </form>
        </Card>
      </div>

      <div className="space-y-6">
        {claimError && <ErrorNote message={claimError} />}

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Available listings ({filtered.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
                {([['all', 'All'], ['free', 'Free'], ['commercial', 'Commercial']] as [FeedFilter, string][]).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFeedFilter(k)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      feedFilter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSortByNearest((s) => !s)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  sortByNearest
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                Sort by Nearest
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No listings here yet" hint="Available items matching this filter will appear instantly." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((d) => {
                const km = haversineKm(myLocation, d?.location);
                const isNearest = nearestKm !== null && km === nearestKm;
                return (
                  <Card key={d.id} className="flex flex-col p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-900">{d?.itemName || 'Item'}</p>
                      <CategoryBadge category={d?.category || 'Food'} />
                      <ListingPill listingType={d?.listingType || 'free'} price={d?.price ?? 0} />
                      {sortByNearest && isNearest && (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                          NEAREST MATCH
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Qty {d?.quantity ?? 0} · {d?.condition || '—'} · {d?.ownerName || 'Anonymous'}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-sky-700">
                      <MapPin className="h-3.5 w-3.5" />
                      {formatDistMins(km)}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={pendingClaim?.donation.id === d.id ? pendingClaim.express : false}
                          onChange={(e) =>
                            setPendingClaim(e.target.checked ? { donation: d, express: true } : null)
                          }
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        +₹{EXPRESS_FEE} express
                      </label>
                      <button
                        type="button"
                        onClick={() => (paid(d) ? setPendingClaim({ donation: d, express: false }) : claim(d, false))}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      >
                        {(d?.listingType || 'free') === 'commercial' || pendingClaim?.express ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        {(d?.listingType || 'free') === 'commercial'
                          ? `Buy ₹${d?.price ?? 0}`
                          : 'Claim Free'}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Private order tickets */}
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
            My orders &amp; pickup OTPs ({myOrders.length}) — private
          </h2>
          {myOrders.length === 0 ? (
            <Card>
              <p className="text-sm text-gray-500">No orders yet. Claim a listing above to get your pickup OTP.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {myOrders.map((m) => (
                <Card key={m.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-gray-900">{m?.requestName || 'Order'}</p>
                        <CategoryBadge category={m?.category || 'Food'} />
                        <UrgencyBadge urgency={m?.urgency || 'Medium'} />
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            m?.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {m?.paymentStatus === 'Paid' ? `Paid · ${m?.transactionId || ''}` : 'Free claim'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        {(m?.donationNames || []).join(', ')} · from {m?.donorLocation || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                      <ShieldCheck className="h-5 w-5 text-emerald-600" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                          Pickup OTP
                        </p>
                        <p className="font-mono text-lg font-bold tracking-[0.25em] text-emerald-800">
                          {m?.pickupOtp || '----'}
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <UpiCheckoutModal
        open={!!pendingClaim && ((pendingClaim.donation?.listingType || 'free') === 'commercial' || pendingClaim.express)}
        onClose={() => setPendingClaim(null)}
        orderName={pendingClaim?.donation?.itemName || 'Order'}
        itemPrice={
          pendingClaim?.donation?.listingType === 'commercial' ? pendingClaim?.donation?.price ?? 0 : 0
        }
        express={pendingClaim?.express || false}
        onPaid={async (txnId) => {
          if (!pendingClaim) return;
          const total =
            (pendingClaim.donation?.listingType === 'commercial'
              ? pendingClaim.donation?.price ?? 0
              : 0) + (pendingClaim.express ? EXPRESS_FEE : 0);
          await finalizeClaim(pendingClaim.donation, pendingClaim.express, txnId, total);
          setPendingClaim(null);
        }}
      />
      {/* keep Navigation icon referenced for future route links */}
      <span className="hidden"><Navigation className="h-3 w-3" /></span>
    </div>
  );
}
