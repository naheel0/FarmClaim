"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ChevronDown, Leaf } from "lucide-react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const HERO_IMG =
  "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=2000&q=80";

export function Hero() {
  const navigate = useApp((s) => s.navigate);
  const sectionRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subtextRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Parallax: background image
      gsap.to(bgRef.current, {
        y: 300,
        scale: 1.2,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Fade out background at 70% scroll
      gsap.to(bgRef.current, {
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "70% top",
          scrub: true,
        },
      });

      // Fade out + move up content at 50% scroll
      gsap.to(contentRef.current, {
        opacity: 0,
        y: -100,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "50% top",
          scrub: true,
        },
      });

      // Badge animation
      gsap.from(badgeRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.8,
        delay: 0.2,
        ease: "power3.out",
      });

      // Heading split animation
      if (headingRef.current) {
        const text = headingRef.current.textContent || "";
        headingRef.current.innerHTML = "";
        const words = text.split(" ");

        words.forEach((word, i) => {
          const span = document.createElement("span");
          span.textContent = word + " ";
          span.style.display = "inline-block";
          span.style.whiteSpace = "pre";
          span.style.opacity = "0";
          span.style.transform = "translateY(40px) rotateX(-20deg)";
          headingRef.current!.appendChild(span);

          gsap.to(span, {
            opacity: 1,
            y: 0,
            rotationX: 0,
            duration: 1,
            delay: 0.4 + i * 0.08,
            ease: "power4.out",
          });
        });
      }

      // Subtext animation
      gsap.from(subtextRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 1,
        ease: "power3.out",
      });

      // CTA animation
      gsap.from(ctaRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 1.2,
        ease: "power3.out",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100dvh] flex items-center pt-36 pb-20 overflow-hidden"
    >
      {/* Background image with parallax */}
      <div
        ref={bgRef}
        className="absolute inset-0 z-0"
        style={{ willChange: "transform, opacity" }}
      >
        <img
          src={HERO_IMG}
          alt="Indian farmer standing in a green field at sunset"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/60 via-emerald-950/40 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/70 via-transparent to-transparent" />
      </div>

      {/* Grain overlay for texture */}
      <div className="absolute inset-0 z-[1] pointer-events-none grain-overlay" />

      <div
        ref={contentRef}
        className="container mx-auto px-4 relative z-10"
        style={{ willChange: "transform, opacity" }}
      >
        <div className="max-w-4xl">
          {/* Badge */}
          <div ref={badgeRef}>
            <Badge
              variant="outline"
              className="mb-8 bg-white/10 backdrop-blur-md border-white/20 text-white gap-2 px-4 py-2"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-ring" />
              Trusted by farmers across 6 states
            </Badge>
          </div>

          {/* Heading */}
          <h1
            ref={headingRef}
            className="font-serif text-5xl sm:text-6xl lg:text-8xl font-semibold text-white leading-[1.05] tracking-tight text-balance"
          >
            From Seed to Safety Net
          </h1>

          {/* Subtext */}
          <p
            ref={subtextRef}
            className="mt-8 text-lg sm:text-xl lg:text-2xl text-emerald-50/90 max-w-2xl leading-relaxed"
          >
            AI-powered crop insurance that pays you in hours, not months. When
            disaster strikes, your harvest is protected.
          </p>

          {/* CTAs */}
          <div ref={ctaRef} className="mt-10 flex flex-col sm:flex-row gap-4">
            <Button
              size="lg"
              onClick={() => navigate("/signup")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-base h-14 px-8 shadow-xl shadow-emerald-900/40 gap-2 group"
            >
              Protect your farm
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/login")}
              className="bg-white/10 backdrop-blur-md text-white border-white/30 hover:bg-white/20 hover:text-white text-base h-14 px-8"
            >
              Sign in
            </Button>
          </div>

          {/* Trust indicators */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 1.4 }}
            className="mt-12 flex flex-wrap items-center gap-6 text-white/70 text-sm"
          >
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-300" />
              No paperwork
            </div>
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-300" />
              No agent visits
            </div>
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-300" />
              Cancel anytime
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10">
        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="flex flex-col items-center gap-2 text-white/50"
        >
          <span className="text-xs uppercase tracking-widest">Scroll to explore</span>
          <ChevronDown className="h-5 w-5" />
        </motion.div>
      </div>
    </section>
  );
}
