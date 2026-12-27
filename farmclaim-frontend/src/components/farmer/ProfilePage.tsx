"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { farmerApi, authApi } from "@/lib/api";
import type { FarmerProfileDto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Mail, Phone, User, Calendar, Save, Loader2, Shield, Leaf, Pencil } from "lucide-react";
import { cn, formatDate, initials } from "@/lib/utils";
import {
  CardHeading,
  FarmerPageHeader,
  primaryButton,
  softButton,
} from "@/components/farmer/farmer-ui";
import { toast } from "sonner";

export function ProfilePage() {
  const user = useApp((s) => s.user);
  const setUser = useApp((s) => s.setUser);
  const [profile, setProfile] = useState<FarmerProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  // M22 FIX: Track whether user has made changes — disable Save until something is different
  const isDirty = profile !== null && (
    firstName !== (profile.firstName ?? "") ||
    lastName !== (profile.lastName ?? "") ||
    phone !== (profile.phoneNumber ?? "")
  );

  // Email change state
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailStep, setEmailStep] = useState<"form" | "otp">("form");
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [changeToken, setChangeToken] = useState("");

  useEffect(() => {
    farmerApi
      .me()
      .then((p) => {
        setProfile(p);
        setFirstName(p.firstName ?? "");
        setLastName(p.lastName ?? "");
        setPhone(p.phoneNumber ?? "");
      })
      .finally(() => setLoading(false));
  }, []);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await farmerApi.updateProfile({
        firstName,
        lastName,
        phoneNumber: phone,
      });
      setProfile(updated);
      if (user) {
        setUser({ ...user, firstName, lastName, phoneNumber: phone });
      }
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const onEmailChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !currentPassword) return;
    setEmailLoading(true);
    try {
      await authApi.changeEmail(newEmail, currentPassword);
      toast.success("Verification code sent to your new email");
      setEmailStep("otp");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to initiate email change");
    } finally {
      setEmailLoading(false);
    }
  };

  const onEmailChangeConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOtp || emailOtp.length !== 6) return;
    setEmailLoading(true);
    try {
      await authApi.confirmEmailChange(emailOtp, newEmail);
      toast.success("Email changed successfully");
      if (user) {
        setUser({ ...user, email: newEmail });
      }
      setProfile((p) => (p ? { ...p, email: newEmail } : p));
      setEmailDialogOpen(false);
      resetEmailDialog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setEmailLoading(false);
    }
  };

  const resetEmailDialog = () => {
    setEmailStep("form");
    setNewEmail("");
    setCurrentPassword("");
    setEmailOtp("");
    setChangeToken("");
  };

  const onEmailDialogClose = (open: boolean) => {
    setEmailDialogOpen(open);
    if (!open) resetEmailDialog();
  };

  if (loading) return <Skeleton className="h-96 rounded-[1.4rem]" />;

  return (
    <div>
      <FarmerPageHeader
        title="Profile"
        subtitle="Manage your personal information and account details."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Profile summary */}
        <Card>
          <CardContent className="p-5 text-center sm:p-6">
            <div className="relative inline-block">
              <Avatar className="h-24 w-24 bg-emerald-700 text-white ring-4 ring-emerald-50">
                <AvatarFallback className="bg-transparent font-serif text-3xl text-white">
                  {initials(profile?.firstName, profile?.lastName)}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-emerald-50 text-emerald-700">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <h2 className="mt-4 font-serif text-xl font-semibold">
              {profile?.firstName} {profile?.lastName}
            </h2>
            <p className="text-sm text-black/45">{profile?.email}</p>
            <Badge className="mt-3 border-0 bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
              <Leaf className="h-3 w-3 mr-1" aria-hidden="true" />
              {profile?.role}
            </Badge>

            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-black/[0.05] pt-5">
              <div className="rounded-2xl bg-black/[0.03] px-2 py-3">
                <div className="text-xl font-semibold leading-none">{profile?.totalFarms ?? 0}</div>
                <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">Farms</div>
              </div>
              <div className="rounded-2xl bg-black/[0.03] px-2 py-3">
                <div className="text-xl font-semibold leading-none">{profile?.totalPolicies ?? 0}</div>
                <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">Policies</div>
              </div>
              <div className="rounded-2xl bg-black/[0.03] px-2 py-3">
                <div className="text-xl font-semibold leading-none">{profile?.totalClaims ?? 0}</div>
                <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-black/40">Claims</div>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-black/[0.05] pt-5 text-left text-sm text-black/55">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Joined {formatDate(profile?.createdAt)}
              </div>
              {profile?.lastLoginAt && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Last login {formatDate(profile.lastLoginAt)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Edit form */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5 sm:p-6">
            <CardHeading
              icon={User}
              title="Edit details"
              subtitle="Keep your contact information up to date"
            />
            <form onSubmit={onSave} className="mt-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black/35" aria-hidden="true" />
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black/35" aria-hidden="true" />
                    <Input
                      id="email"
                      value={profile?.email ?? ""}
                      disabled
                      className="pl-9 bg-muted"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEmailDialogOpen(true)}
                    className={cn(softButton, "h-9 shrink-0 px-4 text-xs")}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Change
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black/35" aria-hidden="true" />
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-9"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
              <div className="flex justify-end border-t border-black/[0.05] pt-4">
                <Button
                  type="submit"
                  disabled={saving || !isDirty}
                  className={primaryButton}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Change Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={onEmailDialogClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {emailStep === "form" ? "Change email address" : "Verify new email"}
            </DialogTitle>
          </DialogHeader>

          {emailStep === "form" ? (
            <form onSubmit={onEmailChangeRequest} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newEmail">New email address</Label>
                <Input
                  id="newEmail"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onEmailDialogClose(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={emailLoading || !newEmail || !currentPassword}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  {emailLoading && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                  Send verification code
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <form onSubmit={onEmailChangeConfirm} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                A 6-digit code was sent to <span className="font-medium text-foreground">{newEmail}</span>.
                Enter it below to confirm.
              </p>
              <div className="space-y-2">
                <Label htmlFor="emailOtp">Verification code</Label>
                <Input
                  id="emailOtp"
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  required
                  autoFocus
                  inputMode="numeric"
                  className="h-12 text-center text-2xl tracking-[0.5em] font-mono"
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEmailStep("form");
                    setEmailOtp("");
                  }}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={emailLoading || emailOtp.length !== 6}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  {emailLoading && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                  Confirm change
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
