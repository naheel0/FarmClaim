"use client";

import { useState, useRef, useCallback } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useApp } from "@/lib/store";
import { authApi } from "@/lib/api";
import { Leaf, ArrowLeft, Loader2, AlertCircle, Eye, EyeOff, ChevronRight } from "lucide-react";
import { toast } from "sonner";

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
  autoFocus,
  autoComplete,
  className = "",
  rightIcon,
  onRightIconClick,
  error,
}: {
  id: string;
  type?: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  className?: string;
  rightIcon?: React.ReactNode;
  onRightIconClick?: () => void;
  error?: string;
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
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`w-full h-11 px-4 rounded-xl bg-[#f0f5f1] border border-emerald-900/8 text-foreground text-sm placeholder:text-muted-foreground/50 outline-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 ${rightIcon ? "pr-11" : ""} ${error ? "border-rose-300 focus:ring-rose-500/20 focus:border-rose-400" : ""} ${className}`}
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
      {error && <p className="text-xs text-rose-500">{error}</p>}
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
      <span className="text-sm text-muted-foreground font-normal leading-snug">
        {label}
      </span>
    </label>
  );
}

/* ─── Magnetic Button ─── */
function MagneticButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 15 });
  const springY = useSpring(y, { stiffness: 150, damping: 15 });

  const handleMouse = useCallback(
    (e: React.MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      x.set((e.clientX - cx) * 0.15);
      y.set((e.clientY - cy) * 0.15);
    },
    [x, y]
  );

  const reset = useCallback(() => {
    x.set(0);
    y.set(0);
  }, [x, y]);

  return (
    <motion.button
      ref={ref}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      whileTap={{ scale: 0.98 }}
      className={className}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}

/* ─── Divider ─── */
function OrDivider() {
  return (
    <div className="relative flex items-center gap-4 py-1">
      <div className="flex-1 h-px bg-border/50 line-expand" />
      <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
        or
      </span>
      <div className="flex-1 h-px bg-border/50 line-expand" />
    </div>
  );
}

/* ─── Auth Shell (minimal centered) ─── */
export function AuthShell({
  title,
  subtitle,
  children,
  footerText,
  footerLink,
  footerLabel,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText: string;
  footerLink: string;
  footerLabel: string;
}) {
  const navigate = useApp((s) => s.navigate);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8faf8] px-4 py-12 curtain-in font-sans relative overflow-hidden">
      {/* Subtle topographic texture */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none" viewBox="0 0 800 600" preserveAspectRatio="none" fill="none">
        <path d="M-60,120 C120,90 240,160 400,110 C520,80 640,140 860,120" stroke="currentColor" strokeWidth="1" />
        <path d="M-40,240 C140,210 260,270 420,220 C540,190 660,250 860,230" stroke="currentColor" strokeWidth="0.8" />
        <path d="M-50,360 C130,330 250,390 410,340 C530,310 650,370 860,350" stroke="currentColor" strokeWidth="0.9" />
        <path d="M-30,480 C150,450 270,510 430,460 C550,430 670,490 860,470" stroke="currentColor" strokeWidth="0.7" />
      </svg>

      {/* Logo */}
      <motion.button
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.1 }}
        onClick={() => navigate("/")}
        className="flex items-center gap-2.5 group mb-8 relative z-10"
      >
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-600 to-green-700 grid place-items-center shadow-md shadow-emerald-600/20 transition-transform group-hover:scale-105">
          <Leaf className="h-4.5 w-4.5 text-white" strokeWidth={2.5} />
        </div>
        <span className="font-sans text-xl font-semibold text-foreground">FarmClaim</span>
      </motion.button>

      {/* Form card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.2 }}
        className="w-full max-w-[400px] bg-white/80 backdrop-blur-xl rounded-2xl border border-emerald-900/5 shadow-[0_8px_30px_oklch(0_0_0_/_0.04)] p-8 relative z-10"
      >
        {/* Back link */}
        <motion.button
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...spring, delay: 0.25 }}
          onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </motion.button>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.3 }}
        >
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] leading-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">{subtitle}</p>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.35 }}
          className="mt-6"
        >
          {children}
        </motion.div>

        {/* Footer link */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="mt-6 text-sm text-muted-foreground text-center"
        >
          {footerText}{" "}
          <button
            onClick={() => navigate(footerLink)}
            className="text-emerald-600 hover:text-emerald-700 font-semibold transition-colors"
          >
            {footerLabel}
          </button>
        </motion.p>
      </motion.div>

      {/* Copyright */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-8 text-xs text-muted-foreground/60 relative z-10"
      >
        &copy; {new Date().getFullYear()} FarmClaim &middot; Secured with 256-bit encryption
      </motion.p>
    </div>
  );
}

/* ─── Login Page ─── */
export function LoginPage() {
  const navigate = useApp((s) => s.navigate);
  const login = useApp((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNeedsVerification(false);
    try {
      const res = await authApi.login({ email, password });
      login(res.expiresIn, res.user);
      toast.success(`Welcome back, ${res.user.firstName}!`);
      navigate(res.user.role === "Admin" ? "/admin" : "/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed";
      setError(msg);
      if (msg.toLowerCase().includes("not verified")) {
        setNeedsVerification(true);
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your farm, policies and claims."
      footerText="New to FarmClaim?"
      footerLink="/signup"
      footerLabel="Create an account"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 text-rose-700 text-sm border border-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {error}
              {needsVerification && (
                <button
                  type="button"
                  onClick={() => navigate(`/verify-email?email=${encodeURIComponent(email)}`)}
                  className="block mt-2 text-sm text-emerald-700 hover:text-emerald-800 font-semibold underline underline-offset-2"
                >
                  Verify your email
                </button>
              )}
            </div>
          </motion.div>
        )}

        <div className="stagger-fade" style={{ animationDelay: "0.3s" }}>
          <InputField
            id="email"
            type="email"
            label="Email address"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            autoComplete="email"
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.38s" }}>
          <InputField
            id="password"
            type={showPwd ? "text" : "password"}
            label="Password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            rightIcon={
              showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />
            }
            onRightIconClick={() => setShowPwd((v) => !v)}
          />
        </div>

        <div className="stagger-fade flex items-center justify-between" style={{ animationDelay: "0.46s" }}>
          <AnimCheckbox
            id="remember"
            checked={true}
            onCheckedChange={() => {}}
            label={<span className="text-muted-foreground">Keep me signed in</span>}
          />
          <button
            type="button"
            onClick={() => navigate("/forgot-password")}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
          >
            Forgot password?
          </button>
        </div>

        <div className="stagger-fade pt-1" style={{ animationDelay: "0.54s" }}>
          <MagneticButton
            type="submit"
            disabled={loading}
            className="relative w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 overflow-hidden disabled:opacity-70"
          >
            <span className={`flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
              Sign in
              <ChevronRight className="h-4 w-4" />
            </span>
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin" />
                <div className="absolute inset-0 shimmer-btn" />
              </div>
            )}
          </MagneticButton>
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.62s" }}>
          <OrDivider />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.7s" }}>
          <button
            type="button"
            onClick={() => navigate("/signup")}
            className="w-full h-11 rounded-xl border border-emerald-900/10 bg-white text-foreground font-medium text-sm hover:bg-emerald-50/50 transition-all duration-200 flex items-center justify-center gap-2"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor" opacity="0.6"/>
            </svg>
            Create a new account
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
