import type { Category, Urgency } from '@/types';

export interface QuickFill {
  category?: Category;
  itemName?: string;
  quantity?: number;
  urgency?: Urgency;
  location?: string;
  expiryHrs?: number;
}

const CATEGORY_KEYWORDS: [Category, string[]][] = [
  ['Food', ['meal', 'meals', 'food', 'rice', 'veg', 'non-veg', 'bread', 'grocery', 'lunch', 'dinner', 'biryani']],
  ['Clothes', ['clothes', 'shirt', 'jacket', 'uniform', 'uniforms', 'blanket', 'saree', 'winter']],
  ['Education', ['book', 'books', 'notebook', 'notebooks', 'stationery', 'bag', 'school bag', 'textbook']],
  ['Medical', ['medicine', 'medicines', 'first-aid', 'first aid', 'sanitary', 'kit', 'tablet', 'tablets']],
  ['Electronics', ['laptop', 'phone', 'solar', 'lamp', 'charger', 'device', 'tablet']],
];

const LOCATIONS = [
  'Kuppam Town',
  'Bairaganipalle',
  'Gudupalle',
  'Santhipuram',
  'Palamaner',
  'Chittoor',
];

/**
 * Parses a single natural-language line like
 * "50 veg meals near Kuppam, valid 4 hrs" into form fields.
 */
export function parseQuickFill(input: string): QuickFill {
  const text = input.toLowerCase();

  const result: QuickFill = {};

  // Quantity: first standalone number.
  const qtyMatch = text.match(/\b(\d{1,5})\b/);
  if (qtyMatch) result.quantity = Number(qtyMatch[1]);

  // Category + item name from keyword table.
  for (const [cat, words] of CATEGORY_KEYWORDS) {
    const hit = words.find((w) => text.includes(w));
    if (hit) {
      result.category = cat;
      result.itemName = hit.charAt(0).toUpperCase() + hit.slice(1);
      break;
    }
  }

  // Location: match a preset after "near" / "in" / "at" or anywhere.
  for (const loc of LOCATIONS) {
    if (text.includes(loc.toLowerCase())) {
      result.location = loc;
      break;
    }
  }

  // Validity window: "valid 4 hrs" / "4 hours".
  const hrsMatch = text.match(/(\d+)\s*(hrs?|hours?)/);
  if (hrsMatch) result.expiryHrs = Number(hrsMatch[1]);

  // Urgency.
  if (text.includes('urgent') || text.includes('asap') || text.includes('immediately')) {
    result.urgency = 'High';
  } else if (text.includes('low')) {
    result.urgency = 'Low';
  } else if (result.category) {
    result.urgency = 'Medium';
  }

  return result;
}
