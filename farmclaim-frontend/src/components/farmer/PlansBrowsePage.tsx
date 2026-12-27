"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { plansApi, farmsApi, policiesApi, paymentsApi } from "@/lib/api";
import type { InsurancePlanDto, FarmResponseDto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/react/select";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sprout,
  Search,
  Shield,
  IndianRupee,
  Loader2,
  CheckCircle2,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import {
  EmptyState,
  FarmerPageHeader,
  focusRing,
  primaryButton,
  softButton,
  tileLabel,
  tileSurface,
} from "@/components/farmer/farmer-ui";
import { toast } from "sonner";

export function PlansBrowsePage() {
  const navigate = useApp((s) => s.navigate);
  const [plans, setPlans] = useState<InsurancePlanDto[]>([]);
  const [farms, setFarms] = useState<FarmResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cropFilter, setCropFilter] = useState("All");
  const [buyingPlan, setBuyingPlan] = useState<InsurancePlanDto | null>(null);
  const [detailPlanId, setDetailPlanId] = useState<string | null>(null);
  const [detailPlan, setDetailPlan] = useState<InsurancePlanDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    Promise.all([plansApi.list(), farmsApi.list()])
      .then(([p, f]) => {
        setPlans(p);
        setFarms(f);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!detailPlanId) return;
    Promise.resolve().then(() => setDetailLoading(true));
    plansApi.get(detailPlanId).then(setDetailPlan).finally(() => setDetailLoading(false));
  }, [detailPlanId]);

  const crops = ["All", ...Array.from(new Set(plans.map((p) => p.cropType)))];
  const filtered = plans.filter(
    (p) =>
      p.isActive &&
      (cropFilter === "All" || p.cropType === cropFilter) &&
      (search === "" ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.provider.toLowerCase().includes(search.toLowerCase()) ||
        p.cropType.toLowerCase().includes(search.toLowerCase()) ||
        (p.category ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <FarmerPageHeader
        title="Browse plans"
        subtitle="Compare and buy crop insurance plans tailored to your region and crop."
        actions={
          plans.length > 0 ? (
            <span className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-xs font-medium text-black/60 ring-1 ring-black/[0.06]">
              <Sprout className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              {plans.filter((p) => p.isActive).length} active plans
            </span>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-black/35" aria-hidden="true" />
          <Input
            placeholder="Search plans, providers, crops, categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 bg-white"
          />
        </div>
        <Select value={cropFilter} onValueChange={(v) => setCropFilter(v ?? "All")}>
          <SelectTrigger
            aria-label="Filter plans by crop"
            className="flex h-11 w-full items-center justify-between gap-2 rounded-full border border-black/5 bg-white px-4 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 sm:w-48"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="z-50 mt-1 min-w-[11rem] rounded-2xl border border-black/5 bg-white p-1.5 shadow-xl shadow-emerald-950/10">
            {crops.map((c) => (
              <SelectItem
                key={c}
                value={c}
                className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm outline-none data-highlighted:bg-emerald-50 data-selected:font-medium data-selected:text-emerald-800"
              >
                {c === "All" ? "All crops" : c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-[1.4rem]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No plans match your search"
          description="Try a different crop or keyword."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plan) => (
            <PlanBrowseCard
              key={plan.id}
              plan={plan}
              onBuy={() => setBuyingPlan(plan)}
              onDetail={() => setDetailPlanId(plan.id)}
            />
          ))}
        </div>
      )}

      {buyingPlan && (
        <BuyPlanDialog
          plan={buyingPlan}
          farms={farms}
          onClose={() => setBuyingPlan(null)}
          onSuccess={() => {
            setBuyingPlan(null);
            navigate("/dashboard/policies");
          }}
          onFailed={() => setBuyingPlan(null)}
        />
      )}

      <PlanDetailDialog
        planId={detailPlanId}
        plan={detailPlan}
        loading={detailLoading}
        onClose={() => { setDetailPlanId(null); setDetailPlan(null); }}
      />
    </div>
  );
}

function PlanBrowseCard({
  plan,
  onBuy,
  onDetail,
}: {
  plan: InsurancePlanDto;
  onBuy: () => void;
  onDetail: () => void;
}) {
  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`View details for ${plan.name}`}
      className={cn(
        "group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)]",
        focusRing
      )}
      onClick={onDetail}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onDetail();
        }
      }}
    >
      <div className="relative min-h-28 bg-gradient-to-br from-emerald-700 via-emerald-800 to-[#0c5038] p-5 text-white">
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
          </div>
          <div className="shrink-0 text-right">
            <div className="text-2xl font-semibold leading-none">{plan.coveragePercentage}%</div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-white/70">coverage</div>
          </div>
        </div>
      </div>
      <CardContent className="flex flex-1 flex-col p-5">
        <div className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed text-black/50">
          {plan.description}
        </div>
        <div className="space-y-2 border-t border-black/[0.05] pt-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-black/45">Provider</span>
            <span className="text-right font-medium">{plan.provider}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-black/45">Premium / ha</span>
            <span className="font-semibold">{formatINR(plan.premiumRatePerHectare)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-black/45">Sum insured / ha</span>
            <span className="font-semibold text-emerald-700">
              {formatINR(plan.sumInsuredPerHectare)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-black/45">Duration</span>
            <span className="font-medium">{plan.policyDurationMonths} months</span>
          </div>
          {plan.supportsInstallments && (
            <div className="flex justify-between gap-3">
              <span className="text-black/45">Installments</span>
              <span className="font-medium text-emerald-700">
                {plan.installmentCount}× {plan.installmentFrequency}
              </span>
            </div>
          )}
        </div>
        <Button
          onClick={(e) => { e.stopPropagation(); onBuy(); }}
          className={cn(primaryButton, "mt-5 w-full")}
        >
          Buy this plan <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </CardContent>
    </Card>
  );
}

function Fact({
  label,
  children,
  accent,
}: {
  label: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={tileSurface}>
      <div className={tileLabel}>{label}</div>
      <div className={cn("mt-1 text-sm font-semibold", accent ? "text-emerald-700" : "text-foreground")}>
        {children}
      </div>
    </div>
  );
}

function PlanDetailDialog({
  planId,
  plan,
  loading,
  onClose,
}: {
  planId: string | null;
  plan: InsurancePlanDto | null;
  loading: boolean;
  onClose: () => void;
}) {
  if (!planId) return null;

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto p-0">
        <DialogTitle className="sr-only">Plan details</DialogTitle>
        <CardContent className="p-5 sm:p-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-2/3 rounded-2xl" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : plan ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <Sprout className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge className="border-0 bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
                        {plan.cropType}
                      </Badge>
                      {plan.category && (
                        <Badge variant="outline" className="border-black/10 text-[10px] font-medium text-black/55">
                          {plan.category}
                        </Badge>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold">{plan.name}</h3>
                    <p className="text-sm text-black/45">by {plan.provider}</p>
                  </div>
                </div>
                <div className="mr-8 shrink-0 rounded-2xl bg-[#0c5038] px-4 py-3 text-center text-white">
                  <div className="font-serif text-2xl font-semibold leading-none">
                    {plan.coveragePercentage}%
                  </div>
                  <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-100/75">
                    coverage
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-black/[0.025] px-4 py-3 text-sm leading-relaxed text-foreground/80">
                {plan.description}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Fact label="Premium rate / ha">{formatINR(plan.premiumRatePerHectare)}</Fact>
                <Fact label="Sum insured / ha" accent>{formatINR(plan.sumInsuredPerHectare)}</Fact>
                <Fact label="Policy duration">{plan.policyDurationMonths} months</Fact>
                <Fact label="Status">
                  <Badge
                    className={
                      plan.isActive
                        ? "border-0 bg-emerald-100 text-emerald-900 hover:bg-emerald-100"
                        : "border-0 bg-black/[0.06] text-black/60 hover:bg-black/[0.06]"
                    }
                  >
                    {plan.isActive ? "Active" : "Inactive"}
                  </Badge>
                </Fact>
                {(plan.minAreaInHectares != null || plan.maxAreaInHectares != null) && (
                  <Fact label="Eligible farm area">
                    {plan.minAreaInHectares ?? 0} ha - {plan.maxAreaInHectares != null ? `${plan.maxAreaInHectares} ha` : "no upper limit"}
                  </Fact>
                )}
                {plan.supportsInstallments && (
                  <div className="sm:col-span-2">
                    <Fact label="Installment plan" accent>
                      {plan.installmentCount} payments of {formatINR(plan.premiumRatePerHectare / (plan.installmentCount ?? 1))}/ha · {plan.installmentFrequency}
                    </Fact>
                  </div>
                )}
              </div>

              {(plan.coverageDetails || plan.exclusions || plan.termsAndConditions) && (
                <div className="mt-5 space-y-4 border-t border-black/[0.05] pt-5 text-sm">
                  {plan.coverageDetails && (
                    <section>
                      <h4 className="mb-1 font-serif text-sm font-semibold">Coverage details</h4>
                      <p className="text-black/55 whitespace-pre-line leading-relaxed">{plan.coverageDetails}</p>
                    </section>
                  )}
                  {plan.exclusions && (
                    <section>
                      <h4 className="mb-1 font-serif text-sm font-semibold">Exclusions</h4>
                      <p className="text-black/55 whitespace-pre-line leading-relaxed">{plan.exclusions}</p>
                    </section>
                  )}
                  {plan.termsAndConditions && (
                    <section>
                      <h4 className="mb-1 font-serif text-sm font-semibold">Terms &amp; conditions</h4>
                      <p className="text-black/55 whitespace-pre-line leading-relaxed">{plan.termsAndConditions}</p>
                    </section>
                  )}
                </div>
              )}

              <div className="mt-6 flex gap-2 border-t border-black/[0.05] pt-4">
                <Button variant="outline" onClick={onClose} className={cn(softButton, "h-10 flex-1 text-xs")}>
                  Close
                </Button>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-sm text-black/45">Plan not found.</div>
          )}
        </CardContent>
      </DialogContent>
    </Dialog>
  );
}

function BuyPlanDialog({
  plan,
  farms,
  onClose,
  onSuccess,
  onFailed,
}: {
  plan: InsurancePlanDto;
  farms: FarmResponseDto[];
  onClose: () => void;
  onSuccess: () => void;
  onFailed: () => void;
}) {
  const user = useApp((s) => s.user);
  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  type PayStep = "idle" | "creating" | "checkout" | "verifying" | "done";
  const [payStep, setPayStep] = useState<PayStep>("idle");

  const farm = farms.find((f) => f.id === farmId);
  const premium = farm ? plan.premiumRatePerHectare * farm.areaInHectares : 0;
  const sumInsured = farm ? plan.sumInsuredPerHectare * farm.areaInHectares : 0;
  const installmentCount = plan.supportsInstallments ? plan.installmentCount ?? 1 : 1;
  const isInstallment = installmentCount > 1;
  const installmentAmount = isInstallment ? Math.round((premium / installmentCount) * 100) / 100 : premium;
  const displayAmount = isInstallment ? installmentAmount : premium;

  const buy = async () => {
    setSaving(true);
    setPayStep("creating");
    try {
      // 1. Create the policy (status: Pending)
      const policy = await policiesApi.create({
        farmId,
        insurancePlanId: plan.id,
        startDate: new Date(startDate).toISOString(),
      });

      // 2. For installment plans, pay the first installment; otherwise the full premium
      const firstSchedule = [...(policy.premiumSchedules ?? [])].sort(
        (a, b) => a.installmentNumber - b.installmentNumber
      )[0];
      const amountDue = firstSchedule?.amountDue ?? policy.premium;

      setPayStep("checkout");
      setPaying(true);
      const result = await paymentsApi.checkout(
        policy.id,
        {
          name: user ? `${user.firstName} ${user.lastName}` : undefined,
          email: user?.email ?? undefined,
          phone: user?.phoneNumber ?? undefined,
        },
        firstSchedule?.id
      );
      setPaying(false);

      if (!result.ok) {
        // M2 FIX: surface only the error; do NOT show a "purchased" success toast.
        toast.error(
          result.error
            ? `Payment failed: ${result.error}`
            : "Payment failed — policy remains pending. Pay from the Policies page."
        );
        onFailed();
        return;
      }

      // 3. Signature verification result
      setPayStep("verifying");
      if (result.verified) {
        toast.success(firstSchedule ? "First installment paid" : `Payment verified · ${result.paymentId}`, {
          description: firstSchedule
            ? `Installment 1 of ${policy.premiumSchedules?.length ?? 0} received. Policy stays pending until all installments are paid.`
            : "Your policy is awaiting admin approval.",
        });
        setPayStep("done");
        onSuccess();
      } else {
        toast.warning("Payment completed but verification pending", {
          description:
            "Your policy is created. Our team will reconcile the payment manually if needed.",
        });
        onSuccess();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Purchase failed");
      setPayStep("idle");
    } finally {
      setSaving(false);
      setPaying(false);
    }
  };

  const stepLabel: Record<PayStep, string> = {
    idle: "Buy policy",
    creating: "Creating policy…",
    checkout: "Opening Razorpay…",
    verifying: "Verifying payment…",
    done: "Done",
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 grid place-items-center p-4" onClick={onClose}>
      <Card className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <CardContent className="p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">{plan.name}</h3>
          <p className="text-sm text-muted-foreground mb-5">{plan.provider}</p>

          {farms.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">You need to register a farm first.</p>
              <Button
                onClick={() => {
                  onClose();
                  useApp.getState().navigate("/dashboard/farms");
                }}
                className={cn(primaryButton, "mt-3")}
              >
                Go to farms
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-black/60">Select farm</label>
                  <Select value={farmId} onValueChange={(v) => setFarmId(v ?? "")}>
                    <SelectTrigger className="mt-1 flex h-11 w-full items-center justify-between gap-2 rounded-full border border-black/5 bg-white px-4 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-50 mt-1 w-[var(--anchor-width,18rem)] min-w-[11rem] rounded-2xl border border-black/5 bg-white p-1.5 shadow-xl shadow-emerald-950/10">
                      {farms.map((f) => (
                        <SelectItem
                          key={f.id}
                          value={f.id}
                          className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm outline-none data-highlighted:bg-emerald-50 data-selected:font-medium data-selected:text-emerald-800"
                        >
                          {f.name} · {f.areaInHectares} ha
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/60">Start date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl bg-emerald-50/70 p-4 text-sm ring-1 ring-emerald-100">
                <div className="flex justify-between">
                  <span className="text-black/45">{isInstallment ? '1st installment' : 'Premium'}</span>
                  <span className="font-semibold">{formatINR(displayAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/45">Sum insured</span>
                  <span className="font-semibold text-emerald-700">{formatINR(sumInsured)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/45">Coverage</span>
                  <span>{plan.coveragePercentage}% of damage</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/45">Duration</span>
                  <span>{plan.policyDurationMonths} months</span>
                </div>
                {plan.supportsInstallments && (
                  <div className="flex justify-between text-emerald-700">
                    <span className="font-medium">Installment plan available</span>
                    <span className="font-medium">{installmentCount}× {plan.installmentFrequency} · 1st due now ({formatINR(installmentAmount)})</span>
                  </div>
                )}
                {isInstallment && (
                  <p className="text-xs text-emerald-900/70 pt-1">
                    You'll pay the 1st installment now; the remaining installments are due from the Policies page.
                  </p>
                )}
                {payStep !== "idle" && (
                  <div className="mt-2 pt-2 border-t border-emerald-100 flex items-center gap-2 text-xs text-emerald-900">
                    {payStep === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>{stepLabel[payStep]}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex gap-2">
                <Button variant="outline" onClick={onClose} className="h-11 flex-1 rounded-full border-black/10">
                  Cancel
                </Button>
                <Button
                  onClick={buy}
                  disabled={saving || paying}
                  className={cn(primaryButton, "flex-1 px-3")}
                >
                  {saving || paying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  {saving || paying ? stepLabel[payStep] : isInstallment ? `Pay 1st installment ${formatINR(installmentAmount)} & buy` : `Pay ${formatINR(displayAmount)} & buy`}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
