"use client";

import { useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Clock, Brain, CheckCircle2, CloudRain } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const stats = [
  { value: "24", suffix: " hrs", label: "Claim payout target", icon: Clock },
  { value: "AI", suffix: "", label: "Satellite-verified claims", icon: Brain },
  { value: "100", suffix: "%", label: "Paperless process", icon: CheckCircle2 },
  { value: "IMD", suffix: "", label: "Live weather data", icon: CloudRain },
];

function AnimatedCounter({
  value,
  suffix,
}: {
  value: string;
  suffix: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const isNumeric = !isNaN(parseInt(value));

  useEffect(() => {
    if (!isInView || !ref.current || !isNumeric) return;

    const target = parseInt(value);
    const obj = { value: 0 };

    const ctx = gsap.context(() => {
      gsap.to(obj, {
        value: target,
        duration: 2,
        ease: "power2.out",
        onUpdate: () => {
          if (ref.current) {
            ref.current.textContent = Math.round(obj.value) + suffix;
          }
        },
      });
    });

    return () => ctx.revert();
  }, [isInView, value, suffix, isNumeric]);

  return (
    <span ref={ref} className="text-3xl lg:text-4xl font-bold text-foreground font-serif">
      {isNumeric ? "0" + suffix : value}
    </span>
  );
}

export function StatsBar() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(sectionRef.current, {
        y: 60,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative -mt-24 z-30">
      <div className="container mx-auto px-4">
        <div className="bg-card/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-emerald-900/10 border border-white/20 overflow-hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-8 lg:p-10">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="flex items-center gap-4"
              >
                <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 grid place-items-center shrink-0">
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  <div className="text-sm text-muted-foreground mt-0.5">
                    {stat.label}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
