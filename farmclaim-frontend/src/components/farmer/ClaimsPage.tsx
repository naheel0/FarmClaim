"use client";

import { useEffect, useState, useRef, createElement } from "react";
import { useApp } from "@/lib/store";
import { claimsApi, farmsApi, policiesApi } from "@/lib/api";
import type {
  ClaimResponseDto,
  ClaimTimelineEntryDto,
  FarmResponseDto,
  IncidentType,
  PolicyResponseDto,
} from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge, IncidentBadge, incidentLabel } from "@/components/shared/badges";
import { IncidentIcon } from "@/components/shared/incident-icon";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
  ClipboardList,
  Clock,
  IndianRupee,
  Loader2,
  ArrowLeft,
  X,
  Camera,
  Sparkles,
  Brain,
  CloudRain,
  Satellite,
  Edit2,
  Trash2,
  AlertTriangle,
  Thermometer,
  Wind,
  Droplets,
  Sun,
  Cloud,
  CloudSnow,
  CloudLightning,
  CloudDrizzle,
  MapPin,
  Upload,
  FileText,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { formatDate, formatINR, formatRelative, cn } from "@/lib/utils";
import { toast } from "sonner";
import { motion } from "framer-motion";

const incidentTypes: { value: IncidentType; label: string }[] = [
  { value: "Flood", label: "Flood" },
  { value: "Drought", label: "Drought" },
  { value: "HeavyRain", label: "Heavy Rain" },
  { value: "Hail", label: "Hail" },
  { value: "Frost", label: "Frost" },
  { value: "PestInfestation", label: "Pest Infestation" },
  { value: "Fire", label: "Fire" },
  { value: "Windstorm", label: "Windstorm" },
  { value: "Other", label: "Other" },
];

const claimFilters = ["All", "Pending", "UnderReview", "Approved", "Rejected", "Paid"] as const;

export function ClaimsPage() {
  const navigate = useApp((s) => s.navigate);
  const route = useApp((s) => s.route);
  const [claims, setClaims] = useState<ClaimResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("All");

  const load = () => {
    setLoading(true);
    claimsApi.list().then(setClaims).finally(() => setLoading(false));
  };
  useEffect(() => {
    claimsApi.list().then(setClaims).finally(() => setLoading(false));
  }, []);

  // New claim form
  if (route.path === "/dashboard/claims/new") {
    return <NewClaimForm onSaved={load} />;
  }
  // Detail view
  const detailId = route.params.id;
  if (detailId) {
    return <ClaimDetail id={detailId} />;
  }

  const filtered = filter === "All" ? claims : claims.filter((c) => c.status === filter);
  const openClaims = claims.filter((c) => c.status === "Pending" || c.status === "UnderReview");
  const approvedClaims = claims.filter((c) => c.status === "Approved" || c.status === "Paid");
  const paidClaims = claims.filter((c) => c.status === "Paid");
  const totalReceived = paidClaims.reduce((sum, c) => sum + (c.approvedAmount ?? 0), 0);
  const filterLabel = filter === "All" ? "claims" : `${filter === "UnderReview" ? "under review" : filter.toLowerCase()} claims`;

  return (
    <div>
      <FarmerPageHeader
        title="My claims"
        subtitle="Track every claim from submission to payout."
        actions={
          <Button
            onClick={() => navigate("/dashboard/claims/new")}
            className={primaryButton}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> File new claim
          </Button>
        }
      />

      {!loading && claims.length > 0 && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            dark
            label="Total claims"
            value={claims.length}
            note={
              openClaims.length
                ? `${openClaims.length} awaiting review`
                : "Nothing awaiting review"
            }
            icon={ClipboardList}
          />
          <StatCard
            label="Awaiting review"
            value={openClaims.length}
            note="Pending or under review"
            icon={Clock}
          />
          <StatCard
            label="Approved"
            value={approvedClaims.length}
            note={`${paidClaims.length} paid out`}
            icon={CheckCircle2}
          />
          <StatCard
            label="Total received"
            value={formatINR(totalReceived)}
            note={`${paidClaims.length} paid claim${paidClaims.length === 1 ? "" : "s"}`}
            icon={IndianRupee}
          />
        </div>
      )}

      {/* Filter tabs */}
      <div className="mb-5 overflow-x-auto pb-1">
        <SegmentedControl
          aria-label="Filter claims by status"
          value={filter}
          onValueChange={(v) => v && setFilter(v)}
          className="relative isolate inline-flex min-w-max rounded-full bg-black/[0.045] p-1"
        >
          <SegmentedControlIndicator className="fc-seg-indicator" />
          {claimFilters.map((s) => (
            <SegmentedControlItem
              key={s}
              value={s}
              className="relative z-10 cursor-pointer select-none whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-black/55 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600/50 data-checked:text-white"
            >
              {s === "UnderReview" ? "Under Review" : s}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[1.4rem]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        filter === "All" && claims.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No claims yet"
            description="When disaster strikes, file your first claim in minutes."
            action={
              <Button
                onClick={() => navigate("/dashboard/claims/new")}
                className={primaryButton}
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> File your first claim
              </Button>
            }
          />
        ) : (
          <div className="rounded-[1.4rem] bg-white px-6 py-12 text-center ring-1 ring-black/[0.05]">
            <p className="font-serif text-base font-semibold">No {filterLabel}</p>
            <p className="mt-1 text-sm text-black/45">Try another status filter.</p>
          </div>
        )
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Card
              key={c.id}
              role="button"
              tabIndex={0}
              aria-label={`Open ${incidentLabel(c.incidentType)} claim for ${c.farmName}`}
              className="cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50"
              onClick={() => navigate(`/dashboard/claims/${c.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(`/dashboard/claims/${c.id}`);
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
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Filed {formatRelative(c.createdAt)}
                    </span>
                    <span>Incident on {formatDate(c.incidentDate)}</span>
                  </div>
                </div>
                {c.approvedAmount && (
                  <div className="shrink-0 text-right">
                    <div className="text-xs text-black/45">Payout</div>
                    <div className="font-semibold text-emerald-700">
                      {formatINR(c.approvedAmount)}
                    </div>
                  </div>
                )}
                <ChevronRight className="h-4 w-4 shrink-0 text-black/25" aria-hidden="true" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function NewClaimForm({ onSaved }: { onSaved: () => void }) {
  const navigate = useApp((s) => s.navigate);
  const [farms, setFarms] = useState<FarmResponseDto[]>([]);
  const [policies, setPolicies] = useState<PolicyResponseDto[]>([]);
  const [farmId, setFarmId] = useState("");
  const [policyId, setPolicyId] = useState("");
  const [incidentType, setIncidentType] = useState<IncidentType>("Flood");
  const [incidentDate, setIncidentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [damageDescription, setDamageDescription] = useState("");
  const [images, setImages] = useState<{ url: string; file: File }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([farmsApi.list(), policiesApi.list()]).then(([f, p]) => {
      setFarms(f);
      setPolicies(p.filter((pol) => pol.status === "Active"));
    });
  }, []);

  const availablePolicies = policies.filter((p) => p.farmId === farmId);
  const selectedFarm = farms.find((f) => f.id === farmId);
  const hasCoordinates = selectedFarm && typeof selectedFarm.latitude === "number" && typeof selectedFarm.longitude === "number";

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).slice(0, 10).forEach((file) => {
      const url = URL.createObjectURL(file);
      setImages((prev) => [...prev, { url, file }]);
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const claim = await claimsApi.create({
        policyId,
        farmId,
        incidentType,
        incidentDate: new Date(incidentDate).toISOString(),
        description: description || null,
        damageDescription: damageDescription || null,
      });
      // Batch upload all images in a single request
      if (images.length > 0) {
        try {
          await claimsApi.uploadImages(claim.id, images.map((img) => img.file));
        } catch (err) {
          toast.error(`Images failed to upload: ${err instanceof Error ? err.message : "Upload error"}. Claim was created without photos.`);
        }
      }
      toast.success("Claim submitted! AI assessment in progress.");
      navigate(`/dashboard/claims/${claim.id}`);
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/dashboard/claims")}
        className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to claims
      </Button>
      <FarmerPageHeader
        title="File a new claim"
        subtitle="Tell us what happened. Our AI will verify damage using satellite + weather data."
      />

        <form onSubmit={onSubmit} className="space-y-5">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading
                icon={ClipboardList}
                title="Incident details"
                subtitle="What happened and where"
              />
              <div className="mt-5 space-y-4">
              {!hasCoordinates && farmId && (
                <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200/70">
                  <span className="font-semibold">Note: </span>
                  This farm has no coordinates. Weather and satellite verification will be unavailable.
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto text-amber-800"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate("/dashboard/farms");
                    }}
                  >
                    Add coordinates
                  </Button>
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Farm</Label>
                <Select value={farmId} onValueChange={(v) => { setFarmId(v); setPolicyId(""); }} required>
                  <SelectTrigger><SelectValue placeholder="Select farm" /></SelectTrigger>
                  <SelectContent>
                    {farms.map((f) => (
                      <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Policy</Label>
                <Select value={policyId} onValueChange={setPolicyId} required disabled={!farmId}>
                  <SelectTrigger><SelectValue placeholder={farmId ? "Select policy" : "Select farm first"} /></SelectTrigger>
                  <SelectContent>
                    {availablePolicies.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.policyNumber} · {p.cropType}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Incident type</Label>
                <div className="grid grid-cols-3 gap-2">
                  {incidentTypes.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setIncidentType(t.value)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50",
                        incidentType === t.value
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-[0_8px_18px_-14px_rgba(12,80,56,0.6)]"
                          : "border-black/[0.07] bg-white text-foreground/75 hover:bg-black/[0.03]"
                      )}
                    >
                      <IncidentIcon type={t.value} className="h-5 w-5" />
                      <span className="text-[11px] font-medium">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Incident date</Label>
                <Input
                  id="date"
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  required
                  max={new Date().toISOString().slice(0, 10)}
                />
              </div>
            </div>
              </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={FileText}
              title="Description"
              subtitle="Tell the story in your own words"
            />
            <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="desc">What happened?</Label>
              <Textarea
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Heavy monsoon rains caused waterlogging across 4 hectares..."
              />
              <div className="text-xs text-black/40 text-right">
                {description.length}/1000
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="damage">Damage description</Label>
              <Textarea
                id="damage"
                value={damageDescription}
                onChange={(e) => setDamageDescription(e.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Approximately 35% of the standing crop submerged for 48 hours..."
              />
              <div className="text-xs text-black/40 text-right">
                {damageDescription.length}/2000
              </div>
            </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={Camera}
              title="Upload photos"
              subtitle="Up to 10 photos of the damage. Our AI vision model will analyse them."
              action={
                <span className="text-xs text-black/45">{images.length}/10 photos</span>
              }
            />
            <div className="mt-5 space-y-4">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {images.map((img, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-2xl group">
                  <img src={img.url} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 h-6 w-6 rounded-full bg-rose-600 text-white grid place-items-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {images.length < 10 && (
                <label className="aspect-square cursor-pointer grid place-items-center rounded-2xl border-2 border-dashed border-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-50">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                  <Upload className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                </label>
              )}
            </div>
            {images.length === 0 && (
              <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-800 ring-1 ring-amber-200/70">
                No photos added — you can still submit, but AI damage assessment will be unavailable until photos are uploaded.
              </p>
            )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/dashboard/claims")}
            className="h-11 px-5"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !farmId || !policyId || !hasCoordinates}
            className={primaryButton}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {saving ? "Submitting…" : "Submit claim"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function ClaimDetail({ id }: { id: string }) {
  const navigate = useApp((s) => s.navigate);
  const [claim, setClaim] = useState<ClaimResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    claimsApi
      .get(id)
      .then(setClaim)
      .finally(() => setLoading(false));
  }, [id]);

  // Poll for AI analysis result while it's pending
  const hasImages = (claim?.images ?? []).length > 0;
  const aiPending = claim && !claim.aiAnalysisResult && hasImages
    && (claim.status === "Pending" || claim.status === "UnderReview");

  useEffect(() => {
    if (!aiPending) return;
    const interval = setInterval(() => {
      claimsApi.get(id).then(setClaim);
    }, 10000);
    return () => clearInterval(interval);
  }, [aiPending, id]);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await claimsApi.delete(id);
      toast.success("Claim deleted");
      navigate("/dashboard/claims");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
      setDeleting(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!claim) return;
    setBusy(true);
    try {
      await claimsApi.deleteImage(claim.id, imageId);
      setClaim({ ...claim, images: claim.images?.filter((i) => i.id !== imageId) ?? null });
      toast.success("Image removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove image");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || !claim) return;
    setUploading(true);
    const fileArray = Array.from(files);
    try {
      await claimsApi.uploadImages(claim.id, fileArray);
      const updated = await claimsApi.get(claim.id);
      setClaim(updated);
      toast.success(`${fileArray.length} image(s) uploaded`);
    } catch (err) {
      toast.error(`Upload failed: ${err instanceof Error ? err.message : "Error"}`);
    }
    setUploading(false);
  };

  if (loading)
    return (
      <div>
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  if (!claim) return <div>Claim not found.</div>;

  const canEdit = claim.status === "Pending";
  const canDelete = claim.status === "Pending";

  return (
    <div className="max-w-4xl mx-auto">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/dashboard/claims")}
        className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to claims
      </Button>

      <FarmerPageHeader
        title={`Claim — ${incidentLabel(claim.incidentType)}`}
        subtitle={`${claim.farmName} · Filed ${formatDate(claim.createdAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={claim.status} />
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
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading
                icon={Camera}
                title="Damage photos"
                subtitle={`${(claim.images ?? []).length}/10 uploaded`}
              />
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(claim.images ?? []).map((img) => (
                  <motion.div
                    key={img.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="relative aspect-square overflow-hidden rounded-2xl bg-muted group"
                  >
                    <img
                      src={img.imageUrl}
                      alt="Damage"
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                    {canDelete && (
                      <button
                        onClick={() => handleDeleteImage(img.id)}
                        disabled={busy}
                        aria-label="Remove photo"
                        className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-rose-600/90 text-white grid place-items-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-rose-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </motion.div>
                ))}
                {canDelete && (claim.images ?? []).length < 10 && (
                  <label className="aspect-square cursor-pointer grid place-items-center rounded-2xl border-2 border-dashed border-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-50">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => {
                        handleUploadImages(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    {uploading ? (
                      <Loader2 className="h-6 w-6 text-emerald-600 animate-spin" />
                    ) : (
                      <Upload className="h-6 w-6 text-emerald-600" />
                    )}
                  </label>
                )}
              </div>
              {canDelete && (claim.images ?? []).length > 0 && (
                <p className="text-xs text-black/45 mt-3">
                  Click the dashed box to add more photos. Max 10 images per claim.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading icon={FileText} title="Description" subtitle="What you reported" />
              <div className="mt-4 space-y-4">
                <p className="text-foreground/85 leading-relaxed">
                  {claim.description ?? "No description provided."}
                </p>
                {claim.damageDescription && (
                  <div className="rounded-2xl bg-black/[0.025] px-4 py-3">
                    <div className={tileLabel}>Damage description</div>
                    <p className="mt-1.5 text-foreground/85 leading-relaxed">
                      {claim.damageDescription}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* AI Analysis — in progress */}
          {aiPending && (
            <Card className="border-emerald-100 bg-emerald-50/60">
              <CardContent className="p-5 sm:p-6 flex items-center gap-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-700 text-white">
                  <Brain className="h-[18px] w-[18px] animate-pulse" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-serif text-base font-semibold">AI analysis in progress</div>
                  <div className="text-xs text-black/45">
                    Gemini is analysing your damage photos. This usually takes 30-60 seconds.
                  </div>
                </div>
                <Loader2 className="h-5 w-5 text-emerald-600 animate-spin ml-auto shrink-0" />
              </CardContent>
            </Card>
          )}

          {/* AI Analysis — result */}
          {claim.aiAnalysisResult && (
            <Card className="border-emerald-100 bg-emerald-50/40">
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-700 text-white">
                    <Brain className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-serif text-base font-semibold">AI analysis result</div>
                    <div className="text-xs text-black/45">
                      Auto-generated · Reviewed by {claim.reviewedByName ?? "admin"}
                    </div>
                  </div>
                </div>
                {/* C6 FIX: Parse the JSON analysis result instead of showing fabricated stats */}
                <div>
                {(() => {
                  let parsed: any = null;
                  try {
                    // Try to extract JSON from the string (may have surrounding text)
                    const jsonStart = claim.aiAnalysisResult.indexOf("{");
                    const jsonEnd = claim.aiAnalysisResult.lastIndexOf("}");
                    if (jsonStart >= 0 && jsonEnd > jsonStart) {
                      parsed = JSON.parse(claim.aiAnalysisResult.substring(jsonStart, jsonEnd + 1));
                    }
                  } catch {
                    // Not JSON — show as plain text description
                  }
                  const damagePct = parsed?.damagePercentage;
                  const confidence = parsed?.confidence ?? null;
                  const description = parsed?.damageDescription ?? claim.aiAnalysisResult;
                  return (
                    <>
                      <p className="text-foreground/90 leading-relaxed">{description}</p>
                      <div className="grid grid-cols-3 gap-3 mt-4">
                        {damagePct != null && (
                          <AIStat
                            icon={Satellite}
                            label="Damage estimate"
                            value={`${Math.round(damagePct)}%`}
                          />
                        )}
                        {confidence && (
                          <AIStat
                            icon={CloudRain}
                            label="Confidence"
                            value={confidence}
                          />
                        )}
                        {claim.weatherSnapshot && (
                          <AIStat
                            icon={Brain}
                            label="Weather data"
                            value="Verified"
                          />
                        )}
                      </div>
                    </>
                  );
                })()}
                </div>
              </CardContent>
            </Card>
          )}

          {claim.weatherSnapshot && (
            <WeatherSnapshotCard json={claim.weatherSnapshot} />
          )}
          {!claim.weatherSnapshot && claim.weatherStatus === "FailedUnavailable" && (
            <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800/90 ring-1 ring-amber-200/70">
              <span className="font-medium">Weather verification unavailable</span>
              {claim.weatherErrorMessage ? ` — ${claim.weatherErrorMessage}` : ""}
            </div>
          )}
          {!claim.weatherSnapshot && claim.weatherStatus === "Pending" && (
            <div className="rounded-2xl bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-100">
              Weather verification in progress…
            </div>
          )}
          {!claim.aiAnalysisResult && claim.aiAnalysisStatus === "RequiresPhotos" && (
            <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800/90 ring-1 ring-amber-200/70">
              <span className="font-medium">AI damage assessment unavailable</span>
              <span> — upload damage photos to enable AI analysis.</span>
            </div>
          )}
          {!claim.aiAnalysisResult && claim.aiAnalysisStatus === "Pending" && (
            <div className="rounded-2xl bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-100">
              AI damage analysis in progress…
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading icon={Clock} title="Timeline" subtitle="Progress of this claim" />
              <div className="mt-4">
                <Timeline claim={claim} />
              </div>
            </CardContent>
          </Card>

          {claim.approvedAmount && (
            <Card className="fc-dark-card relative overflow-hidden border-0 bg-[#0c5038] text-white">
              <div
                className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-emerald-400/25 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="leaf-pattern pointer-events-none absolute inset-0 opacity-25"
                aria-hidden="true"
              />
              <CardContent className="relative p-6">
                <div className="text-xs font-medium text-emerald-100/75">
                  {claim.status === "Paid" ? "Amount paid" : "Amount approved"}
                </div>
                <div className="mt-2 font-serif text-3xl font-semibold">
                  {formatINR(claim.approvedAmount)}
                </div>
                {claim.paymentReference && (
                  <div className="mt-2 font-mono text-xs text-emerald-100/70">
                    Ref: {claim.paymentReference}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {claim.rejectionReason && (
            <Card className="border-rose-100 bg-rose-50">
              <CardContent className="p-5 sm:p-6">
                <div className="mb-1 font-serif text-base font-semibold text-rose-900">Claim rejected</div>
                <p className="text-sm text-rose-900/80">{claim.rejectionReason}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit claim</DialogTitle>
          </DialogHeader>
          <ClaimEditForm
            claim={claim}
            onSaved={(updated) => {
              setClaim(updated);
              setEditing(false);
              toast.success("Claim updated");
            }}
            onCancel={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this claim?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The claim and all its images will be permanently deleted.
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

function ClaimEditForm({
  claim,
  onSaved,
  onCancel,
}: {
  claim: ClaimResponseDto;
  onSaved: (c: ClaimResponseDto) => void;
  onCancel: () => void;
}) {
  const [incidentType, setIncidentType] = useState<IncidentType>(claim.incidentType);
  const [description, setDescription] = useState(claim.description ?? "");
  const [damageDescription, setDamageDescription] = useState(claim.damageDescription ?? "");
  const [incidentDate, setIncidentDate] = useState(claim.incidentDate.split("T")[0]);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await claimsApi.update(claim.id, {
        incidentType,
        description: description || null,
        damageDescription: damageDescription || null,
        incidentDate: new Date(incidentDate).toISOString(),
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
        <Label>Incident type</Label>
        <div className="grid grid-cols-3 gap-2">
          {incidentTypes.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setIncidentType(t.value)}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-2 text-sm transition-colors",
                incidentType === t.value
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-black/[0.07] bg-white hover:bg-black/[0.03]"
              )}
            >
              <IncidentIcon type={t.value} className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label>Incident date</Label>
        <Input
          type="date"
          value={incidentDate}
          onChange={(e) => setIncidentDate(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="What happened?"
        />
      </div>
      <div className="space-y-2">
        <Label>Damage description</Label>
        <Textarea
          value={damageDescription}
          onChange={(e) => setDamageDescription(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Describe the damage..."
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

interface WeatherData {
  date?: string;
  temperatureCelsius?: number;
  rainfallMm?: number;
  windSpeedKmh?: number;
  weatherCondition?: string;
  source?: string;
  error?: string;
  message?: string;
}

function getWeatherIcon(condition: string) {
  const c = condition.toLowerCase();
  if (c.includes("thunder") || c.includes("storm")) return CloudLightning;
  if (c.includes("drizzle")) return CloudDrizzle;
  if (c.includes("rain") || c.includes("shower")) return CloudRain;
  if (c.includes("snow") || c.includes("sleet") || c.includes("blizzard")) return CloudSnow;
  if (c.includes("cloud") || c.includes("overcast") || c.includes("fog") || c.includes("mist")) return Cloud;
  if (c.includes("clear") || c.includes("sunny")) return Sun;
  return Cloud;
}

export function WeatherSnapshotCard({ json }: { json: string }) {
  let data: WeatherData = {};
  try {
    data = JSON.parse(json);
  } catch {
    return (
      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardHeading icon={CloudRain} title="Weather snapshot" subtitle="At time of incident" />
          <p className="mt-4 text-sm text-foreground/80 leading-relaxed whitespace-pre-line">{json}</p>
        </CardContent>
      </Card>
    );
  }

  // PROD: Show the stored reason instead of a bare "— / Unknown" card when the
  // snapshot is actually an error object (e.g. farm had no coordinates at claim time).
  if (data.error) {
    return (
      <Card className="border-amber-100 bg-amber-50/60">
        <CardContent className="p-5 sm:p-6">
          <CardHeading icon={CloudRain} title="Weather snapshot" subtitle="At time of incident" />
          <p className="mt-3 text-sm text-amber-800/90 leading-relaxed">
            {data.message || "Weather data is unavailable for this claim."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const condition = data.weatherCondition ?? "Unknown";
  const weatherIcon = createElement(getWeatherIcon(condition), {
    className: "h-[18px] w-[18px]",
    "aria-hidden": true,
  });

  return (
    <Card className="fc-dark-card relative overflow-hidden border-0 bg-[#0c5038] text-white shadow-[0_20px_40px_-24px_rgba(12,80,56,0.85)]">
      <div
        className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-emerald-400/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="leaf-pattern pointer-events-none absolute inset-0 opacity-25"
        aria-hidden="true"
      />
      <CardContent className="relative p-5 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15">
              {weatherIcon}
            </span>
            <div>
              <div className="font-serif text-base font-semibold">Weather snapshot</div>
              <div className="mt-0.5 text-xs text-emerald-100/70">At time of incident</div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-serif text-2xl font-semibold tabular-nums">
              {data.temperatureCelsius != null ? `${data.temperatureCelsius.toFixed(1)}°` : "—"}
            </div>
            <div className="text-xs font-medium capitalize text-emerald-200">{condition}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
            <div className="flex items-center gap-1.5 text-emerald-100/70">
              <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[10px] font-medium uppercase tracking-[0.12em]">Temp</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold tabular-nums">
              {data.temperatureCelsius != null ? `${data.temperatureCelsius.toFixed(1)}°C` : "—"}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
            <div className="flex items-center gap-1.5 text-emerald-100/70">
              <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[10px] font-medium uppercase tracking-[0.12em]">Rain</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold tabular-nums">
              {data.rainfallMm != null ? `${data.rainfallMm.toFixed(1)} mm` : "—"}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
            <div className="flex items-center gap-1.5 text-emerald-100/70">
              <Wind className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[10px] font-medium uppercase tracking-[0.12em]">Wind</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold tabular-nums">
              {data.windSpeedKmh != null ? `${data.windSpeedKmh.toFixed(1)} km/h` : "—"}
            </div>
          </div>
        </div>

        {data.date && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-emerald-100/70">
            <span>{new Date(data.date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" })}</span>
            {data.source && <span className="font-mono opacity-70">{data.source}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AIStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-emerald-100">
      <Icon className="h-4 w-4 text-emerald-700 mb-1.5" aria-hidden="true" />
      <div className={tileLabel}>
        {label}
      </div>
      <div className="mt-0.5 font-semibold text-sm">{value}</div>
    </div>
  );
}

function Timeline({ claim }: { claim: ClaimResponseDto }) {
  const [entries, setEntries] = useState<ClaimTimelineEntryDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    claimsApi
      .getTimeline(claim.id)
      .then(setEntries)
      .catch(() => {
        // Fallback to basic timeline if API fails
        setEntries([]);
      })
      .finally(() => setLoading(false));
  }, [claim.id]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-2.5 w-2.5 rounded-full" />
            <div className="space-y-1 flex-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Build timeline events from API entries or fallback to basic timeline
  const events = entries.length > 0
    ? entries.map((entry) => ({
        label: formatTimelineAction(entry.action),
        description: entry.description,
        date: entry.timestamp,
        done: true,
        isReject: entry.action.toLowerCase().includes("reject"),
      }))
    : [
        {
          label: "Claim submitted",
          date: claim.createdAt,
          done: true,
        },
        {
          label: "Under review",
          date: claim.reviewedAt ?? null,
          done: ["UnderReview", "Approved", "Rejected", "Paid"].includes(claim.status),
        },
        {
          label:
            claim.status === "Rejected"
              ? `Rejected${claim.rejectionReason ? `: ${claim.rejectionReason}` : ""}`
              : "Approved",
          date: claim.reviewedAt ?? null,
          done: ["Approved", "Rejected", "Paid"].includes(claim.status),
          isReject: claim.status === "Rejected",
        },
        {
          label: "Payment disbursed",
          date: claim.paidAt ?? null,
          done: claim.status === "Paid",
        },
      ];

  return (
    <div className="space-y-4">
      {events.map((e, i) => (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "h-2.5 w-2.5 rounded-full ring-4",
                e.done
                  ? e.isReject
                    ? "bg-rose-500 ring-rose-100"
                    : "bg-emerald-500 ring-emerald-100"
                  : "bg-muted-foreground/30 ring-muted"
              )}
            />
            {i < events.length - 1 && (
              <div className={cn("w-px flex-1 mt-1", e.done ? "bg-emerald-200" : "bg-muted")} />
            )}
          </div>
          <div className="pb-1">
            <div
              className={cn(
                "text-sm font-medium",
                e.done && !e.isReject && "text-foreground",
                e.isReject && "text-rose-700",
                !e.done && "text-muted-foreground"
              )}
            >
              {e.label}
            </div>
            {e.description && (
              <div className="text-xs text-muted-foreground mt-0.5">{e.description}</div>
            )}
            {e.date && (
              <div className="text-xs text-muted-foreground mt-0.5">
                {formatDate(e.date, { dateStyle: "medium", timeStyle: "short" } as Intl.DateTimeFormatOptions)}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTimelineAction(action: string): string {
  const actionMap: Record<string, string> = {
    "ClaimSubmitted": "Claim submitted",
    "ClaimCreated": "Claim submitted",
    "ClaimReviewed": "Under review",
    "ClaimApproved": "Approved",
    "ClaimRejected": "Rejected",
    "ClaimPaid": "Payment disbursed",
    "ClaimDeleted": "Claim deleted",
    "ImageUploaded": "Evidence uploaded",
    "ImageDeleted": "Evidence removed",
  };
  return actionMap[action] ?? action.replace(/([A-Z])/g, " $1").trim();
}
