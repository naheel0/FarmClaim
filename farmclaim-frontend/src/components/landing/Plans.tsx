"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sprout, ArrowRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const plans = [
  {
    name: "Kharif Paddy Shield",
    crop: "Paddy",
    provider: "FarmGuard Insurance",
    premium: 1850,
    coverage: 45000,
    coveragePct: 90,
    duration: "6 months",
    color: "from-emerald-600 to-green-700",
    popular: true,
  },
  {
    name: "Wheat Harvest Protect",
    crop: "Wheat",
    provider: "AgriSure Mutual",
    premium: 1450,
    coverage: 38000,
    coveragePct: 85,
    duration: "5 months",
    color: "from-amber-600 to-orange-700",
    popular: false,
  },
  {
    name: "Cotton Comprehensive",
    crop: "Cotton",
    provider: "Bharat Agri Insurance",
    premium: 2200,
    coverage: 52000,
    coveragePct: 88,
    duration: "12 months",
    color: "from-rose-600 to-red-700",
    popular: false,
  },
];

function PlanCard({
  plan,
  index,
  onChoose,
}: {
  plan: (typeof plans)[number];
  index: number;
  onChoose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 50,
        scale: 0.95,
        duration: 0.8,
        delay: index * 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });
    }, cardRef);

    return () => ctx.revert();
  }, [index]);

  return (
    <motion.div
      ref={cardRef}
      whileHover={{ y: -12, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`relative bg-card rounded-3xl overflow-hidden border shadow-lg hover:shadow-2xl transition-shadow duration-500 ${
        plan.popular
          ? "border-emerald-500 ring-2 ring-emerald-500/20"
          : "border-white/20"
      }`}
    >
      {plan.popular && (
        <div className="absolute top-4 right-4 z-10">
          <Badge className="bg-emerald-700 text-white border-0">Most popular</Badge>
        </div>
      )}

      {/* Gradient header */}
      <div className={`h-2 bg-gradient-to-r ${plan.color}`} />

      <div className="p-8">
        {/* Crop badge */}
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground mb-2">
          <Sprout className="h-3.5 w-3.5" />
          {plan.crop}
        </div>

        <h3 className="font-serif text-2xl font-semibold mb-1">{plan.name}</h3>
        <div className="text-sm text-muted-foreground mb-6">{plan.provider}</div>

        {/* Price */}
        <div className="flex items-baseline gap-1 mb-1">
          <span className="text-4xl font-bold text-foreground">
            {formatINR(plan.premium)}
          </span>
          <span className="text-sm text-muted-foreground">/ hectare</span>
        </div>
        <div className="text-sm text-muted-foreground mb-6">
          for {plan.duration}
        </div>

        {/* Coverage details */}
        <div className="space-y-3 text-sm mb-8">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Sum insured / hectare</span>
            <span className="font-semibold">{formatINR(plan.coverage)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Coverage</span>
            <span className="font-semibold">{plan.coveragePct}% of damage</span>
          </div>
        </div>

        <Button
          onClick={onChoose}
          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white gap-2 group"
        >
          Choose this plan
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </div>
    </motion.div>
  );
}

export function Plans() {
  const navigate = useApp((s) => s.navigate);
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!headingRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(headingRef.current!.children, {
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
    <section id="plans" ref={sectionRef} className="py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div ref={headingRef} className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium uppercase tracking-widest mb-4">
            Insurance Plans
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance">
            Coverage for every crop,
            <br />
            <span className="gradient-text">every season.</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg text-pretty">
            Transparent premiums, instant issuance, no hidden clauses. Browse
            our most popular plans below.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <PlanCard
              key={i}
              plan={plan}
              index={i}
              onChoose={() => navigate("/signup")}
            />
          ))}
        </div>

        <div className="text-center mt-12">
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate("/signup")}
            className="border-emerald-700 text-emerald-700 hover:bg-emerald-50 gap-2 group"
          >
            View all plans
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>
    </section>
  );
}
