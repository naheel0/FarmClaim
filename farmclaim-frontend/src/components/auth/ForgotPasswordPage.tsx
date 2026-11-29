"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";
import { authApi } from "@/lib/api";
import { Loader2, AlertCircle, ChevronRight } from "lucide-react";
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
  autoFocus,
  className = "",
}: {
  id: string;
  type?: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  autoFocus?: boolean;
  className?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-foreground/70">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className={`w-full h-11 px-4 rounded-xl bg-[#f0f5f1] border border-emerald-900/8 text-foreground text-sm placeholder:text-muted-foreground/50 outline-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 ${className}`}
      />
    </div>
  );
}

/* ─── Animated Success Checkmark ─── */
function SuccessCheck() {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
      className="h-16 w-16 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 grid place-items-center mx-auto mb-5 shadow-lg shadow-emerald-500/25"
    >
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
        <path
          d="M9 18L15 24L27 12"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="check-draw"
        />
      </svg>
    </motion.div>
  );
}

export function ForgotPasswordPage() {
  const navigate = useApp((s) => s.navigate);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
      toast.success("Reset link sent!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send email";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle=""
        footerText="Remembered your password?"
        footerLink="/login"
        footerLabel="Sign in"
      >
        <div className="text-center py-2">
          <SuccessCheck />
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: 0.3 }}
            className="text-muted-foreground text-sm leading-relaxed"
          >
            We&apos;ve sent a password reset link to{" "}
            <span className="font-semibold text-foreground">{email}</span>.
            Click the link in the email to set a new password.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: 0.45 }}
          >
            <motion.button
              onClick={() => navigate("/reset-password")}
              whileTap={{ scale: 0.98 }}
              className="mt-5 w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 flex items-center justify-center gap-2"
            >
              I have my code
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a reset link."
      footerText="Remembered your password?"
      footerLink="/login"
      footerLabel="Sign in"
    >
      <form onSubmit={onSubmit} className="space-y-4">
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
              {error}
            </motion.div>
          )}
        </AnimatePresence>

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
          />
        </div>

        <div className="stagger-fade pt-1" style={{ animationDelay: "0.38s" }}>
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.98 }}
            className="relative w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 overflow-hidden disabled:opacity-70"
          >
            <span className={`flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
              Send reset link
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

export function ResetPasswordPage() {
  const navigate = useApp((s) => s.navigate);
  const query = useApp((s) => s.route.query);
  const [email, setEmail] = useState(query.email ?? "");
  const [token, setToken] = useState(query.token ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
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
    setLoading(true);
    try {
      await authApi.resetPassword(email, token, password);
      toast.success("Password reset! You can sign in now.");
      navigate("/login");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Reset failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the code from your email and choose a new password."
      footerText="Need a new code?"
      footerLink="/forgot-password"
      footerLabel="Resend"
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
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="stagger-fade" style={{ animationDelay: "0.3s" }}>
          <InputField
            id="email"
            type="email"
            label="Email address"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.38s" }}>
          <InputField
            id="token"
            label="Reset code"
            placeholder="Enter reset code"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
            className="text-center text-lg tracking-widest font-mono"
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.46s" }}>
          <InputField
            id="password"
            type={showPwd ? "text" : "password"}
            label="New password"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="stagger-fade" style={{ animationDelay: "0.54s" }}>
          <InputField
            id="confirm"
            type={showPwd ? "text" : "password"}
            label="Confirm new password"
            placeholder="Enter confirm password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </div>

        <div className="stagger-fade pt-1" style={{ animationDelay: "0.62s" }}>
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.98 }}
            className="relative w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 overflow-hidden disabled:opacity-70"
          >
            <span className={`flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
              Reset password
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
