export type Category = 'Food' | 'Clothes' | 'Education';
export type Urgency = 'High' | 'Medium' | 'Low';
export type MatchStatus = 'Matched' | 'Collected' | 'Delivered';
export type ListingType = 'free' | 'commercial';
export type PaymentStatus = 'Unpaid' | 'Paid';

export interface Donation {
  id: string;
  category: Category;
  itemName: string;
  quantity: number;
  condition: string;
  location: string;
  matchId: string | null;
  listingType?: ListingType;
  price?: number;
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
  pickupOtp?: string;
  pickupPin?: string;
  listingType?: ListingType;
  price?: number;
  expressFee?: number;
  paymentStatus?: PaymentStatus;
  transactionId?: string;
  donationIds: string[];
  donationNames: string[];
  createdAt?: number;
}

export const CATEGORIES: Category[] = ['Food', 'Clothes', 'Education'];
export const URGENCIES: Urgency[] = ['High', 'Medium', 'Low'];
export const EXPRESS_FEE = 20;

/** Total payable for a match: item price (if commercial) plus optional express fee. */
export function matchTotal(m: Match): number {
  const price = m.listingType === 'commercial' ? m.price || 0 : 0;
  const express = m.expressFee ? EXPRESS_FEE : 0;
  return price + express;
}

export function isPaid(m: Match): boolean {
  return m.listingType !== 'commercial' || m.paymentStatus === 'Paid';
}

export function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateTransactionId(): string {
  return `UPI-${Math.floor(100000 + Math.random() * 900000)}`;
}
