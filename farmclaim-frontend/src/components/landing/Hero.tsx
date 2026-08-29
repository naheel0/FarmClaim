"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Leaf } from "lucide-react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function Hero() {
  const navigate = useApp((s) => s.navigate);
  const sectionRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subtextRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const trustRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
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

      gsap.from(badgeRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.8,
        delay: 0.2,
        ease: "power3.out",
      });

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

      gsap.from(subtextRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 1,
        ease: "power3.out",
      });

      gsap.from(ctaRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 1.2,
        ease: "power3.out",
      });

      gsap.from(trustRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.8,
        delay: 1.4,
        ease: "power3.out",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100dvh] flex items-center pt-24 pb-20 overflow-hidden"
    >
      {/* Background image with parallax */}
      <div
        ref={bgRef}
        className="absolute inset-0 z-0"
        style={{ willChange: "transform, opacity" }}
      >
        <img
          src="/hero-image.png"
          alt="Indian farmer standing in a green paddy field at sunset"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/85 via-emerald-950/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
      </div>

      {/* Grain overlay */}
      <div className="absolute inset-0 z-[1] pointer-events-none hero-grain" />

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
              AI-powered crop insurance
            </Badge>
          </div>

          {/* Heading */}
          <h1
            ref={headingRef}
            className="font-sans text-5xl sm:text-6xl lg:text-[5.5rem] font-semibold text-white leading-[1.05] tracking-tight text-balance"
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
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                size="lg"
                onClick={() => navigate("/signup")}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-base h-14 px-8 shadow-xl shadow-emerald-900/40 gap-2 group relative overflow-hidden"
              >
                <span className="relative z-10">Protect your farm</span>
                <ArrowRight className="h-5 w-5 relative z-10 transition-transform group-hover:translate-x-1" />
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </Button>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("/login")}
                className="bg-white/10 backdrop-blur-md text-white border-white/30 hover:bg-white/20 hover:text-white text-base h-14 px-8"
              >
                Sign in
              </Button>
            </motion.div>
          </div>

          {/* Trust indicators */}
          <div
            ref={trustRef}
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
          </div>
        </div>
      </div>
    </section>
  );
}
