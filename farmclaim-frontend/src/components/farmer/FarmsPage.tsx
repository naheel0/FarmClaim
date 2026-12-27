"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useApp } from "@/lib/store";
import { farmsApi } from "@/lib/api";
import type { FarmResponseDto, CreateFarmRequestDto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  MapPin,
  ArrowLeft,
  ArrowUpRight,
  FileText,
  ClipboardList,
  Edit2,
  Trash2,
  Sprout,
  Loader2,
  Tractor,
  ShieldCheck,
  Layers,
  Sparkles,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import {
  CardHeading,
  EmptyState,
  FarmerPageHeader,
  StatCard,
  primaryButton,
  protectedPill,
  softButton,
  tileLabel,
  tileSurface,
  uncoveredPill,
} from "@/components/farmer/farmer-ui";
import { roundHa } from "@/components/farmer/overview-extras";
import { toast } from "sonner";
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

// Leaflet must not run during SSR — load the picker client-only.
const MapPicker = dynamic(
  () => import("@/components/shared/MapPicker").then((m) => m.MapPicker),
  { ssr: false, loading: () => (
    <div className="h-80 rounded-xl bg-muted animate-pulse grid place-items-center text-sm text-muted-foreground">
      Loading map…
    </div>
  ) }
);

export function FarmsPage() {
  const navigate = useApp((s) => s.navigate);
  const route = useApp((s) => s.route);
  const [farms, setFarms] = useState<FarmResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FarmResponseDto | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<FarmResponseDto | null>(null);

  const load = () => {
    setLoading(true);
    farmsApi.list().then(setFarms).finally(() => setLoading(false));
  };
  useEffect(() => {
    farmsApi.list().then(setFarms).finally(() => setLoading(false));
  }, []);

  const detailId = route.params.id;
  if (detailId) {
    return <FarmDetail id={detailId} />;
  }

  const totalHectares = farms.reduce((sum, f) => sum + (f.areaInHectares ?? 0), 0);
  const coveredFarms = farms.filter((f) => (f.policiesCount ?? 0) > 0).length;
  const totalPolicies = farms.reduce((sum, f) => sum + (f.policiesCount ?? 0), 0);
  const totalClaims = farms.reduce((sum, f) => sum + (f.claimsCount ?? 0), 0);

  return (
    <div>
      <FarmerPageHeader
        title="My farms"
        subtitle="Manage your registered farm plots and their details."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className={primaryButton}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add farm
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Register a new farm</DialogTitle>
              </DialogHeader>
              <FarmForm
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
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-[1.4rem]" />
            ))}
          </div>
        </>
      ) : farms.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No farms registered yet"
          description="Add your first farm plot to start buying crop insurance and filing claims."
          action={
            <Button onClick={() => setCreateOpen(true)} className={primaryButton}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Register your first farm
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              dark
              label="Total farms"
              value={farms.length}
              note={
                totalHectares > 0
                  ? `${roundHa(totalHectares)} ha under management`
                  : "Add your first farm"
              }
              icon={Tractor}
            />
            <StatCard
              label="Covered farms"
              value={`${coveredFarms}/${farms.length}`}
              note={coveredFarms === farms.length ? "Every farm has cover" : "Add cover to the rest"}
              icon={ShieldCheck}
            />
            <StatCard label="Policies" value={totalPolicies} note="Across all your farms" icon={FileText} />
            <StatCard label="Claims" value={totalClaims} note="Filed across your farms" icon={ClipboardList} />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {farms.map((farm) => {
              const covered = (farm.policiesCount ?? 0) > 0;
              return (
                <Card
                  key={farm.id}
                  className="group overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,60,40,0.35)]"
                >
                  <div className="relative h-32 overflow-hidden bg-emerald-100">
                    <img
                      src={`https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=600&q=80&sat=-30`}
                      alt="Farm"
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/10 to-transparent" />
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      {!farm.isActive && (
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                          Inactive
                        </span>
                      )}
                      <span className={cn("shadow-sm", covered ? protectedPill : uncoveredPill)}>
                        {covered ? "Protected" : "Not covered"}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <div className="flex items-center gap-1.5 text-xs text-white/80">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {farm.address ?? "No address"}
                      </div>
                      <div className="mt-0.5 font-serif text-lg font-semibold">{farm.name}</div>
                    </div>
                  </div>
                  <CardContent className="p-5">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-2xl bg-black/[0.03] px-2 py-3 text-center">
                        <div className="text-lg font-semibold leading-none text-foreground">
                          {roundHa(farm.areaInHectares ?? 0)}
                        </div>
                        <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">
                          Hectares
                        </div>
                      </div>
                      <div className="rounded-2xl bg-black/[0.03] px-2 py-3 text-center">
                        <div className="text-lg font-semibold leading-none text-emerald-700">
                          {farm.policiesCount}
                        </div>
                        <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">
                          Policies
                        </div>
                      </div>
                      <div className="rounded-2xl bg-black/[0.03] px-2 py-3 text-center">
                        <div className="text-lg font-semibold leading-none text-amber-700">
                          {farm.claimsCount}
                        </div>
                        <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">
                          Claims
                        </div>
                      </div>
                    </div>
                    {typeof farm.latitude === "number" && typeof farm.longitude === "number" && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${farm.latitude}&mlon=${farm.longitude}#map=15/${farm.latitude}/${farm.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 flex items-center justify-center gap-1 text-xs text-emerald-700 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span className="font-mono text-[11px]">
                          {farm.latitude.toFixed(4)}°, {farm.longitude.toFixed(4)}°
                        </span>
                      </a>
                    )}
                    <div className="mt-2 text-center text-xs text-black/45">
                      Registered {formatDate(farm.createdAt)}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing(farm)}
                        className={cn(softButton, "h-9 flex-1 text-xs")}
                      >
                        <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleting(farm)}
                        aria-label={`Delete ${farm.name ?? "farm"}`}
                        className="h-9 w-9 rounded-full border-black/10 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit farm</DialogTitle>
          </DialogHeader>
          {editing && (
            <FarmForm
              initial={editing}
              onSaved={() => {
                setEditing(null);
                load();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this farm?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleting?.name}&rdquo; and remove it from all
              future policy and claim options. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleting) return;
                await farmsApi.delete(deleting.id);
                toast.success("Farm deleted");
                setDeleting(null);
                load();
              }}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete farm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function FarmForm({
  initial,
  onSaved,
}: {
  initial?: FarmResponseDto;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [area, setArea] = useState(initial?.areaInHectares?.toString() ?? "1");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [lat, setLat] = useState<number | null>(
    typeof initial?.latitude === "number" ? initial.latitude : null
  );
  const [lng, setLng] = useState<number | null>(
    typeof initial?.longitude === "number" ? initial.longitude : null
  );
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const dto: CreateFarmRequestDto = {
        name,
        areaInHectares: parseFloat(area) || 1,
        address: address || null,
        latitude: lat,
        longitude: lng,
      };
      if (initial) {
        await farmsApi.update(initial.id, dto);
        toast.success("Farm updated");
      } else {
        await farmsApi.create(dto);
        toast.success("Farm registered");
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
      <div className="space-y-2">
        <Label htmlFor="name">Farm name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={200}
          placeholder="Greenfield Acres"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="area">Area (hectares)</Label>
          <Input
            id="area"
            type="number"
            step="0.01"
            min="0.01"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Address (optional)</Label>
          <Input
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            maxLength={500}
            placeholder="Plot 14, Krishna District, AP"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-emerald-700" />
          Geo-tag this farm on the map
        </Label>
        <p className="text-xs text-muted-foreground -mt-1">
          Click the map to drop a pin, search a place, or use your location.
          Co-ordinates power satellite-based damage detection during claims.
        </p>
        <MapPicker
          latitude={lat}
          longitude={lng}
          onChange={(lla, lnga) => {
            setLat(lla);
            setLng(lnga);
          }}
          onAddressResolved={(a) => {
            // Only auto-fill address if user hasn't typed one yet
            if (!address.trim()) setAddress(a);
          }}
        />
      </div>

      <DialogFooter>
        <Button
          type="submit"
          disabled={saving}
          className="bg-emerald-700 hover:bg-emerald-800 text-white"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : initial ? "Save changes" : "Register farm"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function FarmDetail({ id }: { id: string }) {
  const navigate = useApp((s) => s.navigate);
  const [farm, setFarm] = useState<FarmResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    farmsApi.get(id).then(setFarm).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Skeleton className="h-96 rounded-xl" />;
  if (!farm) return <div>Farm not found.</div>;

  const hasCoords =
    typeof farm.latitude === "number" && typeof farm.longitude === "number";

  return (
    <div className="mx-auto max-w-4xl">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/dashboard/farms")}
        className="-ml-2 mb-4 h-9 gap-1.5 rounded-full px-3 text-xs text-black/55 hover:bg-black/[0.04] hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to farms
      </Button>
      <FarmerPageHeader
        title={farm.name ?? "Farm details"}
        subtitle={farm.address ?? "No address"}
        actions={
          !farm.isActive ? (
            <span className="inline-flex h-8 items-center rounded-full bg-stone-100 px-3 text-xs font-medium text-stone-700">
              Inactive
            </span>
          ) : undefined
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {hasCoords && (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <CardHeading
                  icon={MapPin}
                  title="Location"
                  subtitle="Coordinates power satellite and weather checks during claims."
                />
                <div className="mt-4 aspect-video overflow-hidden rounded-2xl bg-muted">
                  <iframe
                    title="Farm location"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${farm.longitude! - 0.01}%2C${farm.latitude! - 0.01}%2C${farm.longitude! + 0.01}%2C${farm.latitude! + 0.01}&layer=mapnik&marker=${farm.latitude}%2C${farm.longitude}`}
                    className="h-full w-full"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-foreground/70">
                  <MapPin className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span className="font-mono text-xs">
                    {farm.latitude!.toFixed(5)}°, {farm.longitude!.toFixed(5)}°
                  </span>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${farm.latitude}&mlon=${farm.longitude}#map=15/${farm.latitude}/${farm.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    Open in OSM <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading
                icon={Sprout}
                title="Farm details"
                subtitle="Registered plot information"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { label: "Name", value: farm.name ?? "—" },
                  { label: "Area", value: `${roundHa(farm.areaInHectares ?? 0)} hectares` },
                  { label: "Address", value: farm.address ?? "—" },
                  { label: "Registered", value: formatDate(farm.createdAt) },
                  { label: "Policies", value: `${farm.policiesCount}` },
                  { label: "Claims", value: `${farm.claimsCount}` },
                ].map((item) => (
                  <div key={item.label} className={tileSurface}>
                    <div className={tileLabel}>{item.label}</div>
                    <div className="mt-1 text-sm font-medium">{item.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardHeading icon={Sparkles} title="Quick actions" subtitle="Cover this farm" />
              <div className="mt-4 space-y-2">
                <Button
                  className="w-full justify-start gap-2"
                  onClick={() => navigate("/dashboard/policies/new")}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" /> Buy policy for this farm
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => navigate("/dashboard/claims/new")}
                >
                  <ClipboardList className="h-4 w-4" aria-hidden="true" /> File a claim
                </Button>
              </div>
            </CardContent>
          </Card>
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
              <div className="text-xs font-medium text-emerald-100/75">Total area</div>
              <div className="mt-2 font-serif text-3xl font-semibold">
                {roundHa(farm.areaInHectares ?? 0)} ha
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-100/75">
                <Layers className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                {farm.isActive ? "Actively cultivated" : "Currently inactive"}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
