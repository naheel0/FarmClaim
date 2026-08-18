"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Brain,
  CloudRain,
  Wallet,
  MapPin,
  Satellite,
  Shield,
} from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const features = [
  {
    icon: Brain,
    title: "AI-Powered Assessment",
    desc: "Satellite imagery, drone photos, and weather data fused by ML to verify damage in hours.",
    color: "from-emerald-500/20 to-green-600/10",
    iconBg: "bg-emerald-600",
    span: "col-span-1 lg:col-span-2 row-span-1",
  },
  {
    icon: CloudRain,
    title: "Real-Time Weather",
    desc: "Live IMD data at the exact moment of incident — rainfall, hail, frost.",
    color: "from-blue-500/20 to-cyan-600/10",
    iconBg: "bg-blue-600",
    span: "col-span-1",
  },
  {
    icon: Wallet,
    title: "Instant Payouts",
    desc: "Approved claims disbursed via Razorpay within 24 hours.",
    color: "from-amber-500/20 to-orange-600/10",
    iconBg: "bg-amber-600",
    span: "col-span-1",
  },
  {
    icon: MapPin,
    title: "Geo-Tagged Farms",
    desc: "Register your farm's exact boundary with GeoJSON for remote monitoring.",
    color: "from-rose-500/20 to-pink-600/10",
    iconBg: "bg-rose-600",
    span: "col-span-1",
  },
  {
    icon: Satellite,
    title: "Satellite Detection",
    desc: "NDVI change detection over your farm before and after an incident.",
    color: "from-indigo-500/20 to-purple-600/10",
    iconBg: "bg-indigo-600",
    span: "col-span-1 lg:col-span-2 row-span-1",
  },
  {
    icon: Shield,
    title: "Bank-Grade Security",
    desc: "AES-256 encrypted, role-based access, audit logs on every transaction.",
    color: "from-teal-500/20 to-emerald-600/10",
    iconBg: "bg-teal-600",
    span: "col-span-1",
  },
];

function FeatureCard({
  feature,
  index,
}: {
  feature: (typeof features)[number];
  index: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 40,
        scale: 0.95,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });
    }, cardRef);

    return () => ctx.revert();
  }, []);

  return (
    <motion.div
      ref={cardRef}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`group relative bg-card rounded-3xl overflow-hidden border border-white/20 shadow-sm hover:shadow-2xl hover:shadow-emerald-900/10 transition-shadow duration-500 ${feature.span}`}
    >
      {/* Gradient background on hover */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
      />

      <div className="relative p-8 h-full flex flex-col">
        <div
          className={`h-14 w-14 rounded-2xl ${feature.iconBg} text-white grid place-items-center shadow-lg mb-6`}
        >
          <feature.icon className="h-7 w-7" strokeWidth={2} />
        </div>

        <h3 className="font-serif text-2xl font-semibold mb-3 text-foreground">
          {feature.title}
        </h3>

        <p className="text-muted-foreground leading-relaxed flex-1">
          {feature.desc}
        </p>

        {/* Decorative corner accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-full" />
      </div>
    </motion.div>
  );
}

export function Features() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!headingRef.current) return;

    const ctx = gsap.context(() => {
      const children = headingRef.current!.children;
      gsap.from(children, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: headingRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });
    }, headingRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="features" ref={sectionRef} className="py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div ref={headingRef} className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium uppercase tracking-widest mb-4">
            Why FarmClaim
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance">
            Insurance that thinks
            <br />
            <span className="gradient-text">like a farmer.</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg text-pretty">
            We rebuilt crop insurance from the ground up — combining satellite
            data, AI vision, and live weather to give every farmer a fair, fast,
            transparent claim experience.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <FeatureCard key={i} feature={feature} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
