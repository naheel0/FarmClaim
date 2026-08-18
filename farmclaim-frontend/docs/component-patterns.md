# Component Patterns

## shadcn/ui Components

All UI primitives are in `src/components/ui/`. They follow shadcn conventions:

```tsx
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
```

## Common Patterns

### Page Header
```tsx
import { PageHeader } from "@/components/layout/DashboardShell";

<PageHeader
  title="Page Title"
  subtitle="Description"
  actions={<Button>Action</Button>}
/>
```

### Card Stat
```tsx
import { CardStat } from "@/components/layout/DashboardShell";

<CardStat label="Total farms" value={5} icon={Tractor} accent="amber" />
```

### Status Badges
```tsx
import { StatusBadge, IncidentBadge } from "@/components/shared/badges";

<StatusBadge status="Active" />
<IncidentBadge type="Flood" />
```

### Loading States
```tsx
import { Skeleton } from "@/components/ui/skeleton";

// Card skeleton
<Skeleton className="h-32 rounded-xl" />

// List skeleton
<div className="space-y-3">
  {Array.from({ length: 4 }).map((_, i) => (
    <Skeleton key={i} className="h-24 rounded-xl" />
  ))}
</div>
```

### Empty States
```tsx
<div className="text-center py-10 px-4">
  <div className="h-12 w-12 rounded-full bg-muted mx-auto grid place-items-center mb-3">
    <Sprout className="h-6 w-6 text-muted-foreground" />
  </div>
  <div className="font-medium text-foreground">No items yet</div>
  <div className="text-sm text-muted-foreground mt-1 mb-4">Description here</div>
  <Button>Action</Button>
</div>
```

### Toast Notifications
```tsx
import { toast } from "sonner";

toast.success("Saved successfully");
toast.error("Something went wrong");
```

## File Naming
- PascalCase for component files: `FarmerDashboard.tsx`
- camelCase for utility files: `api.ts`, `store.ts`
- kebab-case for CSS files: `globals.css`

## Import Order
1. React/Next imports
2. Third-party libraries (framer-motion, gsap, recharts, etc.)
3. Local components (`@/components/...`)
4. Local utilities (`@/lib/...`)
5. Types (`@/lib/types`)
