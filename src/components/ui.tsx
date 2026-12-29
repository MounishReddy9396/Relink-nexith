import { Loader2 } from 'lucide-react';
import { UtensilsCrossed, Shirt, GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Category, Urgency } from '@/types';

export const CATEGORY_ICONS: Record<Category, typeof UtensilsCrossed> = {
  Food: UtensilsCrossed,
  Clothes: Shirt,
  Education: GraduationCap,
};

export const CATEGORY_ACCENTS: Record<Category, { text: string; ring: string; bar: string; fill: string }> = {
  Food: { text: 'text-amber-300', ring: 'border-amber-400/30 bg-amber-400/10', bar: 'from-amber-400 to-orange-500', fill: '#fbbf24' },
  Clothes: { text: 'text-sky-300', ring: 'border-sky-400/30 bg-sky-400/10', bar: 'from-sky-400 to-blue-500', fill: '#38bdf8' },
  Education: { text: 'text-emerald-300', ring: 'border-emerald-400/30 bg-emerald-400/10', bar: 'from-emerald-400 to-teal-500', fill: '#34d399' },
};

export function CategoryBadge({ category }: { category: Category }) {
  const Icon = CATEGORY_ICONS[category];
  const accent = CATEGORY_ACCENTS[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${accent.ring} ${accent.text}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {category}
    </span>
  );
}

const URGENCY_STYLES: Record<Urgency, string> = {
  High: 'bg-red-500/15 text-red-300 border-red-500/40 animate-pulse-urgency',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse-urgency-slow',
  Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

const URGENCY_DOTS: Record<Urgency, string> = {
  High: 'bg-red-400 animate-pulse',
  Medium: 'bg-amber-400 animate-pulse animation-delay-500',
  Low: 'bg-emerald-400',
};

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${URGENCY_STYLES[urgency]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${URGENCY_DOTS[urgency]}`} />
      {urgency}
    </span>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`glass rounded-2xl border border-emerald-400/15 p-5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-emerald-400/30 hover:shadow-emerald-500/10 ${className}`}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-emerald-100/80">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  'w-full rounded-lg border border-emerald-400/20 bg-white/5 px-3 py-2 text-sm text-emerald-50 placeholder-emerald-200/30 outline-none transition focus:border-emerald-400/60 focus:bg-white/10 focus:ring-2 focus:ring-emerald-400/20 [&>option]:bg-gray-900 [&>option]:text-emerald-50';

export function SubmitButton({
  children,
  submitting,
}: {
  children: ReactNode;
  submitting: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-[1.02] hover:shadow-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
    >
      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
      {submitting ? 'Saving...' : children}
    </button>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-xl border border-dashed border-emerald-400/25 bg-emerald-400/5 px-4 py-10 text-center">
      <p className="font-medium text-emerald-200">{title}</p>
      <p className="mt-1 text-sm text-emerald-200/60">{hint}</p>
    </div>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {message}
    </div>
  );
}

export function GradientProgress({
  value,
  max,
  barClass = 'from-emerald-400 to-teal-500',
}: {
  value: number;
  max: number;
  barClass?: string;
}) {
  const pct = Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0);
  return (
    <div className="w-full">
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barClass} transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-emerald-200/60">
        {value} / {max} · {pct}%
      </p>
    </div>
  );
}
