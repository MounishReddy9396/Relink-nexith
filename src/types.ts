export type Category = 'Food' | 'Clothes' | 'Education' | 'Medical' | 'Electronics';
export type Urgency = 'High' | 'Medium' | 'Low';
export type MatchStatus = 'Matched' | 'Collected' | 'In Transit' | 'Delivered';
export type ListingType = 'free' | 'commercial';
export type PaymentStatus = 'Unpaid' | 'Paid';
export type Role = 'donor' | 'receiver' | 'agent' | 'admin';

export interface Donation {
  id: string;
  category: Category;
  itemName: string;
  quantity: number;
  condition: string;
  location: string;
  matchId: string | null;
  ownerId?: string;
  ownerName?: string;
  listingType?: ListingType;
  price?: number;
  urgency?: Urgency;
  expiryHrs?: number;
  createdAt?: number;
}

export interface Request {
  id: string;
  category: Category;
  itemName: string;
  quantityNeeded: number;
  urgency: Urgency;
  location: string;
  receiverName: string;
  ownerId?: string;
  createdAt?: number;
}

export interface Match {
  id: string;
  requestId: string;
  requestName: string;
  receiverName: string;
  receiverLocation?: string;
  donorLocation?: string;
  category: Category;
  quantityNeeded: number;
  quantityFilled: number;
  urgency: Urgency;
  status: MatchStatus;
  pickupOtp?: string;
  ownerId?: string;
  donorId?: string;
  agentId?: string;
  listingType?: ListingType;
  price?: number;
  expressFee?: number;
  paymentStatus?: PaymentStatus;
  transactionId?: string;
  donationIds: string[];
  donationNames: string[];
  createdAt?: number;
}

export const CATEGORIES: Category[] = ['Food', 'Clothes', 'Education', 'Medical', 'Electronics'];
export const URGENCIES: Urgency[] = ['High', 'Medium', 'Low'];
export const EXPRESS_FEE = 25;
export const ADMIN_PASSCODE = 'ADMIN2026';

export interface LocationPreset {
  name: string;
  lat: number;
  lng: number;
}

export const LOCATIONS: LocationPreset[] = [
  { name: 'Kuppam Town', lat: 12.7409, lng: 78.3426 },
  { name: 'Bairaganipalle', lat: 12.7543, lng: 78.3312 },
  { name: 'Gudupalle', lat: 12.7609, lng: 78.2843 },
  { name: 'Santhipuram', lat: 12.7385, lng: 78.2551 },
  { name: 'Palamaner', lat: 13.0997, lng: 78.6044 },
  { name: 'Chittoor', lat: 13.2172, lng: 79.1003 },
];

export const LOCATION_NAMES = LOCATIONS.map((l) => l.name);

export function locationCoords(name?: string): LocationPreset {
  const found = LOCATIONS.find((l) => l.name.toLowerCase() === (name || '').toLowerCase());
  return found ?? LOCATIONS[0];
}

/** Haversine distance in km between two location names. */
export function haversineKm(a?: string, b?: string): number {
  const A = locationCoords(a);
  const B = locationCoords(b);
  const R = 6371;
  const dLat = ((B.lat - A.lat) * Math.PI) / 180;
  const dLng = ((B.lng - A.lng) * Math.PI) / 180;
  const lat1 = (A.lat * Math.PI) / 180;
  const lat2 = (B.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export function transitMins(km: number): number {
  return Math.max(5, Math.round((km / 25) * 60));
}

export function formatDistMins(km: number): string {
  if (!Number.isFinite(km)) return 'Distance unknown';
  return `${km.toFixed(1)} km away • ~${transitMins(km)} mins`;
}

/** Total payable for a match: item price (if commercial) plus optional express fee. */
export function matchTotal(m?: Match): number {
  if (!m) return 0;
  const price = m.listingType === 'commercial' ? m.price ?? 0 : 0;
  const express = m.expressFee ? EXPRESS_FEE : 0;
  return price + express;
}

export function isPaid(m?: Match): boolean {
  if (!m) return true;
  return m.listingType !== 'commercial' || m.paymentStatus === 'Paid';
}

export function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateTransactionId(): string {
  return `TXN-${Math.floor(100000 + Math.random() * 900000)}`;
}
