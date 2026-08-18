"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Star, Quote } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const testimonials = [
  {
    name: "Amara Singh",
    location: "Krishna District, Andhra Pradesh",
    quote:
      "When floods hit my paddy in August, I filed a claim from my phone at 8pm. By 4pm next day, ₹1.97 lakh was in my account. I didn't believe it was real.",
    crop: "Paddy Farmer",
    img: "https://images.unsplash.com/photo-1595152772835-219674b2a8a6?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80",
  },
  {
    name: "Lakshmi Reddy",
    location: "Godavari Belt, Andhra Pradesh",
    quote:
      "The satellite imagery caught pest damage I hadn't even noticed yet. FarmClaim proactively reached out and walked me through filing a claim. Felt like the future.",
    crop: "Cotton Farmer",
    img: "https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80",
  },
  {
    name: "Bharat Yadav",
    location: "Hisar, Haryana",
    quote:
      "Last year's hailstorm destroyed my wheat. The old insurer took 3 months to send an agent who offered me ₹4,000. With FarmClaim, the AI approved ₹38,500 in 19 hours.",
    crop: "Wheat Farmer",
    img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80",
  },
];

function TestimonialCard({
  testimonial,
  index,
}: {
  testimonial: (typeof testimonials)[number];
  index: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 40,
        rotation: index % 2 === 0 ? -2 : 2,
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
      whileHover={{ y: -8, rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="bg-card rounded-3xl overflow-hidden border border-white/20 shadow-sm hover:shadow-xl transition-shadow duration-300"
    >
      <div className="p-8">
        {/* Quote icon */}
        <Quote className="h-10 w-10 text-emerald-200 mb-4" />

        {/* Quote text */}
        <p className="text-foreground/90 leading-relaxed text-pretty">
          &ldquo;{testimonial.quote}&rdquo;
        </p>

        {/* Stars */}
        <div className="flex gap-0.5 mt-5 mb-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
          ))}
        </div>

        {/* Author */}
        <div className="flex items-center gap-4 pt-6 border-t border-border">
          <img
            src={testimonial.img}
            alt={testimonial.name}
            className="h-12 w-12 rounded-full object-cover bg-emerald-100"
          />
          <div>
            <div className="font-semibold">{testimonial.name}</div>
            <div className="text-sm text-muted-foreground">
              {testimonial.crop}
            </div>
            <div className="text-xs text-muted-foreground">
              {testimonial.location}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function Testimonials() {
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
    <section id="testimonials" ref={sectionRef} className="py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div ref={headingRef} className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium uppercase tracking-widest mb-4">
            Farmer Stories
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance">
            Real farms.{" "}
            <span className="gradient-text">Real payouts.</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg text-pretty">
            Over ₹12.8 crore paid out in 2024. Here&apos;s what farmers say
            about their FarmClaim experience.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, i) => (
            <TestimonialCard
              key={i}
              testimonial={testimonial}
              index={i}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
