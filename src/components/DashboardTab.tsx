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
  AreaChart,
  Area,
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { Leaf, Recycle, MapPin, TrendingUp } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import type { Category, Donation, Match, Request } from '@/types';
import { CATEGORIES, CATEGORY_META, HUBS, hubCoords } from '@/types';
import { Card, CATEGORY_ACCENTS } from './ui';

const CO2_PER_ITEM_KG = 2.5;
const WASTE_PER_ITEM_KG = 1.8;
const KUPPAM: [number, number] = [12.65, 78.34];

function geocode(name: string): [number, number] {
  const hub = hubCoords(name);
  if (hub) return [hub.lat, hub.lng];
  let hash = 0;
  const n = name.trim().toLowerCase();
  for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) % 1000;
  return [KUPPAM[0] + ((hash % 20) - 10) / 100, KUPPAM[1] + ((((hash / 20) | 0) % 20) - 10) / 100];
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
  const totals: Record<Category, number> = useMemo(() => {
    const t = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    for (const m of delivered) t[m.category] += m.quantityFilled;
    return t;
  }, [delivered]);

  const totalDelivered = CATEGORIES.reduce((s, c) => s + totals[c], 0);
  const co2Saved = Math.round(totalDelivered * CO2_PER_ITEM_KG);
  const wasteSaved = Math.round(totalDelivered * WASTE_PER_ITEM_KG);
  const activeRescues = matches.filter((m) => m.status !== 'Delivered').length;

  const barData = CATEGORIES.map((c) => ({ name: c, delivered: totals[c], fill: CATEGORY_META[c].color }));
  const donutData = barData.filter((d) => d.delivered > 0);

  // Timeline of delivered items over the last deliveries (cumulative).
  const timeline = useMemo(() => {
    const sorted = [...delivered].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    let cum = 0;
    return sorted.map((m, i) => {
      cum += m.quantityFilled;
      return { step: i + 1, cumulative: cum };
    });
  }, [delivered]);

  const points = useMemo(
    () => [
      ...donations
        .filter((d) => !d.matchId)
        .map((d) => ({
          kind: 'donation' as const,
          pos: geocode(d.location),
          title: `${d.itemName} (x${d.quantity})`,
          sub: `${d.category} · ${d.location}`,
        })),
      ...requests.map((r) => ({
        kind: (r.urgency === 'High' ? 'urgent' : 'normal') as 'urgent' | 'normal',
        pos: geocode(r.location),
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
        {CATEGORIES.slice(0, 3).map((key) => {
          const accent = CATEGORY_ACCENTS[key];
          return (
            <div
              key={key}
              className={`glass rounded-2xl border p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 ${accent.ring} ${accent.glow}`}
            >
              <p className={`mt-1 text-4xl font-bold tracking-tight ${accent.text}`}>
                {totals[key]}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-100/60">
                {key} items delivered
              </p>
            </div>
          );
        })}
        <div className="glass rounded-2xl border border-emerald-400/25 p-5 text-center shadow-lg shadow-emerald-500/10">
          <Leaf className="mx-auto h-6 w-6 text-emerald-300" />
          <p className="mt-1 text-4xl font-bold tracking-tight text-emerald-300">
            {co2Saved.toLocaleString()}
            <span className="text-base"> kg</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-100/60">CO2 prevented</p>
        </div>
        <div className="glass rounded-2xl border border-amber-400/25 p-5 text-center shadow-lg shadow-amber-500/10">
          <Recycle className="mx-auto h-6 w-6 text-amber-300" />
          <p className="mt-1 text-4xl font-bold tracking-tight text-amber-300">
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
              <XAxis dataKey="name" tick={{ fill: '#a7f3d0', fontSize: 10 }} stroke="#6ee7b7" interval={0} />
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
                  <Cell key={i} fill={entry.fill} />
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
                    <Cell key={i} fill={entry.fill} stroke="rgba(0,0,0,0.2)" />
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

      {/* Cumulative trend */}
      <Card>
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-emerald-50">
          <TrendingUp className="h-5 w-5 text-emerald-300" />
          Cumulative rescues over time
        </h3>
        {timeline.length < 2 ? (
          <p className="py-8 text-center text-sm text-emerald-200/50">
            Complete more deliveries to reveal the trend line.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={timeline}>
              <defs>
                <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="step" tick={{ fill: '#a7f3d0', fontSize: 12 }} stroke="#6ee7b7" />
              <YAxis allowDecimals={false} tick={{ fill: '#a7f3d0', fontSize: 12 }} stroke="#6ee7b7" />
              <Tooltip
                contentStyle={{
                  background: '#0c231a',
                  border: '1px solid rgba(52,211,153,0.3)',
                  borderRadius: 10,
                  color: '#d1fae5',
                }}
              />
              <Area type="monotone" dataKey="cumulative" stroke="#34d399" fill="url(#tl)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Map */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-semibold text-emerald-50">
            <MapPin className="h-5 w-5 text-emerald-300" />
            Live resource map · Kuppam, Palamaner, V.Kota, Chittoor region
          </h3>
          <div className="flex flex-wrap gap-4 text-xs text-emerald-200/70">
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
      <p className="text-center text-xs text-emerald-200/40">
        Tracking {activeRescues} active {activeRescues === 1 ? 'rescue' : 'rescues'} across{' '}
        {HUBS.length} local hubs.
      </p>
    </div>
  );
}
