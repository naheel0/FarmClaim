"use client";

import { useState, useRef, useCallback } from "react";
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
}: {
  id: string;
  type?: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  autoFocus?: boolean;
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
        className="w-full h-11 px-4 rounded-xl bg-[#f0f5f1] border border-emerald-900/8 text-foreground text-sm placeholder:text-muted-foreground/50 outline-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40"
      />
    </div>
  );
}

/* ─── OTP Digit Boxes ─── */
function OtpBoxes({
  value,
  onChange,
  length = 6,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split("").concat(Array(length).fill("")).slice(0, length);

  const handleChange = useCallback(
    (index: number, digit: string) => {
      if (!/^\d*$/.test(digit)) return;
      const newDigits = [...digits];
      newDigits[index] = digit.slice(-1);
      const newValue = newDigits.join("");
      onChange(newValue);
      if (digit && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [digits, onChange, length]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent) => {
      if (e.key === "Backspace" && !digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    },
    [digits]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
      onChange(pasted);
      if (pasted.length > 0) {
        inputRefs.current[Math.min(pasted.length, length - 1)]?.focus();
      }
    },
    [onChange, length]
  );

  return (
    <div className="flex gap-2.5 justify-center">
      {digits.map((digit, i) => (
        <motion.div
          key={i}
          animate={digit ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          transition={{ type: "tween", duration: 0.25, ease: "easeInOut" }}
        >
          <input
            ref={(el) => { inputRefs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={`w-11 h-13 rounded-xl border text-center text-xl font-mono font-bold outline-none transition-all duration-200 ${
              digit
                ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-[0_0_0_3px_oklch(0.55_0.13_152_/_0.1)]"
                : "border-emerald-900/8 bg-[#f0f5f1] text-foreground focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            }`}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function VerifyEmailPage() {
  const navigate = useApp((s) => s.navigate);
  const route = useApp((s) => s.route);
  const emailFromUrl = route.query.email || "";
  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.verifyEmail(email, otp);
      toast.success("Email verified! You can now sign in.");
      navigate("/login");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verification failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (resendTimer > 0) return;
    try {
      await authApi.resendOtp(email);
      toast.success("OTP resent! Check your email.");
      setResendTimer(60);
      const interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      toast.error("Failed to resend OTP");
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle={email ? `We sent a 6-digit code to ${email}` : "Enter your email and the verification code"}
      footerText="Already verified?"
      footerLink="/login"
      footerLabel="Sign in"
    >
      <form onSubmit={onVerify} className="space-y-4">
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

        {!emailFromUrl && (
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
        )}

        <div className="stagger-fade" style={{ animationDelay: "0.38s" }}>
          <p className="text-[13px] font-medium text-foreground/70 mb-3 text-center">
            Enter the 6-digit code
          </p>
          <OtpBoxes value={otp} onChange={setOtp} />
        </div>

        <div className="stagger-fade pt-1" style={{ animationDelay: "0.46s" }}>
          <motion.button
            type="submit"
            disabled={loading || otp.length !== 6 || !email}
            whileTap={{ scale: 0.98 }}
            className="relative w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 text-white font-medium text-sm shadow-[0_2px_8px_oklch(0.4_0.12_155_/_0.25)] hover:shadow-[0_4px_16px_oklch(0.4_0.12_155_/_0.35)] transition-all duration-300 overflow-hidden disabled:opacity-50"
          >
            <span className={`flex items-center justify-center gap-2 ${loading ? "opacity-0" : ""}`}>
              Verify email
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

        <div className="stagger-fade text-center" style={{ animationDelay: "0.54s" }}>
          <button
            type="button"
            onClick={onResend}
            disabled={!email || resendTimer > 0}
            className="text-sm text-emerald-600 hover:text-emerald-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
