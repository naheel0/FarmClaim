---
name: landing-sections
description: Patterns and conventions for editing FarmClaim landing page components
---

## Landing Page Sections

All 12 sections live in `src/components/landing/`. The landing page renders them in order via `LandingPage.tsx`.

### Section Order
1. Hero.tsx — Full viewport, parallax background, text split animation
2. StatsBar.tsx — Animated counters, floating card
3. Storm.tsx — Rain animation, weather icons, data points
4. Features.tsx — 6-card grid with hover effects
5. Journey.tsx — Horizontal scroll with GSAP pin
6. Plans.tsx — 3 pricing cards
7. AISection.tsx — Split layout (image + content)
8. Testimonials.tsx — 3 testimonial cards
9. CTA.tsx — Full-width banner with background image
10. FAQ.tsx — Accordion items
11. Footer.tsx — Static footer

### Animation Rules

**DO:**
- GSAP ScrollTrigger for entrance animations (`gsap.from` with `toggleActions: "play none none none"`)
- Framer Motion `whileInView` with `viewport: { once: true }` for one-time reveals
- Framer Motion `whileHover` for interactive hover effects
- GSAP for scroll-linked parallax (via `ScrollTrigger` with `scrub: true`)

**DON'T:**
- Framer Motion `useScroll`/`useTransform` — causes double scroll tracking with GSAP
- `repeat: Infinity` on scroll-linked animations — wastes CPU
- `backdrop-filter: blur()` on landing sections — expensive GPU operation
- Multiple animation libraries on the same element

### Component Pattern

Every landing section follows this structure:

```tsx
"use client";

import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function SectionName() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(contentRef.current!.children, {
        opacity: 0,
        y: 40,
        duration: 1,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: contentRef.current,
          start: "top 70%",
          toggleActions: "play none none none",
        },
      });
    }, contentRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div ref={contentRef}>
          {/* Content here */}
        </div>
      </div>
    </section>
  );
}
```

### Known Heavy Components

- **Storm.tsx**: 20 rain drops (Framer Motion), content parallax (GSAP ScrollTrigger)
- **Hero.tsx**: GSAP parallax + text split animation (word-by-word reveal)
- **Journey.tsx**: GSAP horizontal scroll with `pin: true` and `scrub: 1`
- **StatsBar.tsx**: GSAP counter animation triggered by Framer Motion `useInView`

### Modifying Sections

When editing a landing section:
1. Check if the section uses GSAP or Framer Motion for scroll animations
2. Keep consistent with existing patterns
3. Never add `repeat: Infinity` to scroll-linked animations
4. Test by scrolling — animations should play once on enter, not loop
