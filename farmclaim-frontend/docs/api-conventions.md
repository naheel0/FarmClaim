# API Conventions

## API Layer

All API calls go through `src/lib/api.ts`. The file exports:

### Auth Functions
```tsx
getToken()           // Get JWT from localStorage
setToken(t)          // Set/clear JWT
getStoredUser()      // Get user from localStorage
setStoredUser(u)     // Set/clear user
isTokenExpired()     // Check if token is expired
```

### API Clients

Each domain has its own API client object:

```tsx
// Farmer endpoints
farmerApi.me()                          // GET /api/v1/Farmers/me
farmerApi.updateProfile(data)           // PUT /api/v1/Farmers/profile

// Farm endpoints
farmsApi.list()                         // GET /api/v1/Farms
farmsApi.create(data)                   // POST /api/v1/Farms
farmsApi.update(id, data)              // PUT /api/v1/Farms/{id}
farmsApi.delete(id)                    // DELETE /api/v1/Farms/{id}

// Policy endpoints
policiesApi.list()                      // GET /api/v1/Policies
policiesApi.get(id)                    // GET /api/v1/Policies/{id}
policiesApi.create(data)               // POST /api/v1/Policies

// Claim endpoints
claimsApi.list()                        // GET /api/v1/Claims
claimsApi.get(id)                      // GET /api/v1/Claims/{id}
claimsApi.create(data)                 // POST /api/v1/Claims
claimsApi.uploadPhotos(id, files)      // POST /api/v1/Claims/{id}/photos

// Plan endpoints
plansApi.list()                         // GET /api/v1/Plans
plansApi.get(id)                       // GET /api/v1/Plans/{id}

// Admin endpoints
adminApi.dashboard()                    // GET /api/v1/Admin/dashboard
adminApi.listClaims(page, size, filters) // GET /api/v1/Admin/claims
adminApi.getClaim(id)                  // GET /api/v1/Admin/claims/{id}
adminApi.approveClaim(id, amount)      // POST /api/v1/Admin/claims/{id}/approve
adminApi.rejectClaim(id, reason)       // POST /api/v1/Admin/claims/{id}/reject
adminApi.payClaim(id, reference)       // POST /api/v1/Admin/claims/{id}/pay
adminApi.listUsers(filters)            // GET /api/v1/Admin/users
adminApi.listPlans(filters)            // GET /api/v1/Admin/plans

// Weather endpoints
weatherApi.current(lat, lon)           // GET /api/v1/Weather/current
```

### Request Pattern

The API layer handles:
- JWT token in `Authorization: Bearer <token>` header
- Automatic token refresh on 401
- Credentials included for refresh endpoint (`credentials: "include"`)
- Error handling via `ApiError` class with status code

```tsx
// How requests work internally
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  // ... error handling, token refresh on 401
  return res.json();
}
```

### Error Handling

```tsx
import { toast } from "sonner";

try {
  await claimsApi.create(data);
  toast.success("Claim filed successfully");
} catch (err) {
  toast.error(err instanceof Error ? err.message : "Failed to file claim");
}
```

### Types

All DTOs are in `src/lib/types.ts`:

```tsx
import type {
  UserDto,
  FarmerProfileDto,
  FarmResponseDto,
  PolicyResponseDto,
  ClaimResponseDto,
  InsurancePlanDto,
  AdminDashboardDto,
  CreateClaimRequestDto,
  CreateFarmRequestDto,
  CreatePlanRequestDto,
  PagedResult,
} from "@/lib/types";
```

### Paged Results

Admin list endpoints return `PagedResult<T>`:
```tsx
interface PagedResult<T> {
  items: T[];
  totalPages: number;
  totalCount: number;
}
```

Usage:
```tsx
const result = await adminApi.listClaims(page, 20, { status: "Pending" });
setClaims(result.items);
setTotalPages(result.totalPages);
```

### SignalR Real-Time

Real-time notifications via `src/lib/notifications.ts`:
```tsx
import { startHub, onClaimStatusChanged } from "@/lib/notifications";

// Connect to hub
startHub();

// Listen for events
onClaimStatusChanged((claimId, newStatus) => {
  // Handle real-time update
});
```

Hub endpoint: `/hubs/notifications` (proxied to backend)
