# FarmClaim — AI-Powered Crop Insurance

## Tech Stack
- Next.js 16 (SPA mode, NOT file-based routing)
- TypeScript, Tailwind CSS v4, shadcn/ui
- Zustand for state, GSAP + Framer Motion for animations
- Recharts (charts), Leaflet (maps), SignalR (real-time notifications)

## Architecture

### SPA Router (CRITICAL)
Hash-based routing (#/login, #/dashboard/claims). ALL pages render from `src/app/page.tsx`.
Navigation via `useApp().navigate(path)`. Do NOT use Next.js `<Link>` or file-based routing.
The `useApp()` store holds `route`, `navigate()`, `user`, `login()`, `logout()`.

### Backend
.NET API at `localhost:5161`, proxied via `next.config.ts` rewrites:
- `/api/*` → backend API
- `/swagger/*` → API docs
- `/hangfire/*` → job dashboard
- `/hubs/*` → SignalR hubs

### Auth
JWT token + user object in localStorage (`farmclaim.token`, `farmclaim.user`).
`isTokenExpired()` in `src/lib/api.ts` auto-purges stale tokens.
Cross-tab sync via `storage` event listener in store.

### State Management
Zustand store: `src/lib/store.ts`
- `route` — parsed hash path, params, query
- `user` — current UserDto or null
- `navigate(path)` — sets `window.location.hash`
- `init()` — one-time setup (hash listener, storage sync, token check)

## Key Directories

```
src/
├── app/
│   ├── page.tsx          # SPA entry — all routing happens here
│   ├── layout.tsx        # Root layout (fonts, Toaster)
│   └── globals.css       # Tailwind config, theme, utilities
├── components/
│   ├── landing/          # 12 sections (Hero, Storm, Features, Plans, etc.)
│   ├── farmer/           # Dashboard, Farms, Policies, Claims, Plans, Profile
│   ├── admin/            # AdminDashboard (single 1200+ line file)
│   ├── auth/             # Login, Signup, ForgotPassword, VerifyEmail
│   ├── layout/           # Navbar, DashboardShell
│   ├── shared/           # Badges (StatusBadge, IncidentBadge)
│   └── ui/               # shadcn/ui primitives
└── lib/
    ├── store.ts          # Zustand store + hash router
    ├── api.ts            # Fetch wrapper, JWT, all API functions
    ├── types.ts          # TypeScript interfaces/dtos
    ├── utils.ts          # formatINR, formatDate, cn, etc.
    └── notifications.ts  # SignalR hub connection
```

## Component Patterns

### Landing Sections
Each section in `src/components/landing/` follows this pattern:
- `"use client"` at top
- GSAP ScrollTrigger for entrance animations (`gsap.from` with `toggleActions`)
- Framer Motion `whileInView` for viewport-triggered animations
- NEVER use Framer Motion `useScroll`/`useTransform` — use GSAP instead
- NEVER use `repeat: Infinity` on scroll-linked animations

### Dashboard Pages
Farmer and admin dashboards use `DashboardShell` wrapper:
```tsx
<DashboardShell navItems={navItems} brandLabel="FarmClaim" brandSub="Farmer Console">
  <YourPage />
</DashboardShell>
```

### API Calls
All API calls go through `src/lib/api.ts`:
- `farmerApi.*` — farmer endpoints
- `adminApi.*` — admin endpoints
- `farmsApi.*`, `policiesApi.*`, `claimsApi.*`, `plansApi.*`, `weatherApi.*`

Types in `src/lib/types.ts`.

## Conventions
- Always `"use client"` on components
- GSAP for scroll animations, Framer Motion for hover/viewport only
- Tailwind utilities, no CSS modules
- `cn()` helper from `lib/utils.ts` for conditional classes
- `formatINR()` for currency, `formatDate()` for dates, `formatRelative()` for relative time

## Build & Run
```bash
npm run dev      # Next.js dev server on port 3000
npm run build    # Production build
npm run lint     # ESLint
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
