import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { UtensilsCrossed, Shirt, GraduationCap, Leaf, Recycle, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import type { Category, Donation, Match, Request } from '@/types';
import { CATEGORY_ACCENTS, CATEGORY_ICONS, Card } from './ui';

// Rough demo conversion factors per item unit.
const CO2_PER_ITEM_KG = 2.5;
const WASTE_PER_ITEM_KG = 1.8;

const KUPPAM: [number, number] = [12.65, 78.34];

function geocode(name: string, fallback: [number, number]): [number, number] {
  const n = name.trim().toLowerCase();
  const known: Record<string, [number, number]> = {
    kuppam: [12.65, 78.34],
    'krishnagiri': [12.52, 78.21],
    hosur: [12.74, 77.83],
    tirupattur: [12.49, 78.57],
    vaniyambadi: [12.68, 78.62],
    chittoor: [13.22, 79.1],
    bangalore: [12.97, 77.59],
    bengaluru: [12.97, 77.59],
  };
  for (const key of Object.keys(known)) {
    if (n.includes(key)) return known[key];
  }
  // Deterministic jitter around Kuppam so unknown locations still render on the map.
  let hash = 0;
  for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) % 1000;
  const dLat = ((hash % 20) - 10) / 100;
  const dLng = (((hash / 20) | 0) % 20 - 10) / 100;
  return [fallback[0] + dLat, fallback[1] + dLng];
}

function pinIcon(kind: 'donation' | 'urgent' | 'normal') {
  const color = kind === 'donation' ? '#34d399' : kind === 'urgent' ? '#ef4444' : '#fbbf24';
  return divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid rgba(255,255,255,0.85);box-shadow:0 0 10px ${color}80;"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function DashboardTab({
  matches,
  donations,
  requests,
}: {
  matches: Match[];
  donations: Donation[];
  requests: Request[];
}) {
  const delivered = useMemo(() => matches.filter((m) => m.status === 'Delivered'), [matches]);
  const totals: Record<Category, number> = { Food: 0, Clothes: 0, Education: 0 };
  for (const m of delivered) totals[m.category] += m.quantityFilled;

  const totalDelivered = totals.Food + totals.Clothes + totals.Education;
  const co2Saved = Math.round(totalDelivered * CO2_PER_ITEM_KG);
  const wasteSaved = Math.round(totalDelivered * WASTE_PER_ITEM_KG);

  const barData = (['Food', 'Clothes', 'Education'] as Category[]).map((c) => ({
    name: c,
    delivered: totals[c],
  }));
  const donutData = barData.filter((d) => d.delivered > 0);
  const DONUT_COLORS = ['#fbbf24', '#38bdf8', '#34d399'];

  const points = useMemo(
    () => [
      ...donations
        .filter((d) => !d.matchId)
        .map((d) => ({
          kind: 'donation' as const,
          pos: geocode(d.location, KUPPAM),
          title: `${d.itemName} (x${d.quantity})`,
          sub: `${d.category} · ${d.location}`,
        })),
      ...requests
        .filter((r) => r.urgency !== 'Low')
        .map((r) => ({
          kind: 'urgent' as const,
          pos: geocode(r.location, KUPPAM),
          title: `${r.itemName} (needs ${r.quantityNeeded})`,
          sub: `${r.category} · ${r.location} · ${r.urgency} urgency`,
        })),
      ...requests
        .filter((r) => r.urgency === 'Low')
        .map((r) => ({
          kind: 'normal' as const,
          pos: geocode(r.location, KUPPAM),
          title: `${r.itemName} (needs ${r.quantityNeeded})`,
          sub: `${r.category} · ${r.location} · ${r.urgency} urgency`,
        })),
    ],
    [donations, requests],
  );

  return (
    <div className="space-y-8">
      {/* Impact counters */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {(['Food', 'Clothes', 'Education'] as Category[]).map((key) => {
          const Icon = CATEGORY_ICONS[key];
          const accent = CATEGORY_ACCENTS[key];
          return (
            <div
              key={key}
              className={`glass rounded-2xl border p-5 text-center shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-1 ${accent.ring}`}
            >
              <Icon className={`mx-auto h-7 w-7 ${accent.text}`} />
              <p className={`mt-2 text-4xl font-bold tracking-tight ${accent.text}`}>
                {totals[key]}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-100/60">
                {key} items delivered
              </p>
            </div>
          );
        })}
        <div className="glass rounded-2xl border border-emerald-400/25 p-5 text-center shadow-lg shadow-emerald-500/10">
          <Leaf className="mx-auto h-7 w-7 text-emerald-300" />
          <p className="mt-2 text-4xl font-bold tracking-tight text-emerald-300">
            {co2Saved.toLocaleString()}
            <span className="text-base"> kg</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-100/60">CO2 saved</p>
        </div>
        <div className="glass rounded-2xl border border-amber-400/25 p-5 text-center shadow-lg shadow-amber-500/10">
          <Recycle className="mx-auto h-7 w-7 text-amber-300" />
          <p className="mt-2 text-4xl font-bold tracking-tight text-amber-300">
            {wasteSaved.toLocaleString()}
            <span className="text-base"> kg</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-100/60">Waste diverted</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-semibold text-emerald-50">Delivered items by category</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData}>
              <XAxis dataKey="name" stroke="#6ee7b7" tick={{ fill: '#a7f3d0', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#a7f3d0', fontSize: 12 }} stroke="#6ee7b7" />
              <Tooltip
                contentStyle={{
                  background: '#0c231a',
                  border: '1px solid rgba(52,211,153,0.3)',
                  borderRadius: 10,
                  color: '#d1fae5',
                }}
              />
              <Bar dataKey="delivered" radius={[8, 8, 0, 0]}>
                {barData.map((entry, i) => (
                  <Cell key={i} fill={DONUT_COLORS[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 className="mb-4 font-semibold text-emerald-50">Impact share</h3>
          {donutData.length === 0 ? (
            <p className="flex h-[260px] items-center justify-center text-sm text-emerald-200/50">
              Mark deliveries as complete to see the impact split.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="delivered"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={4}
                >
                  {donutData.map((entry, i) => (
                    <Cell key={i} fill={DONUT_COLORS[i]} stroke="rgba(0,0,0,0.2)" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0c231a',
                    border: '1px solid rgba(52,211,153,0.3)',
                    borderRadius: 10,
                    color: '#d1fae5',
                  }}
                />
                <Legend wrapperStyle={{ color: '#a7f3d0' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Map */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-semibold text-emerald-50">
            <MapPin className="h-5 w-5 text-emerald-300" />
            Live resource map · Kuppam &amp; nearby
          </h3>
          <div className="flex gap-4 text-xs text-emerald-200/70">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Available donations
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Urgent requests
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Other requests
            </span>
          </div>
        </div>
        <div className="h-[420px] overflow-hidden rounded-xl border border-emerald-400/20">
          <MapContainer center={KUPPAM} zoom={9} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {points.map((p, i) => (
              <Marker key={i} position={p.pos} icon={pinIcon(p.kind)}>
                <Popup>
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-xs opacity-70">{p.sub}</p>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </Card>

      {/* Recent deliveries */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-200/50">
          Recent deliveries
        </h2>
        {delivered.length === 0 ? (
          <Card>
            <p className="text-sm text-emerald-200/60">
              No deliveries marked as complete yet. Move matches to “Delivered” in the
              Delivery Tracker and they will be counted here.
            </p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {delivered.map((m) => (
              <Card key={m.id} className="flex items-center justify-between p-4 hover:-translate-y-0.5">
                <div>
                  <p className="font-medium text-emerald-50">
                    {m.requestName} → {m.receiverName}
                  </p>
                  <p className="text-sm text-emerald-200/50">{m.donationNames.join(', ')}</p>
                </div>
                <span className="text-sm font-semibold text-emerald-300">
                  {m.quantityFilled} {m.category.toLowerCase()} items
                </span>
              </Card>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
