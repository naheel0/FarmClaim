"use client";

import { useEffect, useState, createElement } from "react";
import { useApp } from "@/lib/store";
import {
  LayoutDashboard,
  Tractor,
  FileText,
  ClipboardList,
  Search,
  User,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Wallet,
  Sprout,
  CloudRain,
  Cloud,
  Sun,
  CloudDrizzle,
  CloudSnow,
  CloudLightning,
  Activity,
  Clock,
  Shield,
  CalendarDays,
  CalendarClock,
} from "lucide-react";
import {
  DashboardShell,
  CardStat,
  type NavItem,
} from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, incidentLabel } from "@/components/shared/badges";
import { IncidentIcon } from "@/components/shared/incident-icon";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  farmerApi,
  farmsApi,
  policiesApi,
  claimsApi,
  plansApi,
  weatherApi,
  type WeatherData,
} from "@/lib/api";
import type {
  ClaimResponseDto,
  FarmerProfileDto,
  FarmResponseDto,
  InsurancePlanDto,
  PolicyResponseDto,
} from "@/lib/types";
import {
  AttentionStrip,
  CoverageByFarm,
  RenewalWatch,
  daysUntil,
  money,
  roundHa,
  type AttentionItem,
} from "@/components/farmer/overview-extras";
import { StatCard } from "@/components/farmer/farmer-ui";
import { cn, formatDate, formatINR, formatNumber, formatRelative } from "@/lib/utils";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const farmerNav: NavItem[] = [
  { label: "Overview", path: "/dashboard/overview", icon: LayoutDashboard },
  { label: "My Farms", path: "/dashboard/farms", icon: Tractor },
  { label: "Policies", path: "/dashboard/policies", icon: FileText },
  { label: "Claims", path: "/dashboard/claims", icon: ClipboardList },
  { label: "Browse Plans", path: "/dashboard/plans", icon: Search },
  { label: "Profile", path: "/dashboard/profile", icon: User },
];

export function FarmerDashboard() {
  return (
    <DashboardShell
      variant="farmer"
      navItems={farmerNav}
      brandLabel="FarmClaim"
      brandSub="Farmer Console"
    >
      <FarmerRouter />
    </DashboardShell>
  );
}

function FarmerRouter() {
  const route = useApp((s) => s.route);
  const path = route.path;
  if (path.startsWith("/dashboard/farms")) return <FarmsPage />;
  if (path.startsWith("/dashboard/policies")) return <PoliciesPage />;
  if (path.startsWith("/dashboard/claims")) return <ClaimsPage />;
  if (path.startsWith("/dashboard/plans")) return <PlansBrowsePage />;
  if (path.startsWith("/dashboard/profile")) return <ProfilePage />;
  return <OverviewPage />;
}

const compactINR = (v: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);

// ============== OVERVIEW ==============
function OverviewPage() {
  const navigate = useApp((s) => s.navigate);
  const [profile, setProfile] = useState<FarmerProfileDto | null>(null);
  const [farms, setFarms] = useState<FarmResponseDto[]>([]);
  const [policies, setPolicies] = useState<PolicyResponseDto[]>([]);
  const [claims, setClaims] = useState<ClaimResponseDto[]>([]);
  const [plans, setPlans] = useState<InsurancePlanDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState<"payout" | "claims">("payout");

  useEffect(() => {
    Promise.all([
      farmerApi.me(),
      farmsApi.list(),
      policiesApi.list(),
      claimsApi.list(),
      plansApi.list(),
    ])
      .then(([p, f, pol, c, pl]) => {
        setProfile(p);
        setFarms(f);
        setPolicies(pol);
        setClaims(c);
        setPlans(pl);
      })
      .finally(() => setLoading(false));
  }, []);

  // Build claims-per-month chart from real data
  const monthlyData = ((): { month: string; claims: number; payout: number }[] => {
    const now = new Date();
    const months: { label: string; year: number; month: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString("en-US", { month: "short" }),
        year: d.getFullYear(),
        month: d.getMonth(),
      });
    }
    return months.map((m) => {
      const monthClaims = claims.filter((c) => {
        const d = new Date(c.createdAt);
        return d.getMonth() === m.month && d.getFullYear() === m.year;
      });
      return {
        month: m.label,
        claims: monthClaims.length,
        payout: monthClaims
          .filter((c) => c.status === "Paid" && c.approvedAmount)
          .reduce((sum, c) => sum + (c.approvedAmount ?? 0), 0),
      };
    });
  })();

  const paidClaims = claims.filter((c) => c.status === "Paid");
  const totalReceived = paidClaims.reduce((sum, c) => sum + (c.approvedAmount ?? 0), 0);
  const activePolicies = policies.filter((p) => p.status === "Active");
  const pendingClaims = claims.filter(
    (c) => c.status === "Pending" || c.status === "UnderReview"
  ).length;
  const totalHectares = farms.reduce((sum, f) => sum + (f.areaInHectares ?? 0), 0);
  const recentClaims = [...claims]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  // Coverage health, derived from real policies + farms
  const insuredFarmIds = new Set(activePolicies.map((p) => p.farmId));
  const insuredFarms = farms.filter((f) => insuredFarmIds.has(f.id));
  const uninsuredFarms = farms.filter((f) => !insuredFarmIds.has(f.id));
  const insuredHectares = insuredFarms.reduce((sum, f) => sum + (f.areaInHectares ?? 0), 0);
  const coveragePct =
    totalHectares > 0 ? Math.min(100, Math.round((insuredHectares / totalHectares) * 100)) : 0;
  const totalSumInsured = activePolicies.reduce((sum, p) => sum + (p.sumInsured ?? 0), 0);
  const expiringSoon = activePolicies.filter((p) => {
    const d = daysUntil(p.endDate);
    return d >= 0 && d <= 30;
  });

  const attention: AttentionItem[] = [];
  if (pendingClaims > 0) {
    attention.push({
      id: "claims",
      tone: "amber",
      icon: ClipboardList,
      title: `${pendingClaims} claim${pendingClaims === 1 ? "" : "s"} need${pendingClaims === 1 ? "s" : ""} review`,
      detail: "We'll update you as the review moves.",
      cta: "View claims",
      to: "/dashboard/claims",
    });
  }
  if (expiringSoon.length > 0) {
    attention.push({
      id: "renewals",
      tone: "amber",
      icon: CalendarClock,
      title: `${expiringSoon.length} polic${expiringSoon.length === 1 ? "y ends" : "ies end"} soon`,
      detail: "Within 30 days â€” renew before cover lapses.",
      cta: "Review",
      to: "/dashboard/policies",
    });
  }
  if (uninsuredFarms.length > 0) {
    attention.push({
      id: "uninsured",
      tone: "emerald",
      icon: Shield,
      title: `${uninsuredFarms.length} farm${uninsuredFarms.length === 1 ? "" : "s"} without cover`,
      detail: "Compare plans for your crop and area.",
      cta: "Browse plans",
      to: "/dashboard/plans",
    });
  }
  const allClear = farms.length > 0 && attention.length === 0;

  const periodPayout = monthlyData.reduce((sum, m) => sum + m.payout, 0);
  const periodClaims = monthlyData.reduce((sum, m) => sum + m.claims, 0);
  const today = formatDate(new Date(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div>
      {/* Greeting row */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground sm:text-[2rem]">
            Welcome back, {profile?.firstName ?? "Farmer"}
          </h1>
          <p className="mt-1 text-sm text-black/45">
            Here&apos;s what&apos;s happening across your farms today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-xs font-medium text-black/60 ring-1 ring-black/[0.06]">
            <CalendarDays className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            {today}
          </span>
          <Button
            onClick={() => navigate("/dashboard/claims/new")}
            className="h-11 gap-1.5 bg-emerald-700 px-5 text-sm text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> File a claim
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-[1.4rem]" />
          ))}
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              dark
              label="Total farms"
              value={profile?.totalFarms ?? farms.length}
              note={
                totalHectares > 0
                  ? `${roundHa(totalHectares)} ha under management`
                  : "Add your first farm"
              }
              icon={Tractor}
              onClick={() => navigate("/dashboard/farms")}
            />
            <StatCard
              label="Sum insured"
              value={money(totalSumInsured)}
              note={
                coveragePct > 0
                  ? `${coveragePct}% of your land protected`
                  : "No cover purchased yet"
              }
              icon={Shield}
              onClick={() => navigate("/dashboard/policies")}
            />
            <StatCard
              label="Claims filed"
              value={profile?.totalClaims ?? claims.length}
              note={
                pendingClaims
                  ? `${pendingClaims} awaiting review`
                  : "Nothing awaiting review"
              }
              icon={ClipboardList}
              onClick={() => navigate("/dashboard/claims")}
            />
            <StatCard
              label="Total received"
              value={formatINR(totalReceived)}
              note={`${paidClaims.length} paid claim${paidClaims.length === 1 ? "" : "s"}`}
              icon={Wallet}
              onClick={() => navigate("/dashboard/claims")}
            />
          </div>

          {farms.length > 0 && (
            <div className="mt-5">
              <AttentionStrip items={attention} allClear={allClear} />
            </div>
          )}

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            {/* Chart */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex-col gap-3 pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <Activity className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <CardTitle className="font-serif text-base">Claims &amp; payouts</CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Last 6 months Â·{" "}
                      {metric === "payout"
                        ? `${formatINR(periodPayout)} paid out`
                        : `${periodClaims} claim${periodClaims === 1 ? "" : "s"} filed`}
                    </p>
                  </div>
                </div>
                <SegmentedControl
                  aria-label="Chart metric"
                  value={metric}
                  onValueChange={(v) => v && setMetric(v as "payout" | "claims")}
                  className="relative isolate inline-flex self-start rounded-full bg-black/[0.045] p-1 sm:self-auto"
                >
                  <SegmentedControlIndicator className="fc-seg-indicator" />
                  <SegmentedControlItem
                    value="payout"
                    className="relative z-10 cursor-pointer select-none rounded-full px-4 py-1.5 text-xs font-medium text-black/55 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/50 data-checked:text-white"
                  >
                    Payouts
                  </SegmentedControlItem>
                  <SegmentedControlItem
                    value="claims"
                    className="relative z-10 cursor-pointer select-none rounded-full px-4 py-1.5 text-xs font-medium text-black/55 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/50 data-checked:text-white"
                  >
                    Claims
                  </SegmentedControlItem>
                </SegmentedControl>
              </CardHeader>
              <CardContent className="pt-1">
                <div
                  className="h-[280px] w-full"
                  role="img"
                  aria-label={
                    metric === "payout"
                      ? "Area chart of claim payouts over the last six months"
                      : "Area chart of claims filed over the last six months"
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={monthlyData}
                      margin={{ top: 16, right: 8, left: -8, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="fcArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#16865a" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="#16865a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 6" stroke="#e8eeea" vertical={false} />
                      <XAxis
                        dataKey="month"
                        stroke="#8a9a92"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        dy={8}
                      />
                      <YAxis
                        stroke="#8a9a92"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        width={metric === "payout" ? 58 : 32}
                        allowDecimals={false}
                        tickFormatter={(v) =>
                          metric === "payout" ? compactINR(Number(v)) : String(v)
                        }
                      />
                      <Tooltip
                        cursor={{ stroke: "#bfd8cc", strokeDasharray: "4 4" }}
                        contentStyle={{
                          background: "white",
                          border: "1px solid #e6ece8",
                          borderRadius: 14,
                          fontSize: 12,
                          boxShadow: "0 12px 30px -18px rgba(12,60,40,0.4)",
                        }}
                        labelStyle={{ color: "#5b6b63", marginBottom: 2 }}
                        formatter={(value) => [
                          metric === "payout"
                            ? formatINR(Number(value))
                            : `${value} claim${Number(value) === 1 ? "" : "s"}`,
                          metric === "payout" ? "Payout" : "Claims",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey={metric}
                        stroke="#16865a"
                        strokeWidth={2.5}
                        fill="url(#fcArea)"
                        dot={false}
                        activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#16865a" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Weather card */}
            <WeatherWidget farms={farms} />
          </div>

          {/* Coverage by farm + cover dates */}
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <CoverageByFarm farms={farms} activePolicies={activePolicies} />
            <RenewalWatch activePolicies={activePolicies} />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Recent claims */}
            <Card className="min-w-0">
              <CardHeader className="flex-row items-center justify-between gap-3 pb-0">
                <div>
                  <CardTitle className="font-serif text-base">Recent claims</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Latest activity across your farms
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/dashboard/claims")}
                  className="h-8 shrink-0 gap-1 rounded-full border-black/10 bg-white px-3.5 text-xs text-foreground/75 hover:bg-black/[0.03]"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-1 pt-2">
                {recentClaims.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => navigate(`/dashboard/claims/${c.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-black/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                      <IncidentIcon type={c.incidentType} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {incidentLabel(c.incidentType)} Â· {c.farmName}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatRelative(c.createdAt)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={c.status} />
                      {c.approvedAmount ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          {formatINR(c.approvedAmount)}
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
                {claims.length === 0 && (
                  <EmptyState
                    title="No claims yet"
                    desc="When you file your first claim, it'll show up here."
                    action={
                      <Button
                        onClick={() => navigate("/dashboard/claims/new")}
                        className="gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" /> File a claim
                      </Button>
                    }
                  />
                )}
              </CardContent>
            </Card>

            {/* Active policies */}
            <Card className="min-w-0">
              <CardHeader className="flex-row items-center justify-between gap-3 pb-0">
                <div>
                  <CardTitle className="font-serif text-base">Active policies</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {activePolicies.length} in force
                    {plans.length ? ` Â· ${plans.length} plans available` : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/dashboard/policies")}
                  className="h-8 shrink-0 gap-1 rounded-full border-black/10 bg-white px-3.5 text-xs text-foreground/75 hover:bg-black/[0.03]"
                >
                  Manage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-1 pt-2">
                {activePolicies.slice(0, 4).map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => navigate(`/dashboard/policies/${p.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-black/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                      <Sprout className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {p.cropType} Â· {p.provider}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {p.policyNumber} Â· {p.farmName}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={p.status} />
                      <span className="text-xs font-medium text-muted-foreground">
                        {formatINR(p.sumInsured)}
                      </span>
                    </span>
                  </button>
                ))}
                {activePolicies.length === 0 && (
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
                      <Search className="h-3.5 w-3.5" aria-hidden="true" /> Browse plans
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function getWeatherIcon(condition: string) {
  const c = condition.toLowerCase();
  if (c.includes("thunder")) return CloudLightning;
  if (c.includes("snow") || c.includes("sleet")) return CloudSnow;
  if (c.includes("drizzle")) return CloudDrizzle;
  if (c.includes("rain") || c.includes("shower")) return CloudRain;
  if (c.includes("clear") || c.includes("sun")) return Sun;
  if (c.includes("cloud") || c.includes("overcast")) return Cloud;
  return CloudRain;
}

function WeatherWidget({ farms }: { farms?: FarmResponseDto[] }) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const farm = farms?.[0];
    if (!farm || farm.latitude == null || farm.longitude == null) {
      Promise.resolve().then(() => {
        setLoading(false);
        setError(true);
      });
      return;
    }
    weatherApi
      .current(farm.latitude, farm.longitude)
      .then(setWeather)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [farms]);

  const farm = farms?.[0];
  const weatherIcon = weather ? (
    createElement(getWeatherIcon(weather.weatherCondition), {
      className: "h-7 w-7 text-emerald-100",
      "aria-hidden": true,
    })
  ) : (
    <CloudRain className="h-7 w-7 text-emerald-100" aria-hidden="true" />
  );

  return (
    <Card className="fc-dark-card relative overflow-hidden border-0 bg-[#0c5038] text-white shadow-[0_20px_40px_-24px_rgba(12,80,56,0.85)]">
      <div
        className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-emerald-400/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="leaf-pattern pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      <CardContent className="relative flex h-full flex-col p-6">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-32 bg-white/15" />
            <Skeleton className="h-10 w-28 bg-white/15" />
            <Skeleton className="h-16 w-full rounded-2xl bg-white/10" />
          </div>
        ) : error || !weather ? (
          <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10">
              <Cloud className="h-6 w-6 text-emerald-100" aria-hidden="true" />
            </span>
            <div className="mt-3 text-sm font-medium text-white">Weather data unavailable</div>
            <div className="mt-1 text-xs text-emerald-100/70">
              Add a location to a farm to see local weather.
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => useApp.getState().navigate("/dashboard/farms")}
              className="mt-4 h-8 gap-1.5 rounded-full border-white/20 bg-white/10 px-3.5 text-xs text-white hover:bg-white/20"
            >
              Go to farms <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-100/70">
                  Weather at your farm
                </div>
                <div className="mt-1 text-sm font-medium text-white">
                  {farm?.name || "Your farm"}
                </div>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/10">
                {weatherIcon}
              </span>
            </div>
            <div className="mt-5 flex items-baseline gap-2.5">
              <span className="text-5xl font-semibold leading-none tracking-tight">
                {Math.round(weather.temperatureCelsius)}Â°
              </span>
              <span className="text-sm text-emerald-100/80">{weather.weatherCondition}</span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.07] p-3 text-sm">
              <div>
                <div className="text-[11px] text-emerald-100/60">Humidity</div>
                <div className="mt-0.5 font-semibold">{Math.round(weather.humidity)}%</div>
              </div>
              <div>
                <div className="text-[11px] text-emerald-100/60">Wind</div>
                <div className="mt-0.5 font-semibold">{Math.round(weather.windSpeedKmh)} km/h</div>
              </div>
              <div>
                <div className="text-[11px] text-emerald-100/60">Rainfall</div>
                <div className="mt-0.5 font-semibold">{weather.dailyRainfall} mm</div>
              </div>
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2 pt-4 text-xs text-emerald-100/80">
              <div className="flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                High {Math.round(weather.dailyMaxTemp)}Â°
              </div>
              <div className="flex items-center gap-1.5">
                <CloudRain className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Low {Math.round(weather.dailyMinTemp)}Â°
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({
  title,
  desc,
  action,
}: {
  title: string;
  desc: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="px-4 py-10 text-center">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-50">
        <Sprout className="h-6 w-6 text-emerald-700" aria-hidden="true" />
      </div>
      <div className="font-medium text-foreground">{title}</div>
      <div className="mb-4 mt-1 text-sm text-muted-foreground">{desc}</div>
      {action}
    </div>
  );
}

// Lazy-import the other farmer pages to keep file readable
import { FarmsPage } from "@/components/farmer/FarmsPage";
import { PoliciesPage } from "@/components/farmer/PoliciesPage";
import { ClaimsPage } from "@/components/farmer/ClaimsPage";
import { PlansBrowsePage } from "@/components/farmer/PlansBrowsePage";
import { ProfilePage } from "@/components/farmer/ProfilePage";

// Kept for admin dashboard compatibility
export { CardStat };
