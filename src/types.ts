export type Category = 'Food' | 'Clothes' | 'Education';
export type Urgency = 'High' | 'Medium' | 'Low';
export type MatchStatus = 'Matched' | 'Collected' | 'Delivered';

export interface Donation {
  id: string;
  category: Category;
  itemName: string;
  quantity: number;
  condition: string;
  location: string;
  matchId: string | null;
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
  createdAt?: number;
}

export interface Match {
  id: string;
  requestId: string;
  requestName: string;
  receiverName: string;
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

export const CATEGORIES: Category[] = ['Food', 'Clothes', 'Education'];
export const URGENCIES: Urgency[] = ['High', 'Medium', 'Low'];
