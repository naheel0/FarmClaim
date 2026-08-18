"use client";

import { Hero } from "./Hero";
import { StatsBar } from "./StatsBar";
import { Storm } from "./Storm";
import { Features } from "./Features";
import { Journey } from "./Journey";
import { Plans } from "./Plans";
import { AISection } from "./AISection";
import { Testimonials } from "./Testimonials";
import { CTA } from "./CTA";
import { FAQ } from "./FAQ";
import { Footer } from "./Footer";
import { Navbar } from "@/components/layout/Navbar";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <StatsBar />
      <Storm />
      <Features />
      <Journey />
      <Plans />
      <AISection />
      <Testimonials />
      <CTA />
      <FAQ />
      <Footer />
    </div>
  );
}
