"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Shield, Clock, Zap, TrendingUp } from "lucide-react";
import { useApp } from "@/lib/store";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const stats = [
  { icon: Clock, value: "24h", label: "Avg. payout", color: "from-emerald-500/20 to-emerald-600/10" },
  { icon: TrendingUp, value: "₹12.8Cr", label: "Paid in 2024", color: "from-amber-500/20 to-amber-600/10" },
  { icon: Shield, value: "98%", label: "Claim approval", color: "from-blue-500/20 to-blue-600/10" },
];

export function CTA() {
  const navigate = useApp((s) => s.navigate);
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(contentRef.current!.children, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: contentRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });
    }, contentRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div className="relative rounded-3xl overflow-hidden min-h-[520px] flex items-center">
          {/* Aurora gradient mesh background */}
          <div className="absolute inset-0 bg-emerald-950">
            <div className="aurora-blob absolute -top-1/3 -left-1/4 w-[70%] h-[70%] rounded-full bg-gradient-to-br from-emerald-500/40 via-teal-400/20 to-transparent opacity-70" />
            <div className="aurora-blob-alt absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-gradient-to-tl from-amber-500/25 via-emerald-400/15 to-transparent opacity-60" />
            <div className="aurora-blob absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] rounded-full bg-gradient-to-r from-emerald-600/20 via-teal-500/10 to-cyan-400/10 opacity-50" style={{ animationDelay: "3s" }} />
            {/* Subtle grain */}
            <div className="absolute inset-0 grain-overlay pointer-events-none opacity-30" />
          </div>

          <div ref={contentRef} className="relative z-10 w-full grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-16 items-center p-10 lg:p-16">
            {/* Left: Main content */}
            <div>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.08] tracking-tight text-white text-balance"
              >
                Your harvest deserves a safety net built for this century.
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 text-emerald-100/70 text-lg leading-relaxed max-w-lg"
              >
                Join farmers who get paid in hours, not months. Free to sign up.
                No card required to browse plans.
              </motion.p>

              {/* CTA buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="mt-10 flex flex-col sm:flex-row gap-4"
              >
                {/* StarBorder primary button */}
                <button
                  onClick={() => navigate("/signup")}
                  className="relative inline-flex overflow-hidden rounded-[20px] group"
                  style={{ padding: "1px 0" }}
                >
                  <div className="absolute w-[300%] h-[50%] opacity-70 bottom-[-11px] right-[-250%] rounded-full animate-star-bottom z-0">
                    <div className="w-full h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500" style={{ filter: "blur(8px)" }} />
                  </div>
                  <div className="absolute w-[300%] h-[50%] opacity-70 top-[-10px] left-[-250%] rounded-full animate-star-top z-0">
                    <div className="w-full h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500" style={{ filter: "blur(8px)" }} />
                  </div>
                  <div className="relative z-10 bg-gradient-to-b from-amber-400 to-amber-500 text-emerald-950 font-semibold text-base py-4 px-8 rounded-[20px] flex items-center gap-2 group-hover:from-amber-300 group-hover:to-amber-400 transition-all duration-300">
                    Create your free account
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                <button
                  onClick={() => navigate("/login")}
                  className="relative overflow-hidden rounded-[20px] bg-white/10 backdrop-blur-sm text-white border border-white/20 hover:bg-white/20 hover:border-white/30 transition-all duration-300 text-base font-medium py-4 px-8"
                >
                  Sign in
                </button>
              </motion.div>

              {/* Trust badges */}
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.4 }}
                className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-emerald-200/60 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  No paperwork
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Cancel anytime
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Bank-grade security
                </span>
              </motion.div>
            </div>

            {/* Right: Floating stat cards */}
            <div className="hidden lg:flex flex-col items-center gap-5 relative">
              {stats.map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 30, scale: 0.9 }}
                  whileInView={{ opacity: 1, x: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.3 + i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-64 p-5 rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/[0.12] flex items-center gap-4 ${
                    i === 0 ? "float-gentle" : i === 1 ? "float-gentle-delay" : "float-gentle-delay-2"
                  }`}
                >
                  <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${stat.color} grid place-items-center shrink-0`}>
                    <stat.icon className="h-5 w-5 text-white/80" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white font-serif">{stat.value}</div>
                    <div className="text-xs text-emerald-200/50 mt-0.5">{stat.label}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
