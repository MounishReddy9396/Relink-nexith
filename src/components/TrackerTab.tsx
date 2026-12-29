import { useEffect, useMemo, useState } from 'react';
import { updateDoc, doc } from 'firebase/firestore';
import {
  Truck,
  PackageCheck,
  Lock,
  ShieldCheck,
  Unlock,
  UserCheck,
  Navigation,
  Radio,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { db } from '@/lib/firebase';
import type { Match, MatchStatus } from '@/types';
import { hubCoords, HUBS, formatDistance } from '@/types';
import { Card, CategoryBadge, EmptyState, UrgencyBadge, GradientProgress } from './ui';

const FLOW: MatchStatus[] = ['Matched', 'Volunteer Assigned', 'Picked Up', 'In Transit', 'Delivered'];

const STATUS_STYLES: Record<MatchStatus, string> = {
  Matched: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  'Volunteer Assigned': 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  'Picked Up': 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  'In Transit': 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

const NEXT_ACTION: Partial<Record<MatchStatus, { label: string; icon: typeof Truck }>> = {
  Matched: { label: 'Assign Volunteer', icon: UserCheck },
  'Volunteer Assigned': { label: 'Confirm Pickup', icon: Truck },
  'Picked Up': { label: 'Start Transit', icon: Navigation },
  'In Transit': { label: 'Mark Delivered', icon: PackageCheck },
};

function coordsOf(location: string): [number, number] {
  const hub = hubCoords(location);
  if (hub) return [hub.lat, hub.lng];
  let hash = 0;
  const n = location.trim().toLowerCase();
  for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) % 1000;
  return [12.65 + ((hash % 20) - 10) / 100, 78.34 + ((((hash / 20) | 0) % 20) - 10) / 100];
}

function pin(color: string) {
  return divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid rgba(255,255,255,0.85);box-shadow:0 0 10px ${color}80;"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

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
  onAdvance: (match: Match) => Promise<void>;
}) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [telemetry, setTelemetry] = useState(false);
  const [progress, setProgress] = useState(0);

  const donorPos = useMemo(() => coordsOf(m.donorLocation), [m.donorLocation]);
  const receiverPos = useMemo(() => coordsOf(m.receiverLocation), [m.receiverLocation]);

  // Simulated live telemetry: volunteer marker moves along the route.
  useEffect(() => {
    if (!telemetry) return;
    setProgress(0);
    const id = setInterval(() => setProgress((p) => (p >= 1 ? 1 : p + 0.02)), 120);
    return () => clearInterval(id);
  }, [telemetry, m.id]);

  const volunteerPos: [number, number] = [
    donorPos[0] + (receiverPos[0] - donorPos[0]) * progress,
    donorPos[1] + (receiverPos[1] - donorPos[1]) * progress,
  ];

  const totalKm = m.distanceKm >= 0 ? m.distanceKm : 0;
  const remainingKm = Math.round(totalKm * (1 - progress) * 10) / 10;
  const etaMin = Math.round(remainingKm * 3);

  const pinRequired = m.status === 'Volunteer Assigned' && !!m.pickupPin;
  const locked = pinRequired && !unlocked;
  const action = NEXT_ACTION[m.status];

  function verifyPin() {
    if (pinInput.trim() === m.pickupPin) {
      setUnlocked(true);
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Ask the donor for the 4-digit pickup PIN.');
    }
  }

  async function handleAdvance() {
    setBusy(true);
    try {
      await onAdvance(m);
      setPinInput('');
      setUnlocked(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="hover:-translate-y-0.5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-emerald-50">
              {m.requestName} → {m.receiverName}
            </p>
            <CategoryBadge category={m.category} />
            <UrgencyBadge urgency={m.urgency} />
          </div>
          <p className="mt-1 text-sm text-emerald-200/50">
            {m.donorLocation} → {m.receiverLocation}
            {Number.isFinite(m.distanceKm) && m.distanceKm >= 0
              ? ` · ${formatDistance(m.distanceKm)}`
              : ''}
          </p>
          <p className="mt-0.5 text-xs text-emerald-200/40">
            From: {m.donationNames.join(', ')}
          </p>

          {m.pickupPin && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span className="text-xs text-emerald-200/70">Pickup PIN</span>
              <span className="font-mono text-base font-bold tracking-[0.3em] text-emerald-300">
                {m.pickupPin}
              </span>
            </div>
          )}

          <div className="mt-3 max-w-sm">
            <GradientProgress
              value={m.quantityFilled}
              max={m.quantityNeeded}
              barClass={
                m.status === 'Delivered'
                  ? 'from-emerald-400 to-teal-500'
                  : 'from-sky-400 to-blue-500'
              }
            />
          </div>

          {/* Step flow */}
          <div className="mt-4 flex items-center gap-1">
            {FLOW.map((step, i) => {
              const active = FLOW.indexOf(m.status) >= i;
              return (
                <div key={step} className="flex flex-1 flex-col items-center">
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors duration-500 ${
                      active ? 'bg-gradient-to-r from-emerald-400 to-teal-400' : 'bg-white/10'
                    }`}
                  />
                  <span
                    className={`mt-1 text-[10px] leading-tight ${active ? 'text-emerald-300' : 'text-emerald-200/40'}`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-end gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[m.status]}`}
          >
            {m.status}
          </span>

          {action && (
            <button
              type="button"
              onClick={handleAdvance}
              disabled={busy || locked}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-[1.02] hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              <action.icon className="h-4 w-4" />
              {action.label}
            </button>
          )}

          {locked && (
            <div className="w-56 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                <Lock className="h-3.5 w-3.5" />
                Enter pickup PIN to confirm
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
          )}

          {m.status === 'Delivered' && (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-300">
              <PackageCheck className="h-4 w-4" /> Complete
            </span>
          )}
        </div>
      </div>

      {/* Live route map */}
      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-200/50">
            <Radio className={`h-3.5 w-3.5 ${telemetry ? 'text-red-400 animate-pulse' : ''}`} />
            Live GPS Telemetry
          </p>
          <button
            type="button"
            onClick={() => setTelemetry((t) => !t)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              telemetry
                ? 'border-red-400/50 bg-red-500/15 text-red-300'
                : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${telemetry ? 'animate-pulse bg-red-400' : 'bg-emerald-400'}`}
            />
            {telemetry ? 'Telemetry ON · Live' : 'Start simulation'}
          </button>
        </div>
        <div className="h-64 overflow-hidden rounded-xl border border-emerald-400/20">
          <MapContainer
            center={[donorPos[0], donorPos[1]]}
            zoom={9}
            scrollWheelZoom
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={donorPos} icon={pin('#34d399')}>
              <Popup>
                <b>Donor</b>
                <br />
                {m.donorLocation}
              </Popup>
            </Marker>
            <Marker position={receiverPos} icon={pin('#ef4444')}>
              <Popup>
                <b>Receiver</b>
                <br />
                {m.receiverLocation} · {m.receiverName}
              </Popup>
            </Marker>
            {telemetry && (
              <Marker position={volunteerPos} icon={pin('#38bdf8')}>
                <Popup>
                  <b>Volunteer</b>
                  <br />
                  ETA {Math.max(0, etaMin)} min · {remainingKm} km remaining
                </Popup>
              </Marker>
            )}
            <Polyline positions={[donorPos, receiverPos]} color="#34d399" weight={2} dashArray="6 8" />
          </MapContainer>
        </div>
        {telemetry && (
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-2 text-emerald-200/70">
              <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
              Volunteer en route
            </span>
            <span className="font-semibold text-emerald-300">
              ETA {Math.max(0, etaMin)} min
            </span>
            <span className="text-emerald-200/50">{remainingKm} km remaining</span>
          </div>
        )}
        <p className="mt-1 text-[11px] text-emerald-200/40">
          Route spans {HUBS.length} known hubs region; straight-line estimate.
        </p>
      </div>
    </Card>
  );
}
