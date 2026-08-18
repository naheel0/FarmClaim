"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Brain, Satellite, CloudRain, Camera } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const FIELD_TOP =
  "https://images.unsplash.com/photo-1560198927-b31ef30c5867?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80";

const aiFeatures = [
  {
    icon: Satellite,
    title: "NDVI change detection",
    desc: "We compare vegetation health before and after the incident over your exact plot.",
  },
  {
    icon: CloudRain,
    title: "IMD weather verification",
    desc: "Rainfall, hail, frost and wind data pulled from the nearest weather station at the incident time.",
  },
  {
    icon: Camera,
    title: "Vision-model photo analysis",
    desc: "Our model trained on 2.4M crop damage images classifies damage type and severity.",
  },
];

export function AISection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current || !imageRef.current) return;

    const ctx = gsap.context(() => {
      // Content animation
      gsap.from(contentRef.current!.children, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: contentRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });

      // Image parallax
      gsap.from(imageRef.current!, {
        opacity: 0,
        scale: 0.9,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: imageRef.current,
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
      className="py-24 lg:py-32 bg-gradient-to-br from-emerald-50 via-amber-50/30 to-emerald-50"
    >
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Image side */}
          <div ref={imageRef} className="relative">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-emerald-900/20">
              <img
                src={FIELD_TOP}
                alt="Aerial view of farm fields with NDVI analysis overlay"
                className="w-full h-[500px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-950/40 to-transparent" />
            </div>

            {/* Floating data cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="absolute -top-6 -right-6 bg-white rounded-2xl shadow-xl p-4 max-w-[220px] border border-emerald-100"
            >
              <div className="flex items-center gap-2 text-emerald-700 mb-2">
                <Satellite className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Satellite NDVI
                </span>
              </div>
              <div className="text-3xl font-bold text-emerald-900">NDVI</div>
              <div className="text-xs text-muted-foreground mt-1">
                Damage area analysis
              </div>
              <div className="mt-3 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: "65%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 max-w-[260px] border border-amber-100"
            >
              <div className="flex items-center gap-2 text-amber-700 mb-2">
                <CloudRain className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  IMD Weather
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Rainfall</div>
                  <div className="font-semibold text-amber-900">285mm</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Humidity</div>
                  <div className="font-semibold text-amber-900">92%</div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Content side */}
          <div ref={contentRef}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium uppercase tracking-widest mb-4">
              <Brain className="h-3.5 w-3.5" />
              The AI difference
            </div>
            <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance">
              We don&apos;t guess.
              <br />
              <span className="gradient-text">We verify, then pay.</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              Traditional insurers send an agent to your farm weeks after the
              incident. We use satellite imagery, drone photos, and live weather
              data — fused by our damage detection model — to verify your claim
              objectively, in hours.
            </p>

            <div className="mt-8 space-y-4">
              {aiFeatures.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-600 text-white grid place-items-center shadow-md shadow-emerald-600/30">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">
                      {item.title}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {item.desc}
                    </div>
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
