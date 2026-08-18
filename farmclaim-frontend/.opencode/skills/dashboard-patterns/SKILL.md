---
name: dashboard-patterns
description: Patterns for editing farmer and admin dashboard components
---

## Dashboard Structure

### Farmer Dashboard (`src/components/farmer/FarmerDashboard.tsx`)
Wraps all farmer pages in `DashboardShell`. Sub-pages:
- `OverviewPage` — stats, chart, weather widget, recent claims/policies
- `FarmsPage` — CRUD for farm records
- `PoliciesPage` — list/detail of insurance policies
- `ClaimsPage` — file claims, view status, upload photos
- `PlansBrowsePage` — browse available insurance plans
- `ProfilePage` — farmer profile management

### Admin Dashboard (`src/components/admin/AdminDashboard.tsx`)
Single 1200+ line file. Sub-pages:
- `AdminOverviewPage` — stats, charts (Area, Pie, Bar), top farms
- `AdminClaimsPage` — list/detail/review/approve/reject/pay claims
- `AdminPlansPage` — CRUD for insurance plans
- `AdminUsersPage` — user management (suspend, activate, block)
- `AdminAuditPage` — audit log viewer
- `AdminPoliciesPage` — policy management

### DashboardShell Pattern
```tsx
import { DashboardShell, PageHeader, CardStat, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Overview", path: "/dashboard/overview", icon: LayoutDashboard },
  { label: "My Farms", path: "/dashboard/farms", icon: Tractor },
];

export function MyDashboard() {
  return (
    <DashboardShell navItems={navItems} brandLabel="FarmClaim" brandSub="Farmer Console">
      <MyRouter />
    </DashboardShell>
  );
}
```

### Sub-Page Pattern
```tsx
function MyPage() {
  const route = useApp((s) => s.route);
  const path = route.path;

  // Route to detail view if ID present
  const detailId = route.params.id;
  if (detailId) return <DetailView id={detailId} />;

  // List view
  return (
    <div>
      <PageHeader title="My Page" subtitle="Description" actions={<Button>Action</Button>} />
      {/* Content */}
    </div>
  );
}
```

## API Pattern

All API calls go through `src/lib/api.ts`:
```tsx
import { farmerApi, adminApi, farmsApi, policiesApi, claimsApi, plansApi, weatherApi } from "@/lib/api";

// Farmer endpoints
const profile = await farmerApi.me();
const farms = await farmsApi.list();

// Admin endpoints
const dashboard = await adminApi.dashboard();
const claims = await adminApi.listClaims(page, pageSize, { status, searchTerm });
```

Types in `src/lib/types.ts`:
```tsx
import type { ClaimResponseDto, FarmResponseDto, PolicyResponseDto } from "@/lib/types";
```

## Chart Pattern

Recharts with `ResponsiveContainer`:
```tsx
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

<ResponsiveContainer width="100%" height={280}>
  <AreaChart data={monthlyData}>
    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
    <XAxis dataKey="month" stroke="#78716c" fontSize={12} tickLine={false} axisLine={false} />
    <YAxis stroke="#78716c" fontSize={12} tickLine={false} axisLine={false} />
    <Tooltip contentStyle={{ background: "white", border: "1px solid #e7e5e4", borderRadius: 12, fontSize: 12 }} />
    <Area type="monotone" dataKey="value" stroke="#16a34a" strokeWidth={2} fill="url(#gradient)" />
  </AreaChart>
</ResponsiveContainer>
```

## Utility Functions

```tsx
import { cn, formatDate, formatINR, formatRelative, formatNumber, initials } from "@/lib/utils";
```

## Form Pattern

Use `react-hook-form` with `zod` resolver:
```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({ name: z.string().min(1) });

const form = useForm<z.infer<typeof schema>>({
  resolver: zodResolver(schema),
});
```
