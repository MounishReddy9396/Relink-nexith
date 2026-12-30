import { useMemo, useState } from 'react';
import { updateDoc, doc } from 'firebase/firestore';
import {
  Truck,
  MapPin,
  Lock,
  ShieldCheck,
  BadgeCheck,
  Navigation,
  PackageCheck,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { db } from '@/lib/firebase';
import type { Match } from '@/types';
import { formatDistMins, haversineKm, locationCoords, transitMins } from '@/types';
import { Card, EmptyState } from './ui';

function pin(color: string) {
  return divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid rgba(255,255,255,0.9);box-shadow:0 0 10px ${color}90;"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function AgentView({
  matches,
  userId,
}: {
  matches: Match[];
  userId: string;
}) {
  // Agents see ONLY dispatch cards. Assign unassigned matches to this agent on first view.
  const assigned = matches.filter(
    (m) => m?.agentId === userId || (!m?.agentId && m?.status && m.status !== 'Delivered'),
  );

  async function assign(m: Match) {
    if (m?.agentId === userId) return;
    try {
      await updateDoc(doc(db, 'matches', m.id), { agentId: userId });
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
          <Truck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-semibold text-gray-900">Dispatch queue</h2>
          <p className="text-xs text-gray-500">
            Collect and drop — no prices or private histories shown
          </p>
        </div>
      </div>

      {assigned.length === 0 ? (
        <EmptyState
          title="No dispatches assigned"
          hint="When a receiver claims an item, the pickup run appears here."
        />
      ) : (
        assigned.map((m) => {
          if (m?.agentId !== userId) assign(m);
          return <DispatchCard key={m.id} match={m} />;
        })
      )}
    </div>
  );
}

function DispatchCard({ match: m }: { match: Match }) {
  const [otpInput, setOtpInput] = useState('');
  const [unlocked, setUnlocked] = useState((m?.status || '') !== 'Matched');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const status = m?.status || 'Matched';
  const otp = m?.pickupOtp || m?.pickupPin || '';
  const km = haversineKm(m?.donorLocation, m?.receiverLocation);
  const mins = transitMins(km);

  const pickup = locationCoords(m?.donorLocation);
  const drop = locationCoords(m?.receiverLocation);

  async function verifyOtp() {
    if (otpInput.trim() === otp) {
      setOtpError(null);
      setBusy(true);
      try {
        await updateDoc(doc(db, 'matches', m.id), { status: 'In Transit' });
        setUnlocked(true);
      } catch (err) {
        console.error(err);
        setOtpError('Could not verify. Try again.');
      } finally {
        setBusy(false);
      }
    } else {
      setOtpError('Incorrect OTP. Ask the donor/receiver for the 4-digit code.');
    }
  }

  async function confirmDelivery() {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'matches', m.id), { status: 'Delivered' });
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  const gmapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${pickup.lat},${pickup.lng}&destination=${drop.lat},${drop.lng}`;

  return (
    <Card className="overflow-hidden p-0">
      {/* Step A: pickup header — always visible */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-gray-900">
              Collect from: <span className="text-emerald-700">{m?.donorLocation || '—'}</span>
            </p>
            <p className="text-sm text-gray-500">
              → Deliver to: <span className="text-sky-700">{m?.receiverLocation || '—'}</span>
            </p>
            <p className="mt-0.5 text-xs text-gray-400">
              {(m?.donationNames || []).join(', ')} · {(m?.quantityFilled || 0)} items
            </p>
          </div>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            status === 'Delivered'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : status === 'In Transit'
                ? 'border-sky-200 bg-sky-50 text-sky-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {status}
        </span>
      </div>

      {!unlocked ? (
        /* OTP gate — route hidden */
        <div className="p-5">
          <div className="mx-auto max-w-sm rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
            <Lock className="mx-auto mb-2 h-6 w-6 text-amber-600" />
            <p className="text-sm font-semibold text-amber-800">
              Verify Pickup OTP to unlock delivery route
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Ask the donor/receiver for the 4-digit OTP.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                value={otpInput}
                onChange={(e) => {
                  setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setOtpError(null);
                }}
                placeholder="0000"
                inputMode="numeric"
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-center font-mono text-lg tracking-[0.4em] text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
              <button
                type="button"
                onClick={verifyOtp}
                disabled={otpInput.length !== 4 || busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Verify
              </button>
            </div>
            {otpError && <p className="mt-2 text-xs text-red-600">{otpError}</p>}
          </div>
        </div>
      ) : (
        /* Step B: unlocked route */
        <div className="p-5">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-700">
            <BadgeCheck className="h-4 w-4" />
            OTP Verified • Route Unlocked
          </div>

          <RouteMap
            pickup={[pickup.lat, pickup.lng]}
            drop={[drop.lat, drop.lng]}
            donorLoc={m?.donorLocation || 'Pickup'}
            receiverLoc={m?.receiverLocation || 'Drop-off'}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="inline-flex items-center gap-1.5 font-medium text-sky-700">
                <MapPin className="h-4 w-4" />
                {formatDistMins(km)}
              </p>
              <p className="text-xs text-gray-400">
                Pickup → Drop-off straight-line estimate · ETA {mins} mins
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href={gmapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Navigation className="h-4 w-4" />
                Google Maps
                <ExternalLink className="h-3 w-3" />
              </a>
              {status !== 'Delivered' && (
                <button
                  type="button"
                  onClick={confirmDelivery}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                  Confirm Final Delivery
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

function RouteMap({
  pickup,
  drop,
  donorLoc,
  receiverLoc,
}: {
  pickup: [number, number];
  drop: [number, number];
  donorLoc: string;
  receiverLoc: string;
}) {
  const center = useMemo<[number, number]>(
    () => [(pickup[0] + drop[0]) / 2, (pickup[1] + drop[1]) / 2],
    [pickup, drop],
  );
  return (
    <div className="h-72 overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={center} zoom={10} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={pickup} icon={pin('#10b981')}>
          <Popup>
            <b>Pickup</b>
            <br />
            {donorLoc}
          </Popup>
        </Marker>
        <Marker position={drop} icon={pin('#ef4444')}>
          <Popup>
            <b>Drop-off</b>
            <br />
            {receiverLoc}
          </Popup>
        </Marker>
        <Polyline positions={[pickup, drop]} pathOptions={{ color: '#10b981', weight: 3, dashArray: '6 8' }} />
      </MapContainer>
    </div>
  );
}
