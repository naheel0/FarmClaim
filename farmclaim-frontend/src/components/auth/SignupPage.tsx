"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";
import { authApi } from "@/lib/api";
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "./LoginPage";

const spring = { type: "spring" as const, stiffness: 300, damping: 25 };

/* ─── Input Field (label above) ─── */
function InputField({
  id,
  type = "text",
  label,
  placeholder,
  value,
  onChange,
  required,
  autoComplete,
  className = "",
  rightIcon,
  onRightIconClick,
}: {
  id: string;
  type?: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  autoComplete?: string;
  className?: string;
  rightIcon?: React.ReactNode;
  onRightIconClick?: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-foreground/70">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`w-full h-11 px-4 rounded-xl bg-[#f0f5f1] border border-emerald-900/8 text-foreground text-sm placeholder:text-muted-foreground/50 outline-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 ${rightIcon ? "pr-11" : ""} ${className}`}
        />
        {rightIcon && (
          <button
            type="button"
            onClick={onRightIconClick}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            tabIndex={-1}
          >
            {rightIcon}
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Password Strength Bar ─── */
function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "6+ characters", ok: password.length >= 6 },
    { label: "Mixed case", ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: "Number", ok: /\d/.test(password) },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const pct = (passed / checks.length) * 100;
  const barColor =
    passed === 0
      ? "bg-border"
      : passed === 1
      ? "bg-rose-500"
      : passed === 2
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-2">
      <div className="h-1.5 rounded-full bg-border/40 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className={`h-full rounded-full ${barColor} transition-colors duration-300`}
        />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {checks.map((c) => (
          <motion.div
            key={c.label}
            animate={c.ok ? { scale: [1, 1.15, 1] } : { scale: 1 }}
            transition={{ type: "tween", duration: 0.3, ease: "easeInOut" }}
            className={`flex items-center gap-1 text-xs transition-colors duration-200 ${
              c.ok ? "text-emerald-600" : "text-muted-foreground"
            }`}
          >
            {c.ok ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <span className="h-3 w-3 rounded-full border border-current" />
            )}
            {c.label}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─── Custom Checkbox ─── */
function AnimCheckbox({
  id,
  checked,
  onCheckedChange,
  label,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: React.ReactNode;
}) {
  return (
    <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer group">
      <div className="relative mt-0.5">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheckedChange(e.target.checked)}
          className="sr-only"
        />
        <motion.div
          animate={checked ? { scale: [1, 1.2, 1] } : { scale: 1 }}
          transition={{ type: "tween", duration: 0.3, ease: "easeInOut" }}
          className={`h-[18px] w-[18px] rounded-md border-2 flex items-center justify-center transition-colors duration-200 ${
            checked
              ? "bg-emerald-600 border-emerald-600"
              : "border-border/60 group-hover:border-emerald-400"
          }`}
        >
          {checked && (
            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
              <path
                d="M1 4L3.5 6.5L9 1"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="check-draw"
              />
            </svg>
          )}
        </motion.div>
      </div>
      <span className="text-sm text-muted-foreground font-normal leading-relaxed">
        {label}
      </span>
    </label>
  );
}

export function SignupPage() {
  const navigate = useApp((s) => s.navigate);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (!agree) {
      setError("Please accept the terms to continue");
      return;
    }
    setLoading(true);
    try {
      await authApi.register({
        email,
        password,
        firstName,
        lastName,
        phoneNumber: phone || null,
      });
      toast.success("Account created! Check your email for the OTP.");
      navigate(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign up failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Sign up free. No paperwork, no agent visit, cancel anytime."
      footerText="Already have an account?"
      footerLink="/login"
      footerLabel="Sign in"
    >
      <form onSubmit={onSubmit} className="space-y-3.5">
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={spring}
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 text-rose-700 text-sm border border-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>{error}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-2 gap-3 stagger-fade" style={{ animationDelay: "0.3s" }}>
          <InputField
            id="firstName"
            label="First name"
            placeholder="Enter first name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
          <InputField
            id="lastName"
            label="Last name"
            placeholder="Enter last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.38s" }}>
          <InputField
            id="email"
            type="email"
            label="Email address"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.46s" }}>
          <InputField
            id="phone"
            type="tel"
            label="Phone number (optional)"
            placeholder="Enter phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.54s" }}>
          <InputField
            id="password"
            type={showPwd ? "text" : "password"}
            label="Password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            rightIcon={
              showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />
            }
            onRightIconClick={() => setShowPwd((v) => !v)}
          />
          {password && (
            <div className="mt-2">
              <PasswordStrength password={password} />
            </div>
          )}
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.62s" }}>
          <InputField
            id="confirm"
            type={showPwd ? "text" : "password"}
            label="Confirm password"
            placeholder="Enter confirm password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
            rightIcon={
              confirm && confirm === password ? (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring}>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </motion.div>
              ) : undefined
            }
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.7s" }}>
          <AnimCheckbox
            id="terms"
            checked={agree}
            onCheckedChange={setAgree}
            label={
              <>
                I agree to the{" "}
                <span className="text-emerald-600 font-medium">Terms of Service</span>,{" "}
                <span className="text-emerald-600 font-medium">Privacy Policy</span> and
                the IRDAI crop insurance handbook.
              </>
            }
          />
        </div>

        <div className="stagger-fade pt-1" style={{ animationDelay: "0.78s" }}>
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.98 }}
            className="relative w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 overflow-hidden disabled:opacity-70"
          >
            <span className={`flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
              Create account
              <ChevronRight className="h-4 w-4" />
            </span>
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin" />
                <div className="absolute inset-0 shimmer-btn" />
              </div>
            )}
          </motion.button>
        </div>
      </form>
    </AuthShell>
  );
}
