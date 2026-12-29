export type Category =
  | 'Food'
  | 'Clothes'
  | 'Education'
  | 'Medical & Hygiene'
  | 'Electronics'
  | 'Shelter & Essentials';
export type Urgency = 'High' | 'Medium' | 'Low';
export type MatchStatus =
  | 'Matched'
  | 'Volunteer Assigned'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered';

export interface CategoryMeta {
  icon: string; // lucide icon name key
  color: string; // hex for charts
  fields: FieldDef[];
}

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'date';
  options?: string[];
  required?: boolean;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  Food: {
    icon: 'UtensilsCrossed',
    color: '#fbbf24',
    fields: [
      { name: 'hoursSinceCooked', label: 'Hours since cooked', type: 'number', required: true },
      { name: 'safeWindowHrs', label: 'Safe consumption window (hrs)', type: 'number', required: true },
      { name: 'veg', label: 'Veg / Non-Veg', type: 'select', options: ['Veg', 'Non-Veg'], required: true },
    ],
  },
  Clothes: {
    icon: 'Shirt',
    color: '#38bdf8',
    fields: [
      { name: 'targetGroup', label: 'Target Group', type: 'select', options: ['Kids', 'Men', 'Women'], required: true },
      { name: 'clothesType', label: 'Type', type: 'select', options: ['School Uniforms', 'Winter', 'Casual'], required: true },
      { name: 'clothesCondition', label: 'Condition', type: 'select', options: ['New', 'Gently Used'], required: true },
    ],
  },
  Education: {
    icon: 'GraduationCap',
    color: '#34d399',
    fields: [
      { name: 'eduSub', label: 'Sub-category', type: 'select', options: ['Notebooks', 'Textbooks', 'Stationery', 'School Bags'], required: true },
      { name: 'gradeLevel', label: 'Grade Level', type: 'text', required: true },
    ],
  },
  'Medical & Hygiene': {
    icon: 'HeartPulse',
    color: '#f87171',
    fields: [
      { name: 'medType', label: 'Type', type: 'select', options: ['First-Aid', 'Sanitary Kits', 'Medicines'], required: true },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date', required: true },
      { name: 'sealed', label: 'Sealed & Unopened (required)', type: 'checkbox', required: true },
    ],
  },
  Electronics: {
    icon: 'Laptop',
    color: '#a78bfa',
    fields: [
      { name: 'deviceType', label: 'Device Type', type: 'select', options: ['Laptop', 'Phone', 'Solar Lamp'], required: true },
      { name: 'workingCondition', label: 'Working Condition', type: 'select', options: ['Fully Working', 'Needs Minor Repair', 'For Parts'], required: true },
      { name: 'includesCharger', label: 'Includes Charger', type: 'checkbox' },
    ],
  },
  'Shelter & Essentials': {
    icon: 'Tent',
    color: '#fb923c',
    fields: [
      { name: 'shelterType', label: 'Type', type: 'select', options: ['Blankets', 'Water', 'Utensils', 'Tarpaulins'], required: true },
    ],
  },
};

export const CATEGORIES = Object.keys(CATEGORY_META) as Category[];

export interface Donation {
  id: string;
  category: Category;
  itemName: string;
  quantity: number;
  condition: string;
  location: string;
  matchId: string | null;
  extra?: Record<string, unknown>;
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
  extra?: Record<string, unknown>;
  createdAt?: number;
}

export interface Match {
  id: string;
  requestId: string;
  requestName: string;
  receiverName: string;
  receiverLocation: string;
  donorLocation: string;
  distanceKm: number;
  category: Category;
  quantityNeeded: number;
  quantityFilled: number;
  urgency: Urgency;
  status: MatchStatus;
  pickupPin?: string;
  donationIds: string[];
  donationNames: string[];
  createdAt?: number;
}

export interface Hub {
  name: string;
  lat: number;
  lng: number;
}

export const HUBS: Hub[] = [
  { name: 'Kuppam', lat: 12.65, lng: 78.34 },
  { name: 'Bairaganipalle', lat: 12.68, lng: 78.31 },
  { name: 'Palamaner', lat: 13.1, lng: 78.6 },
  { name: 'V.Kota', lat: 12.62, lng: 78.42 },
  { name: 'Chittoor', lat: 13.22, lng: 79.1 },
];

export const LOCATION_OPTIONS = HUBS.map((h) => h.name).concat(['Other (specify)']);

export function hubCoords(location: string): Hub | null {
  const n = location.trim().toLowerCase();
  return HUBS.find((h) => h.name.toLowerCase() === n) ?? null;
}

export function distanceKm(a: string, b: string): number {
  const A = hubCoords(a);
  const B = hubCoords(b);
  if (!A || !B) return Number.NaN;
  const R = 6371;
  const dLat = ((B.lat - A.lat) * Math.PI) / 180;
  const dLng = ((B.lng - A.lng) * Math.PI) / 180;
  const lat1 = (A.lat * Math.PI) / 180;
  const lat2 = (B.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return 'Distance unknown';
  return km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`;
}
