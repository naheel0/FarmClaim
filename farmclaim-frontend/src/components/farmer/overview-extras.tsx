"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ListChecks,
  Shield,
  ShieldCheck,
  Sprout,
  Tractor,
} from "lucide-react";
import { useApp } from "@/lib/store";
import type { FarmResponseDto, PolicyResponseDto } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatDate, formatINR, formatNumber } from "@/lib/utils";

const compactINR = (v: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);

export const money = (v: number) => (v >= 100000 ? compactINR(v) : formatINR(v));

export const roundHa = (v: number) => formatNumber(Math.round(v * 10) / 10);

export const daysUntil = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);

const softButton =
  "h-8 shrink-0 gap-1 rounded-full border-black/10 bg-white px-3.5 text-xs text-foreground/75 hover:bg-black/[0.03]";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40";

// ── What needs attention ─────────────────────────────────────────────────────
export interface AttentionItem {
  id: string;
  tone: "amber" | "emerald";
  icon: LucideIcon;
  title: string;
  detail: string;
  cta: string;
  to: string;
}

export function AttentionStrip({
  items,
  allClear,
}: {
  items: AttentionItem[];
  allClear: boolean;
}) {
  const navigate = useApp((s) => s.navigate);

  if (allClear) {
    return (
      <div className="flex items-center gap-3 rounded-[1.4rem] bg-emerald-50/70 px-5 py-4 ring-1 ring-emerald-100">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-emerald-700 ring-1 ring-emerald-100">
          <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-medium text-emerald-950">You&apos;re all caught up</p>
          <p className="text-xs text-emerald-900/60">
            Every farm has active cover and no claims are waiting on review.
          </p>
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded-[1.4rem] bg-white p-2 ring-1 ring-black/[0.05] shadow-[0_16px_36px_-28px_rgba(12,60,40,0.25)] sm:flex-row">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.to)}
            className={cn(
              "group flex flex-1 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors",
              focusRing,
              item.tone === "amber"
                ? "bg-amber-50/80 hover:bg-amber-50"
                : "bg-emerald-50/70 hover:bg-emerald-50"
            )}
          >
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white",
                item.tone === "amber" ? "text-amber-700" : "text-emerald-700"
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {item.title}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {item.detail}
              </span>
            </span>
            <span className="hidden shrink-0 items-center gap-1 text-xs font-medium text-emerald-800 sm:inline-flex">
              {item.cta}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-black/30 sm:hidden" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

// ── Coverage by farm ─────────────────────────────────────────────────────────
const protectedPill =
  "inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900";
const uncoveredPill =
  "inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900";

export function CoverageByFarm({
  farms,
  activePolicies,
}: {
  farms: FarmResponseDto[];
  activePolicies: PolicyResponseDto[];
}) {
  const navigate = useApp((s) => s.navigate);

  if (farms.length === 0) {
    const steps = [
      {
        title: "Add your farm",
        desc: "Tell us the area and location of the land you cultivate.",
        cta: "Add farm",
        to: "/dashboard/farms",
      },
      {
        title: "Pick a crop cover",
        desc: "Compare plans that match your crop and sum insured.",
        cta: "Browse plans",
        to: "/dashboard/plans",
      },
      {
        title: "File a claim when it matters",
        desc: "Report flood, drought or pest damage with a few photos.",
        cta: "Start a claim",
        to: "/dashboard/claims/new",
      },
    ];
    return (
      <Card className="min-w-0 lg:col-span-2">
        <CardHeader className="flex-row items-center gap-3 pb-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <ListChecks className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="font-serif text-base">Protect your harvest in three steps</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              New here? This is the fastest path from bare land to covered crops.
            </p>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <ol className="grid gap-2 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="min-w-0">
                <button
                  type="button"
                  onClick={() => navigate(s.to)}
                  className={cn(
                    "group flex h-full w-full flex-col items-start rounded-2xl bg-black/[0.025] p-4 text-left transition-colors hover:bg-emerald-50",
                    focusRing
                  )}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
                    Step {i + 1}
                  </span>
                  <span className="mt-2 text-sm font-medium text-foreground">{s.title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-emerald-800">
                    {s.cta}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    );
  }

  const byFarm = new Map<string, PolicyResponseDto[]>();
  activePolicies.forEach((p) => {
    byFarm.set(p.farmId, [...(byFarm.get(p.farmId) ?? []), p]);
  });
  const coveredCount = farms.filter((f) => byFarm.has(f.id)).length;

  return (
    <Card className="min-w-0 lg:col-span-2">
      <CardHeader className="flex-row items-center justify-between gap-3 pb-0">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="font-serif text-base">Coverage by farm</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {coveredCount} of {farms.length} farm{farms.length === 1 ? "" : "s"} protected
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/dashboard/farms")}
          className={softButton}
        >
          Manage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-1 pt-2">
        {farms.slice(0, 4).map((f) => {
          const cover = byFarm.get(f.id) ?? [];
          const covered = cover.length > 0;
          const crops = [...new Set(cover.map((p) => p.cropType).filter(Boolean))].join(", ");
          const sumInsured = cover.reduce((sum, p) => sum + (p.sumInsured ?? 0), 0);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => navigate(`/dashboard/farms/${f.id}`)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-black/[0.03]",
                focusRing
              )}
            >
              <span
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                  covered ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                )}
              >
                {covered ? (
                  <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Tractor className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {f.name ?? "Unnamed farm"}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {roundHa(f.areaInHectares)} ha
                  {crops ? ` · ${crops} cover` : ""}
                  {f.address ? ` · ${f.address}` : ""}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className={covered ? protectedPill : uncoveredPill}>
                  {covered ? "Protected" : "Not covered"}
                </span>
                {covered ? (
                  <span className="text-xs text-muted-foreground">
                    {money(sumInsured)} insured
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-800">
                    Get cover
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </span>
            </button>
          );
        })}
        {farms.length > 4 && (
          <p className="px-3 pt-1 text-xs text-muted-foreground">
            +{farms.length - 4} more farm{farms.length - 4 === 1 ? "" : "s"} on the My Farms page.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Renewals & cover dates ───────────────────────────────────────────────────
export function RenewalWatch({ activePolicies }: { activePolicies: PolicyResponseDto[] }) {
  const navigate = useApp((s) => s.navigate);
  const sorted = [...activePolicies].sort(
    (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
  );

  return (
    <Card className="min-w-0">
      <CardHeader className="flex-row items-center justify-between gap-3 pb-0">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CalendarClock className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="font-serif text-base">Cover dates</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {sorted.length ? "Soonest policies to run out" : "No active policies yet"}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/dashboard/policies")}
          className={softButton}
        >
          Policies <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-1 pt-2">
        {sorted.slice(0, 3).map((p) => {
          const left = daysUntil(p.endDate);
          const urgent = left <= 30;
          const start = new Date(p.startDate).getTime();
          const end = new Date(p.endDate).getTime();
          const span = Math.max(1, end - start);
          const elapsed = Math.min(100, Math.max(0, Math.round(((Date.now() - start) / span) * 100)));
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => navigate(`/dashboard/policies/${p.id}`)}
              className={cn(
                "flex w-full flex-col gap-2 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-black/[0.03]",
                focusRing
              )}
            >
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <Sprout className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {p.cropType ?? "Crop"} · {p.provider ?? "Insurer"}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {p.policyNumber ?? "—"} · ends {formatDate(p.endDate)}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                    urgent ? uncoveredPill : protectedPill
                  )}
                >
                  {left <= 0 ? "Ends today" : `${left} day${left === 1 ? "" : "s"} left`}
                </span>
              </span>
              <span className="flex items-center gap-2 pl-[52px]">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                  <span
                    className={cn("block h-full rounded-full", urgent ? "bg-amber-500" : "bg-emerald-500")}
                    style={{ width: `${elapsed}%` }}
                  />
                </span>
                <span className="text-[11px] text-muted-foreground">{elapsed}% of term</span>
              </span>
            </button>
          );
        })}
        {sorted.length === 0 && (
          <div className="rounded-2xl bg-black/[0.025] px-4 py-7 text-center">
            <p className="text-sm font-medium">No active cover</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Compare plans and buy cover for one of your farms.
            </p>
            <Button
              size="sm"
              onClick={() => navigate("/dashboard/plans")}
              className="mt-3 gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" /> Browse plans
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
