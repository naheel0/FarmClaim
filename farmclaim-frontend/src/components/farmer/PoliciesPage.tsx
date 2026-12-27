"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { farmsApi, plansApi, policiesApi, paymentsApi } from "@/lib/api";
import type {
  FarmResponseDto,
  InsurancePlanDto,
  PolicyResponseDto,
  PremiumScheduleDto,
} from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/badges";
import { Badge } from "@/components/ui/badge";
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
import {
  Plus,
  FileText,
  Sprout,
  Calendar,
  IndianRupee,
  Shield,
  ShieldCheck,
  Loader2,
  CreditCard,
  CheckCircle2,
  Edit2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Wallet,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { formatDate, formatINR, cn } from "@/lib/utils";
import { money } from "@/components/farmer/overview-extras";
import {
  CardHeading,
  EmptyState,
  FarmerPageHeader,
  StatCard,
  primaryButton,
  softButton,
  tileLabel,
  tileSurface,
} from "@/components/farmer/farmer-ui";
import { toast } from "sonner";

export function PoliciesPage() {
  const navigate = useApp((s) => s.navigate);
  const route = useApp((s) => s.route);
  const [policies, setPolicies] = useState<PolicyResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const load = () => {
    setLoading(true);
    policiesApi.list().then(setPolicies).finally(() => setLoading(false));
  };
  useEffect(() => {
    policiesApi.list().then(setPolicies).finally(() => setLoading(false));
  }, []);

  // Detail view if route is /dashboard/policies/:id
  const detailId = route.params.id;
  if (detailId) {
    return <PolicyDetail id={detailId} />;
  }

  const activePolicies = policies.filter((p) => p.status === "Active");
  const totalSumInsured = activePolicies.reduce((sum, p) => sum + (p.sumInsured ?? 0), 0);
  const totalPremium = activePolicies.reduce((sum, p) => sum + (p.premium ?? 0), 0);
  const totalClaims = policies.reduce((sum, p) => sum + (p.claimsCount ?? 0), 0);

  return (
    <div>
      <FarmerPageHeader
        title="My policies"
        subtitle="All crop insurance policies you've purchased."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className={primaryButton}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Buy policy
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Buy a new policy</DialogTitle>
              </DialogHeader>
              <BuyPolicyForm
                onSaved={() => {
                  setCreateOpen(false);
                  load();
                }}
              />
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[8.5rem] rounded-[1.4rem]" />
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-[1.4rem]" />
            ))}
          </div>
        </>
      ) : policies.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No policies yet"
          description="Buy your first crop insurance policy to get started."
          action={
            <Button onClick={() => navigate("/dashboard/plans")} className={primaryButton}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Browse plans
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              dark
              label="Active policies"
              value={activePolicies.length}
              note={`${policies.length} polic${policies.length === 1 ? "y" : "ies"} on record`}
              icon={Shield}
            />
            <StatCard
              label="Sum insured"
              value={money(totalSumInsured)}
              note={activePolicies.length ? "Across active cover" : "No active cover"}
              icon={ShieldCheck}
            />
            <StatCard
              label="Premium"
              value={formatINR(totalPremium)}
              note="For active policies"
              icon={IndianRupee}
            />
            <StatCard
              label="Claims filed"
              value={totalClaims}
              note="Under these policies"
              icon={ClipboardList}
            />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {policies.map((p) => (
              <Card
                key={p.id}
                role="button"
                tabIndex={0}
                aria-label={`Open policy ${p.policyNumber ?? p.cropType ?? ""}`}
                className="cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50"
                onClick={() => navigate(`/dashboard/policies/${p.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/dashboard/policies/${p.id}`);
                  }
                }}
              >
                <CardContent className="p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                        <Sprout className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-serif text-base font-semibold">
                          {p.cropType ?? "Crop policy"}
                        </div>
                        <div className="truncate text-xs text-black/45">{p.provider ?? "Insurer"}</div>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-black/45">Policy #</span>
                      <span className="font-mono text-xs">{p.policyNumber ?? "—"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-black/45">Farm</span>
                      <span className="truncate text-right font-medium">{p.farmName ?? "—"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-black/45">Sum insured</span>
                      <span className="font-semibold text-emerald-700">{formatINR(p.sumInsured)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-black/45">Premium</span>
                      <span className="font-semibold">{formatINR(p.premium)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-black/45">Validity</span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-foreground/75">
                        {formatDate(p.startDate)}
                        <ArrowRight className="h-3 w-3 text-black/30" aria-hidden="true" />
                        {formatDate(p.endDate)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3">
                    <span className="text-xs text-black/45">
                      {p.claimsCount} claim{p.claimsCount === 1 ? "" : "s"} filed
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                      View policy
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function PolicyDetail({ id }: { id: string }) {
  const navigate = useApp((s) => s.navigate);
  const user = useApp((s) => s.user);
  const [policy, setPolicy] = useState<PolicyResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [renewing, setRenewing] = useState(false);
  type PayStep = "idle" | "creating" | "checkout" | "verifying" | "done";
  const [payStep, setPayStep] = useState<PayStep>("idle");

  useEffect(() => {
    policiesApi
      .get(id)
      .then(setPolicy)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    paymentsApi.getByPolicy(id).then(setPayments).finally(() => setPaymentsLoading(false));
  }, [id]);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await policiesApi.delete(id);
      toast.success("Policy deleted");
      navigate("/dashboard/policies");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
      setDeleting(false);
    }
  };

  const handleRenew = async () => {
    setRenewing(true);
    try {
      const newPolicy = await policiesApi.renew(id);
      toast.success("Policy renewed! New policy created.");
      navigate(`/dashboard/policies/${newPolicy.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Renewal failed");
    } finally {
      setRenewing(false);
    }
  };

  const handlePayInstallment = async (schedule: PremiumScheduleDto) => {
    if (!policy) return;
    setPayStep("checkout");
    setPaying(true);
    try {
      const result = await paymentsApi.checkout(
        policy.id,
        {
          name: user ? `${user.firstName} ${user.lastName}` : undefined,
          email: user?.email ?? undefined,
          phone: user?.phoneNumber ?? undefined,
        },
        schedule.id
      );
      if (!result.ok) {
        toast.error(result.error ? `Payment failed: ${result.error}` : "Payment failed");
        return;
      }
      toast.success("Installment payment successful!");
      const [updated, updatedPayments] = await Promise.all([
        policiesApi.get(id),
        paymentsApi.getByPolicy(id),
      ]);
      setPolicy(updated);
      setPayments(updatedPayments);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPaying(false);
      setPayStep("idle");
    }
  };

  if (loading) return <Skeleton className="h-96 rounded-xl" />;
  if (!policy) return <div>Policy not found.</div>;

  const canEdit = policy.status === "Pending";
  const canDelete = policy.status === "Pending";
  const isInstallment = (policy.premiumSchedules?.length ?? 0) > 0;

  const stepLabel: Record<PayStep, string> = {
    idle: "Pay now",
    creating: "Creating…",
    checkout: "Opening payment…",
    verifying: "Verifying…",
    done: "Done",
  };

  const handlePay = async () => {
    setPayStep("checkout");
    setPaying(true);
    try {
      const result = await paymentsApi.checkout(policy.id, {
        name: user ? `${user.firstName} ${user.lastName}` : undefined,
        email: user?.email ?? undefined,
        phone: user?.phoneNumber ?? undefined,
      });
      if (!result.ok) {
        toast.error(result.error ? `Payment failed: ${result.error}` : "Payment failed");
        return;
      }
      toast.success("Payment successful! Awaiting admin approval.");
      const [updated, updatedPayments] = await Promise.all([
        policiesApi.get(id),
        paymentsApi.getByPolicy(id),
      ]);
      setPolicy(updated);
      setPayments(updatedPayments);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPaying(false);
      setPayStep("idle");
    }
  };

  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/dashboard/policies")}
        className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to policies
      </Button>
      <FarmerPageHeader
        title={`Policy ${policy.policyNumber}`}
        subtitle={`${policy.cropType} insurance · ${policy.provider}`}
        actions={
          (canEdit || canDelete) ? (
            <div className="flex gap-2">
              {canEdit && (
                <Button variant="outline" size="sm" onClick={() => setEditing(true)} className={cn(softButton, "h-9 px-4 text-xs")}>
                  <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="outline" size="sm" onClick={() => setDeleting(true)} className={cn(softButton, "h-9 border-rose-200 px-4 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700")}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardHeading
                icon={FileText}
                title="Policy summary"
                subtitle={`Issued ${formatDate(policy.createdAt)}`}
              />
              <StatusBadge status={policy.status} />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailItem label="Farm" value={policy.farmName ?? "—"} />
              <DetailItem label="Crop type" value={policy.cropType ?? "—"} />
              <DetailItem
                label="Sum insured"
                value={formatINR(policy.sumInsured)}
                accent="emerald"
              />
              <DetailItem label="Premium" value={formatINR(policy.premium)} />
              <DetailItem label="Coverage amount" value={formatINR(policy.coverageAmount)} />
              <DetailItem label="Claims filed" value={`${policy.claimsCount}`} />
              <DetailItem label="Start date" value={formatDate(policy.startDate)} />
              <DetailItem label="End date" value={formatDate(policy.endDate)} />
              {policy.approvedByName && (
                <DetailItem label="Approved by" value={policy.approvedByName} />
              )}
              {policy.approvedAt && (
                <DetailItem label="Approved at" value={formatDate(policy.approvedAt)} />
              )}
              {policy.rejectionReason && (
                <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-900 ring-1 ring-rose-100 sm:col-span-2">
                  <span className="font-semibold">Rejection reason: </span>
                  {policy.rejectionReason}
                </div>
              )}
              {policy.currentInstallmentNumber && (
                <DetailItem
                  label="Installment"
                  value={`${policy.currentInstallmentNumber} of ${policy.premiumSchedules?.length ?? "—"}`}
                />
              )}
              {policy.nextInstallmentDueDate && (
                <DetailItem
                  label="Next installment due"
                  value={formatDate(policy.nextInstallmentDueDate)}
                />
              )}
              {policy.installmentAmount && (
                <DetailItem
                  label="Installment amount"
                  value={formatINR(policy.installmentAmount)}
                />
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading icon={Sparkles} title="Quick actions" subtitle="Manage this policy" />
            <div className="mt-4 space-y-2">
              {policy.status === "Pending" && !isInstallment && (
                <Button
                  className="w-full justify-start gap-2 bg-emerald-700 hover:bg-emerald-800 text-white"
                  onClick={handlePay}
                  disabled={paying}
                >
                  {paying ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> {stepLabel[payStep]}</>
                  ) : (
                    <><CreditCard className="h-4 w-4" /> Pay {formatINR(policy.premium)}</>
                  )}
                </Button>
              )}
              {/* C8 FIX: Show renew button for Active policies within 7 days of expiry, or Expired policies */}
              {(() => {
                const isExpired = policy.status === "Expired";
                const daysToExpiry = Math.ceil(
                  (new Date(policy.endDate).getTime() - Date.now()) / 86400000
                );
                const canRenewEarly =
                  policy.status === "Active" && daysToExpiry <= 7 && daysToExpiry >= 0;
                if (!isExpired && !canRenewEarly) return null;
                return (
                  <Button
                    className="w-full justify-start gap-2 bg-emerald-700 hover:bg-emerald-800 text-white"
                    onClick={handleRenew}
                    disabled={renewing}
                  >
                    {renewing ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Renewing…</>
                    ) : (
                      <><Calendar className="h-4 w-4" /> {isExpired ? "Renew policy" : "Renew now (within 7 days)"}</>
                    )}
                  </Button>
                );
              })()}
              {policy.status === "Active" && (
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => navigate("/dashboard/claims/new")}
                >
                  <FileText className="h-4 w-4" /> File a claim on this policy
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => navigate("/dashboard/farms")}
              >
                <Shield className="h-4 w-4" /> View farm details
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading icon={Wallet} title="Payments" subtitle="Premium receipts" />
            <div className="mt-4">
            {paymentsLoading ? (
              <Skeleton className="h-20 rounded-2xl" />
            ) : payments.length === 0 ? (
              <p className="rounded-2xl bg-black/[0.025] px-4 py-5 text-xs text-black/45">
                No payments recorded.
              </p>
            ) : (
              <div className="space-y-2">
                {payments.map((pmt: any) => (
                  <div key={pmt.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/[0.025] px-4 py-3 text-sm">
                    <div>
                      <div className="font-semibold">{formatINR(pmt.amountInRupees)}</div>
                      <div className="text-xs text-black/45">{formatDate(pmt.capturedAt ?? pmt.createdAt)}</div>
                    </div>
                    <Badge
                      className={
                        pmt.status === "Captured"
                          ? "bg-emerald-100 text-emerald-800 border-0"
                          : pmt.status === "Failed"
                            ? "bg-rose-100 text-rose-800 border-0"
                            : pmt.status === "Refunded" || pmt.status === "Expired"
                              ? "bg-slate-100 text-slate-600 border-0"
                              : "bg-amber-100 text-amber-800 border-0"
                      }
                    >
                      {pmt.status ?? "N/A"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            </div>
          </CardContent>
        </Card>
        {policy.premiumSchedules && policy.premiumSchedules.length > 0 && (
          <Card className="min-w-0 lg:col-span-2">
            <CardContent className="p-5 sm:p-6">
              <CardHeading
                icon={CalendarClock}
                title="Installment schedule"
                subtitle="Premium due in parts"
              />
              <div className="mt-4 space-y-2">
                {policy.premiumSchedules.map((schedule) => (
                  <div key={schedule.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/[0.025] px-4 py-3 text-sm">
                    <div>
                      <div className="font-semibold">
                        Installment {schedule.installmentNumber}
                      </div>
                      <div className="text-xs text-black/45">
                        Due {formatDate(schedule.dueDate)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="font-semibold">{formatINR(schedule.amountDue)}</div>
                        <Badge
                          className={
                            schedule.status === "Paid"
                              ? "bg-emerald-100 text-emerald-800 border-0"
                              : schedule.status === "Overdue"
                                ? "bg-rose-100 text-rose-800 border-0"
                                : "bg-amber-100 text-amber-800 border-0"
                          }
                        >
                          {schedule.status}
                        </Badge>
                      </div>
                      {schedule.status === "Pending" && (
                        <Button
                          size="sm"
                          className="bg-emerald-700 hover:bg-emerald-800 text-white"
                          onClick={() => handlePayInstallment(schedule)}
                          disabled={paying}
                        >
                          {paying ? <Loader2 className="h-3 w-3 animate-spin" /> : <CreditCard className="h-3 w-3" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit policy</DialogTitle>
          </DialogHeader>
          <PolicyEditForm
            policy={policy}
            onSaved={(updated) => {
              setPolicy(updated);
              setEditing(false);
              toast.success("Policy updated");
            }}
            onCancel={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this policy?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Policy {policy.policyNumber} will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={busy}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PolicyEditForm({
  policy,
  onSaved,
  onCancel,
}: {
  policy: PolicyResponseDto;
  onSaved: (p: PolicyResponseDto) => void;
  onCancel: () => void;
}) {
  const [startDate, setStartDate] = useState(policy.startDate.split("T")[0]);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await policiesApi.update(policy.id, {
        startDate: new Date(startDate).toISOString(),
      });
      onSaved(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Start date</Label>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="bg-emerald-700 hover:bg-emerald-800 text-white">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
          Save changes
        </Button>
      </div>
    </form>
  );
}

function DetailItem({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "emerald";
}) {
  return (
    <div className={tileSurface}>
      <div className={tileLabel}>{label}</div>
      <div
        className={cn(
          "mt-1 text-sm font-semibold",
          accent === "emerald" ? "text-emerald-700" : "text-foreground"
        )}
      >
        {value}
      </div>
    </div>
  );
}

function BuyPolicyForm({ onSaved }: { onSaved: () => void }) {
  const user = useApp((s) => s.user);
  const [farms, setFarms] = useState<FarmResponseDto[]>([]);
  const [plans, setPlans] = useState<InsurancePlanDto[]>([]);
  const [farmId, setFarmId] = useState("");
  const [planId, setPlanId] = useState("");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  type PayStep = "idle" | "creating" | "checkout" | "verifying" | "done";
  const [payStep, setPayStep] = useState<PayStep>("idle");

  useEffect(() => {
    Promise.all([farmsApi.list(), plansApi.list()]).then(([f, pl]) => {
      setFarms(f);
      setPlans(pl.filter((p) => p.isActive));
    });
  }, []);

  const selectedPlan = plans.find((p) => p.id === planId);
  const selectedFarm = farms.find((f) => f.id === farmId);
  const premium = selectedPlan && selectedFarm
    ? selectedPlan.premiumRatePerHectare * selectedFarm.areaInHectares
    : 0;
  const sumInsured = selectedPlan && selectedFarm
    ? selectedPlan.sumInsuredPerHectare * selectedFarm.areaInHectares
    : 0;
  const installmentCount = selectedPlan?.supportsInstallments ? (selectedPlan.installmentCount ?? 1) : 1;
  const isInstallment = installmentCount > 1;
  const installmentAmount = isInstallment ? Math.round((premium / installmentCount) * 100) / 100 : premium;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setPayStep("creating");
    try {
      // 1. Create the policy (status: Pending)
      const policy = await policiesApi.create({
        farmId,
        insurancePlanId: planId,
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
        toast.error(
          result.error
            ? `Payment failed: ${result.error}`
            : "Payment failed — policy remains pending. Pay from the Policies page."
        );
        onSaved();
        return;
      }

      // 3. Verify signature server-side
      setPayStep("verifying");
      if (result.verified) {
        toast.success(firstSchedule ? "First installment paid" : `Payment verified · ${result.paymentId}`, {
          description: firstSchedule
            ? `Installment 1 of ${policy.premiumSchedules?.length ?? 0} received. Policy stays pending until all installments are paid.`
            : "Your policy is awaiting admin approval.",
        });
      } else {
        toast.warning("Payment completed but verification pending", {
          description:
            "Your policy is created. Our team will reconcile the payment manually if needed.",
        });
      }
      setPayStep("done");
      onSaved();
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
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Choose a farm</Label>
        <Select value={farmId} onValueChange={setFarmId} required>
          <SelectTrigger><SelectValue placeholder="Select farm" /></SelectTrigger>
          <SelectContent>
            {farms.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name} · {f.areaInHectares} ha
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Choose a plan</Label>
        <Select value={planId} onValueChange={setPlanId} required>
          <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
          <SelectContent>
            {plans.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name} · {p.cropType} · ₹{p.premiumRatePerHectare}/ha
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="startDate">Start date</Label>
        <Input
          id="startDate"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
        />
      </div>

      {selectedPlan && selectedFarm && (
        <div className="rounded-2xl bg-emerald-50/70 p-4 space-y-2 text-sm ring-1 ring-emerald-100">
          <div className="font-semibold text-emerald-900 flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5" /> Payment summary
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Area</span>
            <span>{selectedFarm.areaInHectares} ha</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{isInstallment ? '1st installment' : 'Premium'} (Razorpay)</span>
            <span className="font-semibold">{formatINR(isInstallment ? installmentAmount : premium)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Sum insured</span>
            <span className="font-semibold text-emerald-700">{formatINR(sumInsured)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Duration</span>
            <span>{selectedPlan.policyDurationMonths} months</span>
          </div>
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
      )}

          {isInstallment && (
            <p className="text-xs text-muted-foreground">
              Installment plan: {installmentCount} payments of ~{formatINR(installmentAmount)} · pay the rest from your policy page.
            </p>
          )}

          <DialogFooter>
            <Button
              type="submit"
              disabled={saving || paying || !farmId || !planId}
              className={primaryButton}
            >
              {saving || paying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {saving || paying ? stepLabel[payStep] : isInstallment ? `Pay 1st installment ${formatINR(installmentAmount)} & buy` : `Pay ${formatINR(premium)} & buy`}
            </Button>
          </DialogFooter>
    </form>
  );
}
