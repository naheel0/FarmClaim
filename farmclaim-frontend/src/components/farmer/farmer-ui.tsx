"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared farmer-console primitives, matching the Overview redesign:
// soft white cards, emerald icon tiles, pill buttons, dark-green feature cards.

export const primaryButton =
  "h-11 gap-1.5 bg-emerald-700 px-5 text-sm text-white hover:bg-emerald-800";
export const softButton =
  "h-8 shrink-0 gap-1 rounded-full border-black/10 bg-white px-3.5 text-xs text-foreground/75 hover:bg-black/[0.03]";
export const iconTile =
  "grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700";
export const protectedPill =
  "inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900";
export const uncoveredPill =
  "inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900";
export const tileSurface = "rounded-2xl bg-black/[0.025] px-4 py-3";
export const tileLabel = "text-[11px] font-medium uppercase tracking-[0.12em] text-black/40";
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50";

export function FarmerPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground sm:text-[2rem]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-black/45">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function CardHeading({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className={iconTile}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-serif text-base font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-black/45">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[1.4rem] bg-white px-6 py-16 text-center ring-1 ring-black/[0.05] shadow-[0_16px_36px_-28px_rgba(12,60,40,0.25)]">
      <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="font-serif text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-black/45">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  dark = false,
  onClick,
}: {
  label: string;
  value: string | number;
  note: string;
  icon: React.ElementType;
  dark?: boolean;
  onClick?: () => void;
}) {
  const className = cn(
    "group relative flex w-full flex-col rounded-[1.4rem] p-5 text-left transition-all",
    focusRing,
    dark
      ? "bg-[#0c5038] text-white shadow-[0_18px_36px_-22px_rgba(12,80,56,0.9)] hover:bg-[#0b4833]"
      : "bg-white ring-1 ring-black/[0.05] hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)]",
    onClick && !dark && "hover:-translate-y-0.5"
  );
  const inner = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className={cn("text-sm font-medium", dark ? "text-emerald-50/90" : "text-black/55")}>
          {label}
        </span>
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 transition-colors",
            dark
              ? "bg-white/10 text-white ring-white/15"
              : "text-black/45 ring-black/10 group-hover:bg-emerald-50 group-hover:text-emerald-700 group-hover:ring-emerald-100"
          )}
        >
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
      <span className="mt-3 block text-[2rem] font-semibold leading-none tracking-tight">
        {value}
      </span>
      <span
        className={cn(
          "mt-3 flex items-center gap-1.5 text-xs",
          dark ? "text-emerald-100/80" : "text-black/45"
        )}
      >
        <Icon
          className={cn("h-3.5 w-3.5 shrink-0", dark ? "text-emerald-300" : "text-emerald-700")}
          aria-hidden="true"
        />
        {note}
      </span>
    </>
  );
  if (!onClick) return <div className={className}>{inner}</div>;
  return (
    <button type="button" onClick={onClick} className={className}>
      {inner}
    </button>
  );
}
