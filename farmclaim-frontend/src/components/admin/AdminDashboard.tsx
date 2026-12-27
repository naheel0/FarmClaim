"use client";

import { useEffect, useState, useRef, type ReactNode } from "react";
import { useApp } from "@/lib/store";
import { WeatherSnapshotCard } from "@/components/farmer/ClaimsPage";
import {
  LayoutDashboard,
  ClipboardList,
  FileText,
  Search,
  Users,
  ScrollText,
  Plus,
  TrendingUp,
  Wallet,
  Sprout,
  IndianRupee,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Edit2,
  Trash2,
  Power,
  AlertTriangle,
  Eye,
  Brain,
  CloudRain,
  RefreshCcw,
  Globe,
  User,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Camera,
  ShieldCheck,
  FileClock,
  ChartPie,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";
import {
  CardHeading,
  EmptyState,
  FarmerPageHeader,
  StatCard,
  focusRing,
  iconTile,
  primaryButton,
  softButton,
  tileLabel,
  tileSurface,
} from "@/components/farmer/farmer-ui";
import { IncidentIcon } from "@/components/shared/incident-icon";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge, IncidentBadge, incidentLabel } from "@/components/shared/badges";
import {
  adminApi,
  plansApi,
  policiesApi,
} from "@/lib/api";
import type {
  AdminDashboardDto,
  AuditLogDto,
  ClaimResponseDto,
  CreatePlanRequestDto,
  InsurancePlanDto,
  PolicyResponseDto,
  FarmerProfileDto,
  UserDto,
} from "@/lib/types";
import { cn, formatDate, formatINR, formatNumber, formatRelative, initials } from "@/lib/utils";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

const adminNav: NavItem[] = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Claims Review", path: "/admin/claims", icon: ClipboardList },
  { label: "Policies", path: "/admin/policies", icon: FileText },
  { label: "Insurance Plans", path: "/admin/plans", icon: Sprout },
  { label: "Users", path: "/admin/users", icon: Users },
  { label: "Audit Logs", path: "/admin/audit", icon: ScrollText },
];

const PIE_COLORS = ["#0c5038", "#f59e0b", "#0ea5e9", "#ef4444", "#22c55e", "#a8a29e"];

function formatAxisINR(v: number): string {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(0)}k`;
  return `₹${v}`;
}

export function AdminDashboard() {
  return (
    <DashboardShell
      variant="console"
      navItems={adminNav}
      brandLabel="FarmClaim"
      brandSub="Admin Console"
    >
      <AdminRouter />
    </DashboardShell>
  );
}

function AdminRouter() {
  const route = useApp((s) => s.route);
  const path = route.path;
  if (path.startsWith("/admin/claims")) return <AdminClaimsPage />;
  if (path.startsWith("/admin/plans")) return <AdminPlansPage />;
  if (path.startsWith("/admin/users")) return <AdminUsersPage />;
  if (path.startsWith("/admin/audit")) return <AdminAuditPage />;
  if (path.startsWith("/admin/policies")) return <AdminPoliciesPage />;
  return <AdminOverviewPage />;
}

// ============== ADMIN OVERVIEW ==============
function AdminOverviewPage() {
  const [data, setData] = useState<AdminDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi.dashboard().then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-[8.75rem] rounded-[1.4rem]" />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200/70">
        Failed to load dashboard: {error}
      </div>
    );
  if (!data) return <div className="text-sm text-black/45">No dashboard data available.</div>;

  const pieData = Object.entries(data.claimsByStatus).map(([name, value]) => ({
    name,
    value,
  }));
  const incidentData = Object.entries(data.claimsByIncidentType).map(([name, value]) => ({
    name,
    value,
  }));

  return (
    <div>
      <FarmerPageHeader
        title="Admin Dashboard"
        subtitle="Real-time overview of FarmClaim operations."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          dark
          label="Total farmers"
          value={formatNumber(data.totalFarmers)}
          note="Registered farmer accounts"
          icon={Users}
        />
        <StatCard
          label="Active policies"
          value={formatNumber(data.policiesByStatus.Active ?? 0)}
          note={`${formatNumber(data.pendingPolicies)} awaiting approval`}
          icon={FileText}
        />
        <StatCard
          label="Pending claims"
          value={formatNumber(data.pendingClaims)}
          note="Awaiting review or payout"
          icon={Clock}
        />
        <StatCard
          label="Premium collected"
          value={formatINR(data.totalPremiumCollected)}
          note="All-time premium income"
          icon={Wallet}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total farms"
          value={formatNumber(data.totalFarms)}
          note="Mapped across all farmers"
          icon={Sprout}
        />
        <StatCard
          label="Total claims"
          value={formatNumber(data.totalClaims)}
          note="Filed since launch"
          icon={ClipboardList}
        />
        <StatCard
          label="Claims paid out"
          value={formatINR(data.totalClaimsPaid)}
          note="Disbursed to farmers"
          icon={IndianRupee}
        />
        <StatCard
          label="Pending policies"
          value={formatNumber(data.pendingPolicies)}
          note="Need approval or payment"
          icon={FileClock}
        />
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
        {/* Premium & claims trend */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={TrendingUp}
              title="Claims & approved payouts"
              subtitle="Last 12 months"
            />
            <div className="mt-5">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data.premiumTrend}>
                  <defs>
                    <linearGradient id="adminG1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0c5038" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0c5038" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="adminG2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece8" vertical={false} />
                  <XAxis dataKey="month" stroke="#8a938d" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#8a938d" fontSize={12} tickLine={false} axisLine={false} tickFormatter={formatAxisINR} />
                  <Tooltip
                    contentStyle={{ background: "white", border: "1px solid #e7ece8", borderRadius: 14, fontSize: 12 }}
                    formatter={(v: number) => formatINR(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="premium" stroke="#0c5038" strokeWidth={2} fill="url(#adminG1)" name="Payout approved" />
                  <Area type="monotone" dataKey="claims" stroke="#f59e0b" strokeWidth={2} fill="url(#adminG2)" name="Claims filed" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Claims by status */}
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={ChartPie}
              title="Claims by status"
              subtitle="Workflow distribution"
            />
            <div className="mt-3">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "white", border: "1px solid #e7ece8", borderRadius: 14, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-black/45">{d.name}</span>
                    <span className="ml-auto font-semibold">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        {/* Claims by incident type */}
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={ClipboardList}
              title="Claims by incident type"
              subtitle="Most common incidents"
            />
            <div className="mt-4">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={incidentData} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece8" horizontal={false} />
                  <XAxis type="number" stroke="#8a938d" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#8a938d" fontSize={11} tickLine={false} axisLine={false} width={100} />
                  <Tooltip contentStyle={{ background: "white", border: "1px solid #e7ece8", borderRadius: 14, fontSize: 12 }} />
                  <Bar dataKey="value" fill="#0c5038" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top farms by claims */}
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={Sprout}
              title="Top farms by claims"
              subtitle="Highest claim activity"
            />
            <div className="mt-4 max-h-80 space-y-1 overflow-y-auto">
              {data.topFarms.length === 0 ? (
                <p className="py-8 text-center text-sm text-black/45">No claims filed yet.</p>
              ) : (
                data.topFarms.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-black/[0.025]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{f.farmName}</div>
                      <div className="truncate text-xs text-black/45">{f.farmerName}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold">{f.claimCount} claims</div>
                      <div className="text-xs text-black/45">{formatINR(f.totalClaimed)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============== ADMIN CLAIMS REVIEW ==============
function AdminClaimsPage() {
  const navigate = useApp((s) => s.navigate);
  const route = useApp((s) => s.route);
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = (p?: number) => {
    const targetPage = p ?? page;
    setLoading(true);
    adminApi
      .listClaims(targetPage, 20, {
        status: statusFilter === "All" ? undefined : statusFilter,
        searchTerm: search || undefined,
      })
      .then((r) => {
        setClaims(r.items);
        setTotalPages(r.totalPages || 1);
      })
      .catch(() => toast.error("Failed to load claims"))
      .finally(() => setLoading(false));
  };
  // H19 FIX: Debounce search to avoid hammering the API on every keystroke
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setPage(1); load(1); }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [statusFilter, search]);

  // Detail view
  const detailId = route.params.id;
  if (detailId) return <AdminClaimDetail id={detailId} onUpdated={() => load()} />;

  return (
    <div>
      <FarmerPageHeader
        title="Claims Review"
        subtitle="Review, approve, reject and pay farmer claims."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
          <Input
            placeholder="Search by farm, policy #, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search claims"
            className="h-11 bg-white pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger aria-label="Filter claims by status" className="h-11 w-full rounded-full bg-white sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["All", "Pending", "UnderReview", "Approved", "Rejected", "Paid"].map((s) => (
              <SelectItem key={s} value={s}>
                {s === "UnderReview" ? "Under Review" : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[1.4rem]" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No claims match your filters"
          description="Try a different status or clear the search to see all claims."
          action={
            search || statusFilter !== "All" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("All");
                }}
                className={cn(softButton, "h-10 px-4 text-xs")}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {claims.map((c) => (
            <Card
              key={c.id}
              role="button"
              tabIndex={0}
              aria-label={`Review ${incidentLabel(c.incidentType)} claim for ${c.farmName}`}
              className={cn(
                "cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)]",
                focusRing
              )}
              onClick={() => navigate(`/admin/claims/${c.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(`/admin/claims/${c.id}`);
                }
              }}
            >
              <CardContent className="flex items-center gap-4 p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <IncidentIcon type={c.incidentType} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-base font-semibold">{c.farmName}</span>
                    <IncidentBadge type={c.incidentType} />
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-black/45">
                    <span>{c.policyNumber}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" /> Filed {formatRelative(c.createdAt)}
                    </span>
                    <span>Incident {formatDate(c.incidentDate)}</span>
                    {c.hasAIAnalysis && (
                      <span className="flex items-center gap-1 font-medium text-emerald-700">
                        <Brain className="h-3 w-3" aria-hidden="true" /> AI
                      </span>
                    )}
                    {c.hasWeatherData && (
                      <span className="flex items-center gap-1 font-medium text-emerald-700">
                        <CloudRain className="h-3 w-3" aria-hidden="true" /> Weather
                      </span>
                    )}
                  </div>
                </div>
                {c.approvedAmount && (
                  <div className="hidden shrink-0 text-right sm:block">
                    <div className="text-xs text-black/45">Payout</div>
                    <div className="font-semibold text-emerald-700">{formatINR(c.approvedAmount)}</div>
                  </div>
                )}
                <span className="hidden shrink-0 items-center gap-1 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs text-foreground/75 sm:inline-flex">
                  Review <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-black/25 sm:hidden" aria-hidden="true" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-black/45">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => { setPage(page - 1); load(page - 1); }}
              className={cn(softButton, "h-9 px-4")}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => { setPage(page + 1); load(page + 1); }}
              className={cn(softButton, "h-9 px-4")}
            >
              Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminClaimDetail({ id, onUpdated }: { id: string; onUpdated: () => void }) {
  const navigate = useApp((s) => s.navigate);
  const [claim, setClaim] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [approveAmount, setApproveAmount] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [payRef, setPayRef] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi
      .getClaim(id)
      .then(setClaim)
      .catch(() => setClaim(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="mx-auto max-w-5xl">
        <Skeleton className="mb-4 h-8 w-32 rounded-full" />
        <Skeleton className="h-96 rounded-[1.4rem]" />
      </div>
    );
  if (!claim)
    return (
      <div className="mx-auto max-w-5xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/admin/claims")}
          className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to claims
        </Button>
        <EmptyState
          icon={ClipboardList}
          title="Claim not found"
          description="This claim may have been removed or the link is incorrect."
        />
      </div>
    );

  const startReview = async () => {
    setBusy(true);
    try {
      await adminApi.reviewClaim(claim.id);
      toast.success("Marked as under review");
      setClaim({ ...claim, status: "UnderReview" });
      onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark under review");
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    const amount = parseFloat(approveAmount);
    // H18 FIX: Validate amount is a valid positive number
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid approval amount");
      return;
    }
    setBusy(true);
    try {
      await adminApi.approveClaim(claim.id, amount);
      toast.success("Claim approved");
      setApproveOpen(false);
      setClaim({ ...claim, status: "Approved", approvedAmount: amount, reviewedAt: new Date().toISOString() });
      onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    setBusy(true);
    try {
      await adminApi.rejectClaim(claim.id, rejectReason);
      toast.success("Claim rejected");
      setRejectOpen(false);
      setClaim({ ...claim, status: "Rejected", rejectionReason: rejectReason, reviewedAt: new Date().toISOString() });
      onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rejection failed");
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    if (!payRef.trim()) {
      toast.error("Please enter a payment reference");
      return;
    }
    setBusy(true);
    try {
      await adminApi.payClaim(claim.id, payRef);
      toast.success("Payment disbursed");
      setPayOpen(false);
      setClaim({ ...claim, status: "Paid", paidAt: new Date().toISOString(), paymentReference: payRef });
      onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  const reprocess = async () => {
    setBusy(true);
    try {
      await adminApi.reprocessClaim(claim.id);
      toast.success("Verification reprocessing started");
      setClaim({
        ...claim,
        weatherStatus: claim.weatherStatus !== "Completed" ? "Pending" : claim.weatherStatus,
        aiAnalysisStatus: claim.aiAnalysisStatus !== "Completed" ? "Pending" : claim.aiAnalysisStatus,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start reprocessing");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/admin/claims")}
        className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to claims
      </Button>
      <FarmerPageHeader
        title={`Claim — ${incidentLabel(claim.incidentType)}`}
        subtitle={`${claim.farmName} · Filed ${formatDate(claim.createdAt)}`}
        actions={<StatusBadge status={claim.status} />}
      />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {claim.images && claim.images.length > 0 && (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <CardHeading
                  icon={Camera}
                  title="Damage photos"
                  subtitle={`${claim.images.length} uploaded by the farmer`}
                />
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {claim.images.map((img) => (
                    <div key={img.id} className="aspect-square overflow-hidden rounded-2xl bg-muted">
                      <img
                        src={img.imageUrl}
                        alt="Damage"
                        className="h-full w-full object-cover transition-transform hover:scale-105"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="space-y-5 p-5 sm:p-6">
              <CardHeading
                icon={ClipboardList}
                title="Incident details"
                subtitle="Reported facts and verification"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={tileSurface}>
                  <div className={tileLabel}>Farm</div>
                  <div className="mt-1 text-sm font-semibold">{claim.farmName}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Policy #</div>
                  <div className="mt-1 font-mono text-xs font-semibold">{claim.policyNumber}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Incident type</div>
                  <div className="mt-1"><IncidentBadge type={claim.incidentType} /></div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Incident date</div>
                  <div className="mt-1 text-sm font-semibold">{formatDate(claim.incidentDate)}</div>
                </div>
              </div>
              <div>
                <div className={tileLabel}>Description</div>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">
                  {claim.description ?? "—"}
                </p>
              </div>
              {claim.damageDescription && (
                <div className={tileSurface}>
                  <div className={tileLabel}>Damage description</div>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{claim.damageDescription}</p>
                </div>
              )}
              {claim.weatherSnapshot && (
                <WeatherSnapshotCard json={claim.weatherSnapshot} />
              )}
              {!claim.weatherSnapshot && claim.weatherStatus === "FailedUnavailable" && (
                <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200/70">
                  <span className="font-semibold">Weather unavailable</span>
                  {claim.weatherErrorMessage ? ` — ${claim.weatherErrorMessage}` : " — add a farm location to enable weather verification."}
                </div>
              )}
              {!claim.weatherSnapshot && claim.weatherStatus === "Pending" && (
                <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-100">
                  Weather verification in progress…
                </div>
              )}
              {claim.suggestedPayout != null && claim.suggestedPayout > 0 && (
                <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200/70">
                  <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-amber-700">AI suggested payout</div>
                  <div className="mt-1 font-serif text-2xl font-semibold text-amber-900">{formatINR(claim.suggestedPayout)}</div>
                  <div className="mt-1 text-xs text-amber-700/80">
                    Based on {Math.round(claim.aiDamagePercentage ?? 0)}% damage × {formatINR(claim.coverageAmount ?? 0)} coverage
                  </div>
                </div>
              )}
              {claim.aiAnalysisResult && (
                <div className="rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-100">
                  <div className="mb-2 flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-emerald-700 ring-1 ring-emerald-100">
                      <Brain className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-serif text-sm font-semibold text-emerald-950">AI Analysis</span>
                  </div>
                  {(() => {
                    let parsed: any = null;
                    try {
                      const jsonStart = claim.aiAnalysisResult.indexOf("{");
                      const jsonEnd = claim.aiAnalysisResult.lastIndexOf("}");
                      if (jsonStart >= 0 && jsonEnd > jsonStart) {
                        parsed = JSON.parse(claim.aiAnalysisResult.substring(jsonStart, jsonEnd + 1));
                      }
                    } catch {}
                    const damagePct = claim.aiDamagePercentage ?? parsed?.damagePercentage;
                    const confidence = claim.aiConfidence ?? parsed?.confidence;
                    const description = claim.aiDamageDescription ?? parsed?.damageDescription ?? claim.aiAnalysisResult;
                    const recommendation = claim.aiRecommendation ?? parsed?.recommendation;
                    return (
                      <>
                        <p className="text-sm leading-relaxed text-emerald-950/85">{description}</p>
                        {(damagePct != null || confidence) && (
                          <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            {damagePct != null && (
                              <span className="rounded-full bg-white px-3 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-100">
                                {Math.round(damagePct)}% damage
                              </span>
                            )}
                            {confidence && (
                              <span className="rounded-full bg-white px-3 py-1 text-emerald-700 ring-1 ring-emerald-100">
                                {confidence} confidence
                              </span>
                            )}
                          </div>
                        )}
                        {recommendation && (
                          <div className="mt-3 text-xs italic text-emerald-800/80">{recommendation}</div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
              {!claim.aiAnalysisResult && claim.aiAnalysisStatus === "RequiresPhotos" && (
                <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200/70">
                  <span className="font-semibold">AI analysis unavailable</span>
                  <span> — no damage photos uploaded. Request photos from the farmer to enable AI assessment.</span>
                </div>
              )}
              {!claim.aiAnalysisResult && claim.aiAnalysisStatus === "Pending" && (
                <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-100">
                  AI damage analysis in progress… refresh shortly.
                </div>
              )}
              {!claim.aiAnalysisResult && claim.aiAnalysisStatus === "Failed" && (
                <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-900 ring-1 ring-rose-200/70">
                  <span className="font-semibold">AI analysis failed</span>
                  {claim.aiErrorMessage ? ` — ${claim.aiErrorMessage}` : ""} Use &ldquo;Re-process&rdquo; to retry.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Action panel */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading icon={ShieldCheck} title="Actions" subtitle="Next steps for this claim" />
              <div className="mt-5 space-y-2">
                {claim.status === "Pending" && (
                  <Button
                    onClick={startReview}
                    disabled={busy}
                    className="h-11 w-full gap-1.5 border border-emerald-200 bg-emerald-50 text-sm text-emerald-800 hover:bg-emerald-100"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" /> Mark under review
                  </Button>
                )}
                {(claim.status === "Pending" || claim.status === "UnderReview") && (
                  <>
                    <Button
                      onClick={() => setApproveOpen(true)}
                      disabled={busy}
                      className={cn(primaryButton, "w-full")}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Approve
                    </Button>
                    <Button
                      onClick={() => setRejectOpen(true)}
                      disabled={busy}
                      variant="outline"
                      className="h-11 w-full gap-1.5 rounded-full border-rose-200 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" /> Reject
                    </Button>
                  </>
                )}
                {claim.status === "Approved" && (
                  <Button
                    onClick={() => setPayOpen(true)}
                    disabled={busy}
                    className={cn(primaryButton, "w-full")}
                  >
                    <Wallet className="h-4 w-4" aria-hidden="true" /> Disburse payment
                  </Button>
                )}
                {claim.status === "Paid" && (
                  <div className="rounded-2xl bg-black/[0.025] px-4 py-4 text-center text-sm text-black/60">
                    Payment disbursed on {formatDate(claim.paidAt)}
                    <div className="mt-1 font-mono text-xs text-black/45">{claim.paymentReference}</div>
                  </div>
                )}
                {claim.status === "Rejected" && (
                  <div className="rounded-2xl bg-rose-50 px-4 py-4 text-center text-sm text-rose-800 ring-1 ring-rose-200/70">
                    Rejected: {claim.rejectionReason}
                  </div>
                )}
                {(claim.weatherStatus === "FailedUnavailable" ||
                  claim.weatherStatus === "Pending" ||
                  claim.aiAnalysisStatus === "RequiresPhotos" ||
                  claim.aiAnalysisStatus === "Pending" ||
                  claim.aiAnalysisStatus === "Failed") && (
                  <Button
                    onClick={reprocess}
                    disabled={busy}
                    variant="outline"
                    className="h-11 w-full gap-1.5 rounded-full border-black/10 text-sm hover:bg-black/[0.03]"
                  >
                    <RefreshCcw className="h-4 w-4" aria-hidden="true" /> Re-process verification
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {claim.approvedAmount && (
            <Card className="fc-dark-card relative overflow-hidden border-0 bg-[#0c5038] text-white">
              <div
                className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-emerald-400/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="leaf-pattern pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
              <CardContent className="relative p-6">
                <div className="text-xs font-medium text-emerald-100/75">Approved amount</div>
                <div className="mt-2 font-serif text-3xl font-semibold">
                  {formatINR(claim.approvedAmount)}
                </div>
                {claim.reviewedByName && (
                  <div className="mt-2 text-xs text-emerald-100/70">
                    by {claim.reviewedByName}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Approve dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve claim</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="block text-xs font-medium text-black/60">Approved payout amount (₹)</Label>
            <Input
              type="number"
              value={approveAmount}
              onChange={(e) => setApproveAmount(e.target.value)}
              placeholder="e.g. 25000"
              autoFocus
            />
            <p className="text-xs text-black/45">
              This amount will be disbursed to the farmer&apos;s bank account.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={approve}
              disabled={busy || !approveAmount}
              className={primaryButton}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve claim"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject claim</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="block text-xs font-medium text-black/60">Rejection reason</Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="Damage not consistent with weather records..."
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={reject}
              disabled={busy || !rejectReason}
              className="h-11 gap-1.5 rounded-full bg-rose-600 px-5 text-sm text-white hover:bg-rose-700"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reject claim"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pay dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disburse payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-2xl bg-emerald-50 p-4 text-center ring-1 ring-emerald-100">
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-emerald-700">Amount</div>
              <div className="mt-1 font-serif text-2xl font-semibold text-emerald-800">
                {formatINR(claim.approvedAmount)}
              </div>
            </div>
            <Label className="block text-xs font-medium text-black/60">Payment reference (Razorpay ID)</Label>
            <Input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="RAZP-FC-XXXXXXX"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={pay}
              disabled={busy || !payRef}
              className={primaryButton}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============== ADMIN PLANS CRUD ==============
function AdminPlansPage() {
  const [plans, setPlans] = useState<InsurancePlanDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<InsurancePlanDto | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<InsurancePlanDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async (p: number) => {
    setLoading(true);
    try {
      const res = await adminApi.listPlans({ page: p, pageSize: 12 });
      const isArr = Array.isArray(res);
      setPlans(isArr ? (res as unknown as InsurancePlanDto[]) : (res.items || []));
      setTotalPages(isArr ? 1 : (res.totalPages || 1));
    } catch {
      toast.error("Failed to load plans");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    Promise.resolve().then(() => load(page));
  }, [page]);

  const openEdit = async (plan: InsurancePlanDto) => {
    // Fetch full detail so description / minArea / maxArea are not lost on save
    try {
      const detail = await adminApi.getPlan(plan.id);
      setEditing(detail);
    } catch {
      setEditing(plan);
    }
  };

  const toggleActive = async (plan: InsurancePlanDto) => {
    setBusy(true);
    try {
      if (plan.isActive) {
        await plansApi.deactivate(plan.id);
        toast.success("Plan deactivated");
      } else {
        await plansApi.activate(plan.id);
        toast.success("Plan activated");
      }
      load(page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update plan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <FarmerPageHeader
        title="Insurance Plans"
        subtitle="Create, edit and manage crop insurance plans."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className={cn(primaryButton, "gap-1.5")}>
                <Plus className="h-4 w-4" aria-hidden="true" /> New plan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create insurance plan</DialogTitle>
              </DialogHeader>
              <PlanForm onSaved={() => { setCreateOpen(false); load(page); }} />
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-[1.4rem]" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No plans yet"
          description="Create your first crop insurance plan to offer it to farmers."
          action={
            <Button onClick={() => setCreateOpen(true)} className={cn(primaryButton, "gap-1.5")}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New plan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col overflow-hidden">
              <div className="relative min-h-24 bg-gradient-to-br from-emerald-700 via-emerald-800 to-[#0c5038] p-5 text-white">
                <div className="leaf-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge className="inline-flex items-center gap-1 border-0 bg-white/15 text-white hover:bg-white/15">
                        <Sprout className="h-3.5 w-3.5" aria-hidden="true" /> {plan.cropType}
                      </Badge>
                      {plan.category && (
                        <Badge className="border-0 bg-white/10 text-[10px] font-normal text-white/90 hover:bg-white/10">
                          {plan.category}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-2 font-serif text-lg font-semibold">{plan.name}</div>
                    <div className="text-xs text-emerald-100/70">{plan.provider}</div>
                  </div>
                  <Badge
                    className={cn(
                      "shrink-0 border-0",
                      plan.isActive
                        ? "bg-white text-[#0c5038] hover:bg-white"
                        : "bg-white/15 text-white hover:bg-white/15"
                    )}
                  >
                    {plan.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex-1 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-black/45">Premium / ha</span>
                    <span className="font-semibold">{formatINR(plan.premiumRatePerHectare)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-black/45">Sum insured / ha</span>
                    <span className="font-semibold text-emerald-700">{formatINR(plan.sumInsuredPerHectare)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-black/45">Coverage</span>
                    <span className="font-medium">{plan.coveragePercentage}%</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-black/45">Duration</span>
                    <span className="font-medium">{plan.policyDurationMonths} months</span>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(plan)} className={cn(softButton, "h-9 flex-1 text-xs")}>
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={busy}
                    onClick={() => toggleActive(plan)}
                    aria-label={plan.isActive ? `Deactivate ${plan.name}` : `Activate ${plan.name}`}
                    title={plan.isActive ? "Deactivate plan" : "Activate plan"}
                    className={cn(
                      "h-9 w-9 rounded-full border-black/10",
                      plan.isActive
                        ? "text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                        : "text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                    )}
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={busy}
                    onClick={() => setDeleting(plan)}
                    aria-label={`Delete ${plan.name}`}
                    title="Delete plan"
                    className="h-9 w-9 rounded-full border-black/10 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-black/45">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)} className={cn(softButton, "h-9 px-4")}>
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className={cn(softButton, "h-9 px-4")}>
              Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit plan</DialogTitle>
          </DialogHeader>
          {editing && <PlanForm initial={editing} onSaved={() => { setEditing(null); load(page); }} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete plan?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleting?.name}&rdquo;. Existing policies bought against this plan will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 rounded-full border-black/10 px-5 text-sm">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleting) return;
                try {
                  await plansApi.delete(deleting.id);
                  toast.success("Plan deleted");
                  setDeleting(null);
                  load(page);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed to delete plan");
                }
              }}
              className="h-11 rounded-full bg-rose-600 px-5 text-sm hover:bg-rose-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PlanForm({
  initial,
  onSaved,
}: {
  initial?: InsurancePlanDto;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<CreatePlanRequestDto>({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    cropType: initial?.cropType ?? "",
    provider: initial?.provider ?? "",
    premiumRatePerHectare: initial?.premiumRatePerHectare ?? 1000,
    sumInsuredPerHectare: initial?.sumInsuredPerHectare ?? 25000,
    coveragePercentage: initial?.coveragePercentage ?? 85,
    minAreaInHectares: initial?.minAreaInHectares ?? 0.5,
    maxAreaInHectares: initial?.maxAreaInHectares ?? 100,
    policyDurationMonths: initial?.policyDurationMonths ?? 6,
    isActive: initial?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof CreatePlanRequestDto, v: any) => setForm((p) => ({ ...p, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (initial) {
        await plansApi.update(initial.id, form);
        toast.success("Plan updated");
      } else {
        await plansApi.create(form);
        toast.success("Plan created");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Plan name</Label>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} required maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Crop type</Label>
          <Input value={form.cropType} onChange={(e) => set("cropType", e.target.value)} required maxLength={100} placeholder="Paddy, Wheat, Cotton..." />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Provider</Label>
          <Input value={form.provider} onChange={(e) => set("provider", e.target.value)} required maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Duration (months)</Label>
          <Input type="number" min={1} max={60} value={form.policyDurationMonths} onChange={(e) => set("policyDurationMonths", parseInt(e.target.value))} required />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={2000} />
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Premium / ha (₹)</Label>
          <Input type="number" min={0.01} step="0.01" value={form.premiumRatePerHectare} onChange={(e) => set("premiumRatePerHectare", parseFloat(e.target.value))} required />
        </div>
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Sum insured / ha (₹)</Label>
          <Input type="number" min={0.01} step="0.01" value={form.sumInsuredPerHectare} onChange={(e) => set("sumInsuredPerHectare", parseFloat(e.target.value))} required />
        </div>
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Coverage %</Label>
          <Input type="number" min={1} max={100} step="0.1" value={form.coveragePercentage} onChange={(e) => set("coveragePercentage", parseFloat(e.target.value))} required />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Min area (ha)</Label>
          <Input type="number" min={0.01} step="0.01" value={form.minAreaInHectares ?? ""} onChange={(e) => set("minAreaInHectares", e.target.value ? parseFloat(e.target.value) : null)} />
        </div>
        <div className="space-y-2">
          <Label className="block text-xs font-medium text-black/60">Max area (ha)</Label>
          <Input type="number" min={0.01} step="0.01" value={form.maxAreaInHectares ?? ""} onChange={(e) => set("maxAreaInHectares", e.target.value ? parseFloat(e.target.value) : null)} />
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-black/[0.025] px-4 py-3">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(e) => set("isActive", e.target.checked)}
          className="h-4 w-4 rounded border-input accent-emerald-700"
        />
        <span className="text-sm">Active (visible to farmers)</span>
      </label>
      <DialogFooter>
        <Button type="submit" disabled={saving} className={primaryButton}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : initial ? "Save changes" : "Create plan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// ============== ADMIN USERS ==============
function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionUser, setActionUser] = useState<any>(null);
  const [actionType, setActionType] = useState<"suspend" | "activate" | "block">("suspend");
  const [reason, setReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [userDetail, setUserDetail] = useState<any>(null);
  const [tab, setTab] = useState<"all" | "farmers" | "admins">("all");
  const [farmers, setFarmers] = useState<any[]>([]);
  const [farmersLoading, setFarmersLoading] = useState(true);
  const [farmerDetail, setFarmerDetail] = useState<any>(null);
  const [farmerDetailLoading, setFarmerDetailLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [farmersPage, setFarmersPage] = useState(1);
  const [farmersTotalPages, setFarmersTotalPages] = useState(1);

  const loadUsers = (p: number, searchTerm: string, role?: string) => {
    setLoading(true);
    adminApi.listUsers({ page: p, pageSize: 20, searchTerm: searchTerm || undefined, role })
      .then((res) => {
        setUsers(res.items);
        setTotalPages(res.totalPages);
      })
      .finally(() => setLoading(false));
  };

  const reloadUsers = (p: number) => {
    const role = tab === "admins" ? "Admin" : undefined;
    if (users.length === 1 && p > 1) {
      setPage(p - 1);
      loadUsers(p - 1, search, role);
    } else {
      loadUsers(p, search, role);
    }
  };

  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  const load = (immediate?: boolean) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const doLoad = () => {
      setPage(1);
      loadUsers(1, search, tab === "admins" ? "Admin" : undefined);
    };
    if (immediate) {
      doLoad();
    } else {
      debounceRef.current = setTimeout(doLoad, 400);
    }
  };
  useEffect(() => { load(true); }, [tab]);
  useEffect(() => { load(); return () => { if (debounceRef.current) clearTimeout(debounceRef.current); }; }, [search]);

  const debounceRefFarmers = useRef<ReturnType<typeof setTimeout>>(null);

  const loadFarmers = (p: number, searchTerm: string) => {
    setFarmersLoading(true);
    adminApi.listFarmers({ page: p, pageSize: 20, searchTerm: searchTerm || undefined })
      .then((res) => {
        setFarmers(res.items);
        setFarmersTotalPages(res.totalPages);
      })
      .finally(() => setFarmersLoading(false));
  };

  useEffect(() => {
    if (debounceRefFarmers.current) clearTimeout(debounceRefFarmers.current);
    debounceRefFarmers.current = setTimeout(() => {
      setFarmersPage(1);
      loadFarmers(1, search);
    }, 400);
    return () => { if (debounceRefFarmers.current) clearTimeout(debounceRefFarmers.current); };
  }, [search]);

  const loadFarmerDetail = async (id: string) => {
    setFarmerDetailLoading(true);
    try {
      const f = await adminApi.getFarmer(id);
      setFarmerDetail(f);
    } catch {
      toast.error("Failed to load farmer details");
    } finally {
      setFarmerDetailLoading(false);
    }
  };

  const doAction = async () => {
    if (!actionUser || actionLoading) return;
    setActionLoading(true);
    try
    {
      if (actionType === "suspend") await adminApi.suspendUser(actionUser.id, reason);
      if (actionType === "activate") await adminApi.activateUser(actionUser.id);
      if (actionType === "block") await adminApi.blockUser(actionUser.id, reason);
      toast.success(`User ${actionType}d`);
      setActionUser(null);
      setReason("");
      reloadUsers(page);
    }
    catch (err)
    {
      toast.error(err instanceof Error ? err.message : `Failed to ${actionType} user`);
    }
    finally
    {
      setActionLoading(false);
    }
  };

  const tabs = [
    { key: "all" as const, label: "All Users" },
    { key: "farmers" as const, label: "Farmers" },
    { key: "admins" as const, label: "Admins" },
  ];

  const currentTabLabel = tab === "all" ? "users" : tab;

  return (
    <div>
      <FarmerPageHeader
        title="User Management"
        subtitle="Manage farmer and admin accounts."
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            aria-label="Filter users by role"
            value={tab}
            onValueChange={(v) => {
              if (!v) return;
              setTab(v as "all" | "farmers" | "admins");
              setPage(1);
              setSearch("");
            }}
            className="relative isolate inline-flex min-w-max rounded-full bg-black/[0.045] p-1"
          >
            <SegmentedControlIndicator className="fc-seg-indicator" />
            {tabs.map((t) => (
              <SegmentedControlItem
                key={t.key}
                value={t.key}
                className="relative z-10 cursor-pointer select-none whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-black/55 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/50 data-checked:text-white"
              >
                {t.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
          <Input
            placeholder={`Search ${tab === "farmers" ? "farmers" : "users"} by name or email...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
            className="h-11 bg-white pl-10"
          />
        </div>
      </div>

      {tab === "farmers" ? (
        farmersLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-[4.75rem] rounded-[1.4rem]" />
            ))}
          </div>
        ) : farmers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No farmers found"
            description="Try a different search term."
          />
        ) : (
          <>
            <Card className="overflow-hidden">
              <CardContent className="p-2">
                <div className="divide-y divide-black/[0.04]">
                  {farmers.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => loadFarmerDetail(f.id)}
                      className={cn(
                        "flex w-full items-center gap-4 rounded-2xl px-3 py-3.5 text-left transition-colors hover:bg-black/[0.025]",
                        focusRing
                      )}
                    >
                      <UserAvatar first={f.firstName} last={f.lastName} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium">{f.firstName} {f.lastName}</span>
                          <span className="truncate text-xs text-black/45">{f.email}</span>
                        </span>
                        <span className="mt-0.5 block text-xs text-black/45">
                          {f.phoneNumber ?? "No phone"} · {f.farmsCount} farms · {f.policiesCount} policies · {f.claimsCount} claims
                        </span>
                      </span>
                      <span className="hidden shrink-0 items-center gap-1 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs text-foreground/75 sm:inline-flex">
                        View profile <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-black/25 sm:hidden" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
            {farmersTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs text-black/45">
                <span>Page {farmersPage} of {farmersTotalPages}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={farmersPage <= 1}
                    onClick={() => { setFarmersPage(p => p - 1); loadFarmers(farmersPage - 1, search); }}
                    className={cn(softButton, "h-9 px-4")}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={farmersPage >= farmersTotalPages}
                    onClick={() => { setFarmersPage(p => p + 1); loadFarmers(farmersPage + 1, search); }}
                    className={cn(softButton, "h-9 px-4")}
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[4.75rem] rounded-[1.4rem]" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={`No ${currentTabLabel} found`}
          description="Try a different search term or switch tabs."
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <CardContent className="p-2">
              <div className="divide-y divide-black/[0.04]">
                {users.map((u) => (
                  <div
                    key={u.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setUserDetail(u)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setUserDetail(u);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer flex-wrap items-center gap-4 rounded-2xl px-3 py-3.5 transition-colors hover:bg-black/[0.025] sm:flex-nowrap",
                      focusRing
                    )}
                  >
                    <UserAvatar first={u.firstName} last={u.lastName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{u.firstName} {u.lastName}</span>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            u.role === "Admin" ? "bg-emerald-700 text-white" : "bg-emerald-100 text-emerald-900"
                          )}
                        >
                          {u.role}
                        </span>
                        <StatusBadge status={u.status} />
                      </div>
                      <div className="truncate text-xs text-black/45">{u.email}</div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5 max-sm:w-full max-sm:pl-14">
                      {u.status === "Active" && u.role !== "Admin" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); setActionUser(u); setActionType("suspend"); }}
                          className={cn(softButton, "h-8 px-3.5 text-amber-700 hover:bg-amber-50 hover:text-amber-800")}
                        >
                          Suspend
                        </Button>
                      )}
                      {(u.status === "Suspended" || u.status === "PendingVerification") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); setActionUser(u); setActionType("activate"); }}
                          className={cn(softButton, "h-8 px-3.5 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800")}
                        >
                          Activate
                        </Button>
                      )}
                      {u.status !== "Blocked" && u.role !== "Admin" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); setActionUser(u); setActionType("block"); }}
                          className={cn(softButton, "h-8 px-3.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700")}
                        >
                          Block
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-black/45">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => { setPage(p => p - 1); loadUsers(page - 1, search, tab === "admins" ? "Admin" : undefined); }}
                  className={cn(softButton, "h-9 px-4")}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => { setPage(p => p + 1); loadUsers(page + 1, search, tab === "admins" ? "Admin" : undefined); }}
                  className={cn(softButton, "h-9 px-4")}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={!!userDetail} onOpenChange={(o) => { if (!o) setUserDetail(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <span className={iconTile}>
                <User className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              User details
            </DialogTitle>
          </DialogHeader>
          {userDetail && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-black/[0.025] p-5 text-center">
                <div className="flex justify-center">
                  <UserAvatar first={userDetail.firstName} last={userDetail.lastName} size="lg" />
                </div>
                <h3 className="mt-3 font-serif text-lg font-semibold">{userDetail.firstName} {userDetail.lastName}</h3>
                <p className="text-sm text-black/45">{userDetail.email}</p>
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      userDetail.role === "Admin" ? "bg-emerald-700 text-white" : "bg-emerald-100 text-emerald-900"
                    )}
                  >
                    {userDetail.role}
                  </span>
                  <StatusBadge status={userDetail.status} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className={tileSurface}>
                  <div className={tileLabel}>Phone</div>
                  <div className="mt-1 text-sm font-semibold">{userDetail.phoneNumber ?? "—"}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Joined</div>
                  <div className="mt-1 text-sm font-semibold">{formatDate(userDetail.createdAt)}</div>
                </div>
                <div className={cn(tileSurface, "col-span-2")}>
                  <div className={tileLabel}>Last login</div>
                  <div className="mt-1 text-sm font-semibold">{userDetail.lastLoginAt ? formatRelative(userDetail.lastLoginAt) : "—"}</div>
                </div>
              </div>
              <div className="flex gap-2">
                {userDetail.status === "Active" && userDetail.role !== "Admin" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-11 flex-1 rounded-full border-amber-200 bg-amber-50 text-sm text-amber-800 hover:bg-amber-100 hover:text-amber-900"
                    onClick={() => { setUserDetail(null); setActionUser(userDetail); setActionType("suspend"); }}
                  >
                    Suspend
                  </Button>
                )}
                {(userDetail.status === "Suspended" || userDetail.status === "PendingVerification") && (
                  <Button
                    size="sm"
                    className="h-11 flex-1 rounded-full bg-emerald-700 text-sm text-white hover:bg-emerald-800"
                    onClick={() => { setUserDetail(null); setActionUser(userDetail); setActionType("activate"); }}
                  >
                    Activate
                  </Button>
                )}
                {userDetail.status !== "Blocked" && userDetail.role !== "Admin" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-11 flex-1 rounded-full border-rose-200 bg-rose-50 text-sm text-rose-700 hover:bg-rose-100 hover:text-rose-800"
                    onClick={() => { setUserDetail(null); setActionUser(userDetail); setActionType("block"); }}
                  >
                    Block
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!actionUser} onOpenChange={(o) => !o && setActionUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">{actionType} {actionUser?.firstName} {actionUser?.lastName}?</DialogTitle>
          </DialogHeader>
          {(actionType === "suspend" || actionType === "block") && (
            <div className="space-y-2">
              <Label className="block text-xs font-medium text-black/60">Reason</Label>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Reason for this action..." />
            </div>
          )}
          {actionType === "activate" && (
            <p className="text-sm text-black/55">This user will regain full access to their account immediately.</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionUser(null)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={doAction}
              disabled={(actionType !== "activate" && !reason) || actionLoading}
              className={cn(
                "h-11 gap-1.5 rounded-full px-5 text-sm text-white",
                actionType === "activate" ? "bg-emerald-700 hover:bg-emerald-800" : "",
                actionType === "suspend" ? "bg-amber-600 hover:bg-amber-700" : "",
                actionType === "block" ? "bg-rose-600 hover:bg-rose-700" : ""
              )}
            >
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : `Confirm ${actionType}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!farmerDetail} onOpenChange={(o) => { if (!o) setFarmerDetail(null); }}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <span className={iconTile}>
                <Sprout className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              Farmer profile
            </DialogTitle>
          </DialogHeader>
          {farmerDetailLoading ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : farmerDetail ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-black/[0.025] p-5 text-center">
                <div className="flex justify-center">
                  <UserAvatar first={farmerDetail.firstName} last={farmerDetail.lastName} size="xl" />
                </div>
                <h3 className="mt-3 font-serif text-xl font-semibold">{farmerDetail.firstName} {farmerDetail.lastName}</h3>
                <p className="text-sm text-black/45">{farmerDetail.email}</p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Farms", value: farmerDetail.totalFarms },
                  { label: "Policies", value: farmerDetail.totalPolicies },
                  { label: "Claims", value: farmerDetail.totalClaims },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-black/[0.025] px-3 py-3.5 text-center">
                    <div className="text-[1.6rem] font-semibold leading-none text-emerald-700">{s.value}</div>
                    <div className={cn(tileLabel, "mt-1.5 block")}>{s.label}</div>
                  </div>
                ))}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className={tileSurface}>
                  <div className={tileLabel}>Phone</div>
                  <div className="mt-1 text-sm font-semibold">{farmerDetail.phoneNumber ?? "—"}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Joined</div>
                  <div className="mt-1 text-sm font-semibold">{formatDate(farmerDetail.createdAt)}</div>
                </div>
                <div className={cn(tileSurface, "sm:col-span-2")}>
                  <div className={tileLabel}>Last login</div>
                  <div className="mt-1 text-sm font-semibold">{farmerDetail.lastLoginAt ? formatDate(farmerDetail.lastLoginAt) : "—"}</div>
                </div>
              </div>
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-black/45">Farmer not found.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UserAvatar({
  first,
  last,
  size = "md",
}: {
  first?: string | null;
  last?: string | null;
  size?: "md" | "lg" | "xl";
}) {
  const sizes = {
    md: "h-10 w-10 text-xs",
    lg: "h-16 w-16 text-lg",
    xl: "h-20 w-20 font-serif text-2xl",
  };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-emerald-700 font-semibold text-white shadow-sm shadow-emerald-700/25",
        sizes[size]
      )}
    >
      {initials(first ?? undefined, last ?? undefined)}
    </span>
  );
}

// ============== ADMIN AUDIT LOGS ==============
function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [detailLogId, setDetailLogId] = useState<string | null>(null);
  const [logDetail, setLogDetail] = useState<AuditLogDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setLoading(true));
    adminApi
      .auditLogs({ page, pageSize: 20 })
      .then((res) => {
        setLogs(res.items || []);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => toast.error("Failed to load audit logs"))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    if (!detailLogId) return;
    Promise.resolve().then(() => setDetailLoading(true));
    adminApi.getAuditLog(detailLogId).then(setLogDetail).finally(() => setDetailLoading(false));
  }, [detailLogId]);

  const filtered = logs.filter(
    (l) =>
      search === "" ||
      l.userName.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      (l.details ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <FarmerPageHeader
        title="Audit Logs"
        subtitle="Immutable trail of all admin actions."
      />
      <div className="relative mb-5 w-full sm:max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
        <Input
          placeholder="Search by user, action or details..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search audit logs"
          className="h-11 bg-white pl-10"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[5.5rem] rounded-[1.4rem]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit logs found"
          description={search ? "Try a different search term." : "Admin actions will appear here as they happen."}
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-2">
            <div className="divide-y divide-black/[0.04]">
              {filtered.map((log) => (
                <div
                  key={log.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailLogId(log.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDetailLogId(log.id);
                    }
                  }}
                  className={cn(
                    "flex cursor-pointer items-start gap-3.5 rounded-2xl px-3 py-3.5 transition-colors hover:bg-black/[0.025]",
                    focusRing
                  )}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <ScrollText className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] text-emerald-800">
                        {log.action}
                      </Badge>
                      <span className="text-sm font-medium">{log.userName}</span>
                      {log.userRole && (
                        <Badge variant="secondary" className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-mono text-[9px] text-black/55">
                          {log.userRole}
                        </Badge>
                      )}
                      <span className="text-xs text-black/45">on {log.resourceType}</span>
                    </div>
                    <p className="mt-1 text-sm text-foreground/85">{log.details}</p>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-black/45">
                      <span>{formatDate(log.timestamp, { dateStyle: "medium", timeStyle: "short" } as Intl.DateTimeFormatOptions)}</span>
                      <span>IP: {log.ipAddress}</span>
                    </div>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-black/25" aria-hidden="true" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-black/45">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)} className={cn(softButton, "h-9 px-4")}>
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className={cn(softButton, "h-9 px-4")}>
              Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!detailLogId} onOpenChange={(o) => { if (!o) { setDetailLogId(null); setLogDetail(null); } }}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <span className={iconTile}>
                <ScrollText className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              Audit log detail
            </DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
          ) : logDetail ? (
            <div className="space-y-5">
              {/* Action badge + description */}
              <div className="flex items-start gap-3 rounded-2xl bg-black/[0.025] p-4">
                <Badge variant="outline" className="shrink-0 rounded-full border-emerald-200 bg-white px-2.5 py-0.5 font-mono text-[10px] text-emerald-800">
                  {logDetail.action}
                </Badge>
                {logDetail.details && (
                  <p className="text-sm leading-relaxed text-foreground/80">{logDetail.details}</p>
                )}
              </div>

              {/* WHO section */}
              <section>
                <div className="mb-2.5 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">Who</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <AuditFact label="User">{logDetail.userName || "—"}</AuditFact>
                  <AuditFact label="Role">
                    {logDetail.userRole ? (
                      <Badge variant="secondary" className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-black/60">
                        {logDetail.userRole}
                      </Badge>
                    ) : "—"}
                  </AuditFact>
                  <AuditFact label="IP address">
                    <span className="font-mono text-xs">{logDetail.ipAddress || "—"}</span>
                  </AuditFact>
                  <AuditFact label="User agent">
                    <span className="block truncate text-[11px] font-normal text-black/50" title={logDetail.userAgent ?? ""}>
                      {logDetail.userAgent || "—"}
                    </span>
                  </AuditFact>
                </div>
              </section>

              {/* WHAT section */}
              <section>
                <div className="mb-2.5 flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">What</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <AuditFact label="Resource">{logDetail.resourceType}</AuditFact>
                  <AuditFact label="Resource ID">
                    <span className="break-all font-mono text-xs">
                      {logDetail.resourceId ? (
                        <span className="text-xs">{logDetail.resourceId.length > 20 ? logDetail.resourceId.slice(0, 8) + "…" + logDetail.resourceId.slice(-6) : logDetail.resourceId}</span>
                      ) : "—"}
                    </span>
                  </AuditFact>
                  <AuditFact label="Timestamp" className="col-span-2">
                    {formatDate(logDetail.timestamp, { dateStyle: "full", timeStyle: "medium" } as Intl.DateTimeFormatOptions)}
                  </AuditFact>
                </div>
              </section>

              {/* CHANGES section — only if oldValues or newValues exist */}
              {(logDetail.oldValues || logDetail.newValues) && (() => {
                let oldVals: Record<string, any> = {};
                let newVals: Record<string, any> = {};
                try { if (logDetail.oldValues) oldVals = JSON.parse(logDetail.oldValues); } catch {}
                try { if (logDetail.newValues) newVals = JSON.parse(logDetail.newValues); } catch {}
                const allKeys = [...new Set([...Object.keys(oldVals), ...Object.keys(newVals)])];
                if (allKeys.length === 0) return null;
                return (
                  <section>
                    <div className="mb-2.5 flex flex-wrap items-center gap-2">
                      <ArrowRight className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">Changes</span>
                      {logDetail.changedColumns && (
                        <Badge variant="outline" className="ml-auto rounded-full bg-white px-2.5 py-0.5 font-mono text-[9px] text-black/55">
                          {logDetail.changedColumns}
                        </Badge>
                      )}
                    </div>
                    <div className="overflow-x-auto rounded-2xl ring-1 ring-black/[0.05]">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-black/[0.025]">
                            <th className="w-1/4 px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">Field</th>
                            <th className="w-[37.5%] px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">Before</th>
                            <th className="w-[37.5%] px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">After</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allKeys.map((key) => {
                            const oldVal = oldVals[key];
                            const newVal = newVals[key];
                            const isChanged = JSON.stringify(oldVal) !== JSON.stringify(newVal);
                            return (
                              <tr key={key} className={`border-t border-black/[0.04] ${isChanged ? "" : "opacity-50"}`}>
                                <td className="px-4 py-2.5 font-mono text-xs font-medium">{key}</td>
                                <td className="px-4 py-2.5">
                                  {oldVal !== undefined && oldVal !== null ? (
                                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs text-rose-700 line-through">
                                      {typeof oldVal === "object" ? JSON.stringify(oldVal) : String(oldVal)}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-black/35">—</span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5">
                                  {newVal !== undefined && newVal !== null ? (
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                                      {typeof newVal === "object" ? JSON.stringify(newVal) : String(newVal)}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-black/35">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })()}

              {/* REQUEST section */}
              {(logDetail.httpMethod || logDetail.httpPath || logDetail.correlationId) && (
                <section>
                  <div className="mb-2.5 flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">Request</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {logDetail.httpMethod && (
                      <AuditFact label="Method">
                        <span className="font-mono font-bold">{logDetail.httpMethod}</span>
                      </AuditFact>
                    )}
                    {logDetail.httpPath && (
                      <AuditFact label="Path" className={logDetail.httpMethod ? "" : "col-span-2"}>
                        <span className="block break-all font-mono text-xs font-normal text-black/55">{logDetail.httpPath}</span>
                      </AuditFact>
                    )}
                    {logDetail.correlationId && (
                      <AuditFact label="Correlation ID" className="col-span-2">
                        <span className="block break-all font-mono text-xs font-normal text-black/55">{logDetail.correlationId}</span>
                      </AuditFact>
                    )}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <p className="text-sm text-black/45">Log not found.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AuditFact({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(tileSurface, className)}>
      <div className={tileLabel}>{label}</div>
      <div className="mt-1 break-words text-sm font-semibold">{children}</div>
    </div>
  );
}

// ============== ADMIN POLICIES ==============
function AdminPoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "payment_received" | "active" | "rejected" | "all">("pending");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchId, setSearchId] = useState("");
  const [lookupPolicy, setLookupPolicy] = useState<any | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [selectedPolicy, setSelectedPolicy] = useState<any | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);

  const lookupIsPaid =
    lookupPolicy?.status === "PaymentReceived" || lookupPolicy?.status === "Active";
  const selectedIsPaid =
    selectedPolicy?.paymentStatus === "Paid" ||
    selectedPolicy?.status === "PaymentReceived" ||
    selectedPolicy?.status === "Active";

  const loadPolicies = async (p: number, statusFilter?: string) => {
    setLoading(true);
    try {
      const params: any = { page: p, pageSize: 15 };
      if (statusFilter && statusFilter !== "all")
        params.status = statusFilter === "payment_received" ? "PaymentReceived" : statusFilter;
      const result = await adminApi.listPolicies(params);
      setPolicies(result.items || []);
      setTotalPages(result.totalPages || 1);
      setTotalCount(result.totalCount || 0);
    } catch {
      toast.error("Failed to load policies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => loadPolicies(1, tab));
  }, [tab]);

  const lookup = async () => {
    if (!searchId.trim()) return;
    setLookupLoading(true);
    setLookupPolicy(null);
    try {
      const result = await policiesApi.get(searchId.trim());
      setLookupPolicy(result);
    } catch {
      toast.error("Policy not found. Check the ID and try again.");
    } finally {
      setLookupLoading(false);
    }
  };

  const reloadAfterAction = async () => {
    if (policies.length === 1 && page > 1) {
      setPage(page - 1);
      await loadPolicies(page - 1, tab);
    } else {
      await loadPolicies(page, tab);
    }
  };

  const doApprove = async () => {
    if (!selectedPolicy) return;
    setBusy(true);
    try {
      await adminApi.approvePolicy(selectedPolicy.id);
      toast.success("Policy approved and activated");
      setApproveOpen(false);
      const approvedId = selectedPolicy.id;
      setSelectedPolicy(null);
      if (lookupPolicy?.id === approvedId) setLookupPolicy(null);
      await reloadAfterAction();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve");
    } finally {
      setBusy(false);
    }
  };

  const doReject = async () => {
    if (!selectedPolicy) return;
    setBusy(true);
    try {
      await adminApi.rejectPolicy(selectedPolicy.id, rejectReason);
      toast.success("Policy rejected" + (selectedIsPaid ? " (refund initiated)" : ""));
      setRejectOpen(false);
      const rejectedId = selectedPolicy.id;
      setSelectedPolicy(null);
      setRejectReason("");
      if (lookupPolicy?.id === rejectedId) setLookupPolicy(null);
      await reloadAfterAction();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject");
    } finally {
      setBusy(false);
    }
  };

  const doCancel = async () => {
    if (!selectedPolicy) return;
    setBusy(true);
    try {
      await adminApi.cancelPolicy(selectedPolicy.id, cancelReason);
      toast.success("Policy cancelled" + (selectedIsPaid ? " (refund initiated)" : ""));
      setCancelOpen(false);
      const cancelledId = selectedPolicy.id;
      setSelectedPolicy(null);
      setCancelReason("");
      if (lookupPolicy?.id === cancelledId) setLookupPolicy(null);
      await reloadAfterAction();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel");
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { key: "pending" as const, label: "Pending", count: tab === "pending" ? totalCount : undefined },
    { key: "payment_received" as const, label: "Paid (Awaiting)" },
    { key: "active" as const, label: "Active" },
    { key: "rejected" as const, label: "Rejected" },
    { key: "all" as const, label: "All" },
  ];

  const tabLabel = tab === "all" ? "all" : tab === "payment_received" ? "paid (awaiting)" : tab;

  return (
    <div>
      <FarmerPageHeader
        title="Policy Management"
        subtitle="Review, approve or reject crop insurance policies."
      />

      {/* Tab filter */}
      <div className="mb-4 overflow-x-auto pb-1">
        <SegmentedControl
          aria-label="Filter policies by status"
          value={tab}
          onValueChange={(v) => {
            if (!v) return;
            setTab(v as typeof tab);
            setPage(1);
          }}
          className="relative isolate inline-flex min-w-max rounded-full bg-black/[0.045] p-1"
        >
          <SegmentedControlIndicator className="fc-seg-indicator" />
          {tabs.map((t) => (
            <SegmentedControlItem
              key={t.key}
              value={t.key}
              className="relative z-10 flex cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-black/55 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/50 data-checked:text-white"
            >
              {t.label}
              {t.count !== undefined && (
                <span className="rounded-full bg-white/25 px-1.5 text-[10px] font-semibold leading-4">{t.count}</span>
              )}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      {/* Policies table */}
      {loading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-2xl" />
            ))}
          </CardContent>
        </Card>
      ) : policies.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={`No ${tabLabel} policies found`}
          description="Policies will appear here as farmers buy and pay for plans."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-black/[0.04] bg-black/[0.02]">
                    {["Farmer", "Policy #", "Crop", "Premium", "Sum insured", "Start", "Status", "Payment"].map((h) => (
                      <th key={h} className="whitespace-nowrap px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">
                        {h}
                      </th>
                    ))}
                    {(tab === "pending" || tab === "payment_received" || tab === "active") && (
                      <th className="px-3 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-black/40">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {policies.map((p) => (
                    <tr key={p.id} className="border-b border-black/[0.04] transition-colors last:border-0 hover:bg-black/[0.018]">
                      <td className="px-3 py-3.5">
                        <div className="font-medium">{p.farmerName}</div>
                        <div className="text-xs text-black/45">{p.farmerEmail}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs">{p.policyNumber}</td>
                      <td className="px-3 py-3.5">{p.cropType}</td>
                      <td className="whitespace-nowrap px-3 py-3.5">{formatINR(p.premium)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-emerald-700">{formatINR(p.sumInsured)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs">{formatDate(p.startDate)}</td>
                      <td className="px-3 py-3.5"><StatusBadge status={p.status} /></td>
                      <td className="px-3 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            p.paymentStatus === "Paid" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
                          )}
                        >
                          {p.paymentStatus}
                        </span>
                      </td>
                      {(tab === "pending" || tab === "payment_received" || tab === "active") && (
                        <td className="px-3 py-3.5 text-right">
                          <div className="flex justify-end gap-1.5">
                            {tab === "payment_received" && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-8 gap-1 rounded-full bg-emerald-700 px-3.5 text-xs text-white hover:bg-emerald-800"
                                  onClick={() => { setSelectedPolicy(p); setApproveOpen(true); }}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className={cn(softButton, "h-8 gap-1 border-rose-200 px-3.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700")}
                                  onClick={() => { setSelectedPolicy(p); setRejectOpen(true); }}
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                                </Button>
                              </>
                            )}
                            {tab === "pending" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className={cn(softButton, "h-8 gap-1 border-rose-200 px-3.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700")}
                                onClick={() => { setSelectedPolicy(p); setRejectOpen(true); }}
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                              </Button>
                            )}
                            {tab === "active" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className={cn(softButton, "h-8 gap-1 border-amber-200 px-3.5 text-amber-700 hover:bg-amber-50 hover:text-amber-800")}
                                onClick={() => { setSelectedPolicy(p); setCancelOpen(true); }}
                              >
                                <Power className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-black/45">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => { setPage(page - 1); loadPolicies(page - 1, tab); }}
              className={cn(softButton, "h-9 px-4")}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => { setPage(page + 1); loadPolicies(page + 1, tab); }}
              className={cn(softButton, "h-9 px-4")}
            >
              Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* Manual lookup section */}
      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <CardHeading
            icon={Search}
            title="Look up by policy ID"
            subtitle="Find and act on any policy directly"
          />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
              <Input
                placeholder="Enter policy ID..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                aria-label="Policy ID"
                className="h-11 bg-white pl-10"
                onKeyDown={(e) => { if (e.key === "Enter") lookup(); }}
              />
            </div>
            <Button onClick={lookup} disabled={lookupLoading || !searchId.trim()} className={cn(primaryButton, "justify-center")}>
              {lookupLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Search className="h-4 w-4" aria-hidden="true" /> Search
                </>
              )}
            </Button>
          </div>

          {lookupPolicy && (
            <div className="mt-5 rounded-2xl bg-black/[0.025] p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-serif text-lg font-semibold">{lookupPolicy.cropType} · {lookupPolicy.provider}</h4>
                  <p className="text-sm text-black/45">Policy #{lookupPolicy.policyNumber} · Farm: {lookupPolicy.farmName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      lookupIsPaid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
                    )}
                  >
                    {lookupIsPaid ? "Paid" : "Unpaid"}
                  </span>
                  <StatusBadge status={lookupPolicy.status} />
                </div>
              </div>
              <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-3">
                <div className={tileSurface}>
                  <div className={tileLabel}>Coverage</div>
                  <div className="mt-1 text-sm font-semibold">{formatINR(lookupPolicy.coverageAmount)}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Premium</div>
                  <div className="mt-1 text-sm font-semibold">{formatINR(lookupPolicy.premium)}</div>
                </div>
                <div className={tileSurface}>
                  <div className={tileLabel}>Sum insured</div>
                  <div className="mt-1 text-sm font-semibold text-emerald-700">{formatINR(lookupPolicy.sumInsured)}</div>
                </div>
              </div>
              {lookupPolicy.status === "PaymentReceived" && (
                <div className="flex flex-wrap gap-2 border-t border-black/[0.06] pt-4">
                  <Button
                    onClick={() => { setSelectedPolicy(lookupPolicy); setApproveOpen(true); }}
                    className={cn(primaryButton, "gap-1.5")}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Approve policy
                  </Button>
                  <Button
                    onClick={() => { setSelectedPolicy(lookupPolicy); setRejectOpen(true); }}
                    variant="outline"
                    className="h-11 gap-1.5 rounded-full border-rose-200 px-5 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" /> Reject policy
                  </Button>
                </div>
              )}
              {lookupPolicy.status === "Pending" && (
                <div className="flex flex-wrap gap-2 border-t border-black/[0.06] pt-4">
                  <Button
                    onClick={() => { setSelectedPolicy(lookupPolicy); setRejectOpen(true); }}
                    variant="outline"
                    className="h-11 gap-1.5 rounded-full border-rose-200 px-5 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" /> Reject policy
                  </Button>
                </div>
              )}
              {lookupPolicy.status === "Active" && (
                <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
                  {lookupPolicy.approvedByName && (
                    <span className="mr-auto text-sm text-black/45">
                      Approved by {lookupPolicy.approvedByName} on {formatDate(lookupPolicy.approvedAt)}
                    </span>
                  )}
                  <Button
                    onClick={() => { setSelectedPolicy(lookupPolicy); setCancelOpen(true); }}
                    variant="outline"
                    className="h-11 gap-1.5 rounded-full border-amber-200 px-5 text-sm text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                  >
                    <Power className="h-4 w-4" aria-hidden="true" /> Cancel policy
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Approve dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve policy</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-black/55">
            This will activate policy <strong className="text-foreground">#{selectedPolicy?.policyNumber}</strong> for {selectedPolicy?.farmName}.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button onClick={doApprove} disabled={busy} className={primaryButton}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject policy</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="block text-xs font-medium text-black/60">Rejection reason</Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Enter reason for rejection..."
              autoFocus
            />
            {selectedIsPaid && (
              <p className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200/70">
                This policy has a confirmed payment. A refund will be initiated automatically.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={doReject}
              disabled={busy || !rejectReason}
              className="h-11 gap-1.5 rounded-full bg-rose-600 px-5 text-sm text-white hover:bg-rose-700"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel active policy</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-black/55">
              This will cancel policy <strong className="text-foreground">#{selectedPolicy?.policyNumber}</strong> and deactivate it.
            </p>
            <Label className="block text-xs font-medium text-black/60">Cancellation reason</Label>
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              placeholder="Enter reason for cancellation..."
              autoFocus
            />
            {selectedIsPaid && (
              <p className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200/70">
                This policy has a confirmed payment. A refund will be initiated automatically.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)} className="h-11 rounded-full border-black/10 px-5 text-sm">
              Cancel
            </Button>
            <Button
              onClick={doCancel}
              disabled={busy || !cancelReason}
              className="h-11 gap-1.5 rounded-full bg-amber-600 px-5 text-sm text-white hover:bg-amber-700"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm cancel policy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

