import { Loader2 } from 'lucide-react';
import {
  UtensilsCrossed,
  Shirt,
  GraduationCap,
  HeartPulse,
  Laptop,
  Tent,
  Zap, // fallback
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { Category, FieldDef, Urgency } from '@/types';
import { CATEGORY_META } from '@/types';

export const CATEGORY_ICONS: Record<Category, typeof UtensilsCrossed> = {
  Food: UtensilsCrossed,
  Clothes: Shirt,
  Education: GraduationCap,
  'Medical & Hygiene': HeartPulse,
  Electronics: Laptop,
  'Shelter & Essentials': Tent,
};

const ICONS: Record<string, typeof Zap> = {
  UtensilsCrossed,
  Shirt,
  GraduationCap,
  HeartPulse,
  Laptop,
  Tent,
};

export function CategoryIcon({ category, className = 'h-5 w-5' }: { category: Category; className?: string }) {
  const Icon = CATEGORY_ICONS[category] ?? Zap;
  return <Icon className={className} />;
}

export const CATEGORY_ACCENTS: Record<Category, { text: string; ring: string; glow: string; fill: string }> = {
  Food: { text: 'text-amber-300', ring: 'border-amber-400/30 bg-amber-400/10', glow: 'shadow-amber-500/20', fill: '#fbbf24' },
  Clothes: { text: 'text-sky-300', ring: 'border-sky-400/30 bg-sky-400/10', glow: 'shadow-sky-500/20', fill: '#38bdf8' },
  Education: { text: 'text-emerald-300', ring: 'border-emerald-400/30 bg-emerald-400/10', glow: 'shadow-emerald-500/20', fill: '#34d399' },
  'Medical & Hygiene': { text: 'text-red-300', ring: 'border-red-400/30 bg-red-400/10', glow: 'shadow-red-500/20', fill: '#f87171' },
  Electronics: { text: 'text-violet-300', ring: 'border-violet-400/30 bg-violet-400/10', glow: 'shadow-violet-500/20', fill: '#a78bfa' },
  'Shelter & Essentials': { text: 'text-orange-300', ring: 'border-orange-400/30 bg-orange-400/10', glow: 'shadow-orange-500/20', fill: '#fb923c' },
};

export function CategoryBadge({ category }: { category: Category }) {
  const accent = CATEGORY_ACCENTS[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${accent.ring} ${accent.text}`}
    >
      <CategoryIcon category={category} className="h-3.5 w-3.5" />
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

/** Renders the dynamic, category-specific fields for donor / receiver forms. */
export function CategoryFields({
  category,
  values,
  onChange,
}: {
  category: Category;
  values: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
}) {
  const defs = CATEGORY_META[category].fields;
  return (
    <div className="space-y-3 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300/80">
        {category} details
      </p>
      {defs.map((def) => (
        <CategoryFieldInput key={def.name} def={def} values={values} onChange={onChange} />
      ))}
    </div>
  );
}

function CategoryFieldInput({
  def,
  values,
  onChange,
}: {
  def: FieldDef;
  values: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
}) {
  const value = values[def.name];
  if (def.type === 'checkbox') {
    return (
      <label className="flex cursor-pointer items-center gap-2 text-sm text-emerald-100/90">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(def.name, e.target.checked)}
          className="h-4 w-4 accent-emerald-500"
        />
        {def.label}
      </label>
    );
  }
  return (
    <Field label={`${def.label}${def.required ? ' *' : ''}`}>
      {def.type === 'select' ? (
        <select
          value={String(value ?? '')}
          onChange={(e) => onChange(def.name, e.target.value)}
          className={inputClass}
        >
          <option value="">Select...</option>
          {def.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={def.type}
          value={String(value ?? '')}
          onChange={(e) =>
            onChange(def.name, def.type === 'number' ? Number(e.target.value) : e.target.value)
          }
          className={inputClass}
        />
      )}
    </Field>
  );
}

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

export function FreshnessBadge({ label, pct, expired }: { label: string; pct: number; expired: boolean }) {
  if (!label) return null;
  const tone = expired
    ? 'border-red-500/40 bg-red-500/15 text-red-300'
    : pct > 50
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
      : 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${expired ? 'bg-red-400' : 'animate-pulse ' + (pct > 50 ? 'bg-emerald-400' : 'bg-amber-400')}`} />
      {label}
    </span>
  );
}
