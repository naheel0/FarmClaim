"use client";

import { useRef, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CloudRain, Zap, Wind } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function RainDrop({ delay, left }: { delay: number; left: number }) {
  return (
    <motion.div
      className="absolute w-[1px] h-16 bg-gradient-to-b from-transparent via-white/40 to-transparent"
      style={{ left: `${left}%` }}
      initial={{ y: -100, opacity: 0 }}
      animate={{
        y: ["calc(-10vh)", "calc(110vh)"],
        opacity: [0, 1, 1, 0],
      }}
      transition={{
        duration: 1.5,
        delay,
        repeat: Infinity,
        ease: "linear",
      }}
    />
  );
}

export function Storm() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const rainDrops = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        id: i,
        delay: Math.random() * 2,
        left: Math.random() * 100,
      })),
    []
  );

  useEffect(() => {
    if (!contentRef.current) return;

    const ctx = gsap.context(() => {
      const children = contentRef.current!.children;
      gsap.from(children, {
        opacity: 0,
        y: 40,
        duration: 1,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: contentRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[80vh] flex items-center overflow-hidden bg-gradient-to-b from-emerald-950 via-slate-900 to-emerald-950 -mt-24 pt-32 pb-32"
    >
      {/* Background storm image */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1695855130097-1fd2bed4388d?auto=format&fit=crop&w=2000&q=80"
          alt="Storm clouds approaching over green farmland"
          className="w-full h-full object-cover opacity-40"
        />
      </div>

      {/* Animated rain */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {rainDrops.map((drop) => (
          <RainDrop key={drop.id} delay={drop.delay} left={drop.left} />
        ))}
      </div>

      {/* Lightning flash effect */}
      <motion.div
        className="absolute inset-0 bg-white/5 pointer-events-none"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: [0, 0, 0, 0.1, 0, 0.05, 0] }}
        viewport={{ once: true }}
        transition={{
          duration: 8,
          repeat: 3,
          times: [0, 0.4, 0.42, 0.43, 0.45, 0.46, 0.5],
        }}
      />

      {/* Gradient overlays for depth */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/80 via-transparent to-emerald-950/80" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-transparent to-emerald-950/50" />

      <div className="container mx-auto px-4 relative z-10">
        <div ref={contentRef} className="max-w-4xl mx-auto text-center">
          {/* Weather icons floating */}
          <div className="flex justify-center gap-6 mb-8">
            <motion.div
              initial={{ y: 0, rotate: 0 }}
              whileInView={{ y: [0, -10, 0], rotate: [0, 5, 0] }}
              viewport={{ once: true }}
              transition={{ duration: 3, ease: "easeInOut" }}
              className="h-16 w-16 rounded-2xl bg-blue-500/40 backdrop-blur-sm border border-blue-400/60 grid place-items-center"
            >
              <CloudRain className="h-8 w-8 text-blue-200" />
            </motion.div>
            <motion.div
              initial={{ y: 0, rotate: 0 }}
              whileInView={{ y: [0, -15, 0], rotate: [0, -5, 0] }}
              viewport={{ once: true }}
              transition={{
                duration: 2.5,
                ease: "easeInOut",
                delay: 0.5,
              }}
              className="h-16 w-16 rounded-2xl bg-amber-500/40 backdrop-blur-sm border border-amber-400/60 grid place-items-center"
            >
              <Zap className="h-8 w-8 text-amber-200" />
            </motion.div>
            <motion.div
              initial={{ y: 0, rotate: 0 }}
              whileInView={{ y: [0, -12, 0], rotate: [0, 8, 0] }}
              viewport={{ once: true }}
              transition={{
                duration: 3.5,
                ease: "easeInOut",
                delay: 1,
              }}
              className="h-16 w-16 rounded-2xl bg-slate-500/40 backdrop-blur-sm border border-slate-400/60 grid place-items-center"
            >
              <Wind className="h-8 w-8 text-slate-200" />
            </motion.div>
          </div>

          <h2 className="font-serif text-4xl sm:text-5xl lg:text-7xl font-semibold text-white leading-[1.1] tracking-tight text-balance">
            When the storm hits,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-cyan-200 to-blue-300">
              we verify in hours.
            </span>
          </h2>

          <p className="mt-6 text-lg sm:text-xl text-emerald-100/70 max-w-2xl mx-auto leading-relaxed">
            Traditional insurers take weeks. We pull satellite imagery, weather
            data, and your photos — then our AI assesses the damage objectively,
            in real-time.
          </p>

          {/* Floating data points */}
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            {[
              { label: "Rainfall", value: "285mm", color: "blue" },
              { label: "Humidity", value: "92%", color: "cyan" },
              { label: "Wind Speed", value: "45 km/h", color: "slate" },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.5 + i * 0.1 }}
                className="px-6 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20"
              >
                <div className="text-xs text-white/50 uppercase tracking-wider">
                  {item.label}
                </div>
                <div className="text-lg font-semibold text-white mt-0.5">
                  {item.value}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
