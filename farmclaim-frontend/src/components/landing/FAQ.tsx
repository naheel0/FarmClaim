"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const faqs = [
  {
    q: "How does the AI actually assess damage?",
    a: "We combine three signals: (1) satellite NDVI change detection over your geo-tagged plot, before vs after the incident date; (2) weather records from IMD at the exact time and location; (3) the photos you upload, analysed by a vision model trained on 2.4M crop damage images. The output is a damage percentage with a confidence score, fully transparent in your claim dashboard.",
  },
  {
    q: "What if I disagree with the AI's assessment?",
    a: "Every AI result is reviewed by a human claims adjuster before payout. You can also submit additional photos or request a drone inspection through your dashboard. Disputes are resolved within 7 working days.",
  },
  {
    q: "Which crops and states are covered?",
    a: "We currently offer plans for paddy, wheat, cotton, sugarcane, pulses and horticulture across Andhra Pradesh, Telangana, Maharashtra, Karnataka, Punjab and Haryana. New crop types and states are added every quarter.",
  },
  {
    q: "How fast is the payout really?",
    a: "If your claim is approved (most straightforward weather claims are), the amount is disbursed via Razorpay to your linked bank account within 24 hours. Fast, direct, and trackable in your dashboard.",
  },
  {
    q: "Is my land data safe?",
    a: "Yes. All land records, GeoJSON boundaries and personal information are AES-256 encrypted at rest and TLS 1.3 in transit. We never sell data. Access is logged in an immutable audit trail. You can export or delete your data at any time.",
  },
];

function FaqItem({ faq, index }: { faq: (typeof faqs)[number]; index: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!itemRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(itemRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.6,
        delay: index * 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: itemRef.current,
          start: "top 90%",
          toggleActions: "play none none none",
        },
      });
    }, itemRef);

    return () => ctx.revert();
  }, [index]);

  return (
    <motion.div
      ref={itemRef}
      className="bg-card rounded-2xl overflow-hidden border border-white/20 shadow-sm"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left p-6 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
        aria-expanded={isOpen}
      >
        <span className="font-semibold text-foreground pr-4">{faq.q}</span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          className="shrink-0"
        >
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 text-muted-foreground leading-relaxed">
              {faq.a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function FAQ() {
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
    <section id="faq" ref={sectionRef} className="py-24 lg:py-32 bg-muted/40">
      <div className="container mx-auto px-4 max-w-3xl">
        <div ref={headingRef} className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium uppercase tracking-widest mb-4">
            Questions
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-semibold leading-tight text-balance">
            Straight answers,
            <br />
            <span className="gradient-text">no fine print.</span>
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <FaqItem key={i} faq={faq} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
