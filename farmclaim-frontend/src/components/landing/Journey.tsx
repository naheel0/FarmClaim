"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin, Sprout, Wallet, Camera, TrendingUp } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const steps = [
  {
    n: "01",
    title: "Register your farm",
    desc: "Sign up, geo-tag your plot, and add a few details about what you grow. Takes 4 minutes.",
    icon: MapPin,
    color: "emerald",
  },
  {
    n: "02",
    title: "Pick an insurance plan",
    desc: "Browse AI-curated plans for your crop and region. Compare premium, coverage and payout terms.",
    icon: Sprout,
    color: "green",
  },
  {
    n: "03",
    title: "Pay premium online",
    desc: "Secure UPI/card payment via Razorpay. Your policy is issued instantly and stored digitally.",
    icon: Wallet,
    color: "amber",
  },
  {
    n: "04",
    title: "File a claim with photos",
    desc: "When disaster strikes, snap a few photos, describe the damage. Our AI cross-checks weather + satellite.",
    icon: Camera,
    color: "blue",
  },
  {
    n: "05",
    title: "Get paid in 24 hours",
    desc: "Approved amount lands in your bank the next day. No agents, no forms, no waiting.",
    icon: TrendingUp,
    color: "emerald",
  },
];

const colorMap: Record<string, string> = {
  emerald: "bg-emerald-600",
  green: "bg-green-600",
  amber: "bg-amber-600",
  blue: "bg-blue-600",
};

export function Journey() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trackRef.current || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      // Heading animation
      if (headingRef.current) {
        gsap.from(headingRef.current.children, {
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
      }

      // Horizontal scroll
      const track = trackRef.current!;
      const totalWidth = track.scrollWidth - window.innerWidth;

      gsap.to(track, {
        x: -totalWidth,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: () => `+=${totalWidth}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      // Animate each step card
      const cards = track.querySelectorAll(".step-card");
      cards.forEach((card, i) => {
        gsap.from(card, {
          opacity: 0,
          y: 40,
          scale: 0.9,
          duration: 0.6,
          delay: i * 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: card,
            start: "left 80%",
            toggleActions: "play none none none",
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how"
      ref={sectionRef}
      className="relative bg-emerald-950 overflow-hidden"
    >
      {/* Background decoration */}
      <div className="absolute inset-0 leaf-pattern opacity-10" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />

      {/* Heading */}
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div ref={headingRef} className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-medium uppercase tracking-widest mb-4">
            <Sprout className="h-3.5 w-3.5" />
            From seed to safety net
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance text-white">
            Five steps.{" "}
            <span className="text-emerald-300">Twenty-four hours.</span>
          </h2>
          <p className="mt-4 text-emerald-100/70 text-lg">
            From signing up to getting paid — here&apos;s the entire FarmClaim
            journey.
          </p>
        </div>
      </div>

      {/* Horizontal scroll track */}
      <div className="overflow-hidden">
        <div
          ref={trackRef}
          className="flex gap-8 px-8 lg:px-16 py-12 w-max"
        >
          {steps.map((step, i) => (
            <motion.div
              key={i}
              className="step-card flex-shrink-0 w-[320px] lg:w-[400px] bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8 relative group hover:bg-white/10 transition-colors duration-300"
              whileHover={{ y: -8 }}
            >
              {/* Step number */}
              <div className="text-7xl font-serif font-bold text-emerald-500/20 absolute top-6 right-6">
                {step.n}
              </div>

              {/* Icon */}
              <div
                className={`h-14 w-14 rounded-2xl ${colorMap[step.color]} text-white grid place-items-center shadow-lg mb-6`}
              >
                <step.icon className="h-7 w-7" />
              </div>

              <h3 className="font-serif text-2xl font-semibold text-white mb-3">
                {step.title}
              </h3>

              <p className="text-emerald-100/70 leading-relaxed">{step.desc}</p>

              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="absolute top-1/2 -right-4 w-8 h-px bg-emerald-500/30 hidden lg:block" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
