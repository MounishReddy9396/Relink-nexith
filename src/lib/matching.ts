import { useMemo } from 'react';
import { distanceKm } from '@/types';
import type { Category, Donation, Match, Request } from '@/types';
import { CATEGORY_META } from '@/types';

export interface RankedDonation extends Donation {
  distKm: number;
  freshness: number; // 0..1, higher = fresher/safer
  score: number;
}

const URGENCY_WEIGHT = { High: 100, Medium: 50, Low: 10 } as const;

function freshnessOf(d: Donation): number {
  const e = (d.extra ?? {}) as Record<string, unknown>;
  if (d.category === 'Food') {
    const since = Number(e.hoursSinceCooked ?? 0);
    const window = Number(e.safeWindowHrs ?? 1) || 1;
    return Math.max(0, Math.min(1, 1 - since / window));
  }
  if (d.category === 'Medical & Hygiene' && typeof e.expiryDate === 'string') {
    const days = (new Date(e.expiryDate).getTime() - Date.now()) / 86400000;
    return days <= 0 ? 0 : Math.min(1, days / 180);
  }
  return 1;
}

export function rankDonations(request: Request, donations: Donation[]): RankedDonation[] {
  return donations
    .filter((d) => !d.matchId && d.category === request.category)
    .map((d) => {
      const dist = distanceKm(d.location, request.location);
      const fresh = freshnessOf(d);
      // Sub-type compatibility: count shared category fields with matching values.
      const rExtra = (request.extra ?? {}) as Record<string, unknown>;
      const dExtra = (d.extra ?? {}) as Record<string, unknown>;
      const fields = CATEGORY_META[request.category].fields.map((f) => f.name);
      let overlap = 0;
      for (const f of fields) {
        if (rExtra[f] !== undefined && dExtra[f] !== undefined && rExtra[f] === dExtra[f]) {
          overlap += 1;
        }
      }
      const distScore = Number.isFinite(dist) ? Math.max(0, 60 - dist * 4) : 10;
      const score =
        distScore +
        URGENCY_WEIGHT[request.urgency] * 0.5 +
        fresh * 40 +
        overlap * 15;
      return { ...d, distKm: dist, freshness: fresh, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function pickAutoMatch(request: Request, donations: Donation[]): RankedDonation[] {
  const ranked = rankDonations(request, donations);
  const picked: RankedDonation[] = [];
  let filled = 0;
  for (const d of ranked) {
    if (filled >= request.quantityNeeded) break;
    picked.push(d);
    filled += d.quantity;
  }
  return picked;
}

export function matchDistance(m: Match): number {
  return distanceKm(m.donorLocation, m.receiverLocation);
}

export function freshnessInfo(d: Donation): { label: string; pct: number; expired: boolean } {
  const e = (d.extra ?? {}) as Record<string, unknown>;
  if (d.category === 'Food') {
    const since = Number(e.hoursSinceCooked ?? 0);
    const window = Number(e.safeWindowHrs ?? 1) || 1;
    const pct = Math.max(0, Math.min(100, ((window - since) / window) * 100));
    const hrsLeft = Math.max(0, window - since);
    return {
      label: hrsLeft <= 0 ? 'Expired' : `${hrsLeft.toFixed(1)} hrs safe`,
      pct,
      expired: hrsLeft <= 0,
    };
  }
  if (d.category === 'Medical & Hygiene' && typeof e.expiryDate === 'string') {
    const days = Math.ceil((new Date(e.expiryDate).getTime() - Date.now()) / 86400000);
    return {
      label: days <= 0 ? 'Expired' : `${days} days to expiry`,
      pct: days <= 0 ? 0 : Math.min(100, (days / 180) * 100),
      expired: days <= 0,
    };
  }
  return { label: '', pct: 100, expired: false };
}
