# FarmClaim

**AI-powered crop insurance & claim management platform for farmers and insurers.**

FarmClaim is a full-stack application that digitizes the entire crop-insurance lifecycle — from registration and policy purchase to AI-assisted claim verification and payout. Farmers file claims with photos of damaged crops; the backend automatically pulls historical weather data for the incident day and runs a Google Gemini vision model to estimate the damage; and admins review the evidence, approve/reject claims, and process payments — all with real-time notifications and a full audit trail.

**Live deployment:** [https://farmclaim.naheel.me](https://farmclaim.naheel.me) · **Case study:** [naheel.me/projects/farmclaim](https://naheel.me/projects/farmclaim)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Demo Insurance Plans](#demo-insurance-plans)
- [Usage](#usage)
- [Screenshots](#screenshots)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Deployment](#deployment)
- [Technical Highlights](#technical-highlights)
- [What I Learned](#what-i-learned)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Overview

Crop insurance claims are traditionally handled on paper or through slow, manual workflows. Verifying that damage actually occurred — and its severity — usually requires an in-person inspector, which means weeks of delay for farmers and high operating costs for insurers.

FarmClaim solves this by providing:

- **Farmers** a self-serve portal to register, geotag their farms on a map, browse insurance plans, buy and manage policies, pay premiums online, and file claims with damage photos.
- **Insurers/admins** a review dashboard to verify claims using **automated evidence**: historical weather at the farm's coordinates on the incident date, plus an **AI damage assessment** (estimated damage percentage, description, and confidence) generated from the uploaded photos.

This replaces manual inspection with reproducible, data-backed verification, making the process faster, cheaper, and more transparent for both sides.

> Non-technical summary: think of it as an online insurance app for farmers — where claims are checked automatically using satellite-weather data and computer vision instead of a human inspector visiting the farm.

---

## Key Features

- **Role-based platform** — separate Farmer and Admin experiences with claim, farm, policy, and user workflows.
- **Secure authentication flow** — email OTP verification, JWT access tokens with rotating refresh tokens stored in HttpOnly cookies, password reset, and secure email change.
- **Farm management with map picker** — farmers geotag their farms using an interactive Leaflet map; coordinates feed the weather verification pipeline.
- **Full policy lifecycle** — browse admin-managed insurance plans, apply for policies (pending approval), renew, cancel, and expire — including **installment-based premium schedules**.
- **Online payment processing** — Razorpay checkout for one-time or installment premiums, with server-side signature-verified webhooks.
- **Automated claim verification**:
  - **Weather analysis** — fetches historical weather (Open-Meteo) for the farm's location on the incident date.
  - **AI damage analysis** — Google Gemini Vision estimates damage percentage, description, and confidence from claim photos (Cloudinary-hosted).
- **Admin claim pipeline** — review → approve/reject → mark paid, with a rich dashboard (KPIs, charts, trends, top farms).
- **Admin controls** — approve/reject/cancel policies, suspend/block/activate users, and browse a full **audit log** of sensitive actions.
- **Real-time notifications** — SignalR pushes claim status, weather, and AI-analysis updates to farmers instantly.
- **Background job engine** — Hangfire processes weather/AI jobs with retries and runs recurring maintenance (policy expiry, token cleanup, expiry reminders, overdue-installment cancellation).
- **Engineering hardening** — rate limiting, structured error middleware, health endpoints (liveness/readiness/DB), audit trail via EF Core interceptor, and Polly-based resilience on external APIs.
- **CI/CD & containerized deployment** — GitHub Actions builds Docker images to GHCR and deploys to Azure Container Apps; a docker-compose file provides a self-hostable stack (SQL Server, reverse proxy, auto-HTTPS).

---

## Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 16 (App Router) · React 19 · TypeScript | Application framework & UI |
| Tailwind CSS 4 · shadcn/ui · Radix UI | Styling & accessible component primitives |
| Zustand | Client-side state & app store |
| TanStack Query · TanStack Table | Server-state caching & data tables |
| React Hook Form · Zod | Form state & schema validation |
| Leaflet / react-leaflet | Interactive farm location picker |
| Recharts | Admin dashboard charts |
| SignalR (@microsoft/signalr) | Real-time notification client |

### Backend
| Technology | Purpose |
|---|---|
| ASP.NET Core 8 Web API (C#) | REST API |
| Clean Architecture (Domain / Application / Infrastructure / API) | Layered, testable design |
| MediatR · CQRS | Command/query separation with pipeline behaviors |
| FluentValidation | Request validation (runs inside the MediatR pipeline) |
| EF Core 8 · SQL Server 2022 / PostgreSQL (Neon) | ORM + separate provider-specific migration sets |
| Hangfire | Background jobs & scheduling |
| SignalR | Real-time notifications |
| Swashbuckle (Swagger/OpenAPI) | Interactive API docs |
| Polly | Retry/resilience for external HTTP calls |
| Custom middleware | Global exception handling & rate limiting |

### Integrations
| Service | Used for |
|---|---|
| Google Gemini (Vision, `gemini-2.0-flash`) | AI crop-damage assessment from claim photos |
| Open-Meteo | Historical weather lookup at incident date & location |
| Razorpay | Premium payments + signed webhooks |
| Cloudinary | Claim image storage/CDN |
| ElasticEmail (SMTP) | Transactional email (welcome, OTP, reset, notifications) |

### DevOps & Tooling
| Technology | Purpose |
|---|---|
| Docker · docker-compose | Multi-stage images for API & frontend; full local stack |
| GitHub Actions | CI/CD to Azure Container Apps via GHCR |
| Azure Container Apps | Hosting backend & frontend |
| Nginx proxy + acme-companion + DuckDNS | Self-host template with automated HTTPS |
| npm / Bun · ESLint (flat config) | Frontend tooling |

---

## Architecture

The backend follows **Clean Architecture** with four projects:

```
FarmClaim.API            HTTP layer: controllers, middleware, SignalR hub
FarmClaim.Application    CQRS features (commands/queries/validators), business rules
FarmClaim.Domain         Entities & enums (no dependencies)
FarmClaim.Infrastructure EF Core, external service implementations, jobs, email
```

Requests flow in through the API layer, are validated by FluentValidation **pipeline behaviors** inside MediatR, executed against `ApplicationDbContext`, and external side-effects (Emails, AI, payments) are dispatched through abstraction interfaces implemented in Infrastructure.

```mermaid
flowchart LR
    subgraph Client
        F[Next.js Frontend<br/>Zustand + React Query + SignalR]
    end

    subgraph API["ASP.NET Core 8 API (FarmClaim.API)"]
        C[Controllers<br/>api/v1/*]
        M[MediatR CQRS +<br/>Validation/Logging behaviors]
        H[SignalR Hub]
        MW[Middleware:<br/>Exceptions · Rate Limiting · JWT]
    end

    subgraph App["Application Layer"]
        FV[FluentValidation Validators]
        SE[Services:<br/>Policy Creation]
        IF[Interfaces: Email, Payment,<br/>AI, Weather, File Storage]
    end

    subgraph Infra["Infrastructure Layer"]
        DB[(SQL Server<br/>EF Core · Hangfire tables)]
        AU[AUDIT Tracker<br/>SaveChanges Interceptor]
        HJ[Hangfire Jobs<br/>Weather · AI · Email · Maintenance]
        RAZ[Razorpay]
        CL[Cloudinary]
        GE[Gemini Vision]
        WM[Open-Meteo]
        EM[ElasticEmail]
    end

    F -->|JSON / Bearer JWT / cookies| C
    F <-->|SignalR notifications| H
    C --> M --> SE
    C --> IF
    M --> FV
    SE --> DB
    HJ --> GE
    HJ --> WM
    HJ --> EM
    IF --> RAZ
    IF --> CL
    RAZ -->|signed webhook| C
```

**How a claim is processed (end to end):**

1. A farmer files a claim (incident type, date, description) on an active policy and uploads damage photos → stored in **Cloudinary**.
2. The API enqueues two **Hangfire** background jobs:
   - *Weather* — fetches Open-Meteo historical data for the farm's coordinates on the incident date.
   - *AI* — downloads the Cloudinary images (host-allowlisted to prevent SSRF) and sends them to **Gemini Vision**, returning estimated damage %, description, and confidence.
3. Results are persisted on the claim; **SignalR** pushes real-time status updates to the farmer.
4. An admin reviews the claim in the dashboard (with the weather & AI evidence), then approves/rejects it and marks it paid.
5. Premiums are collected via **Razorpay**; webhooks are signature-verified before payment state changes.
6. Emails (welcome, OTP, password reset, policy status, claim paid) are queued via Hangfire and sent through **ElasticEmail**.

---

## Project Structure

```
FarmClaim/
├── .github/workflows/            # CI/CD: build → GHCR → Azure Container Apps
├── docker-compose.yml            # Full self-host stack (nginx + certs + app + SQL)
│
├── FarmClaim/                    # .NET backend (slnx solution)
│   ├── FarmClaim.API/
│   │   ├── Controllers/          # api/v1/* (Auth, Claims, Policies, Payments, Admin…)
│   │   ├── Hubs/                 # SignalR NotificationHub
│   │   ├── Middleware/           # Exception handling, rate limiting, Hangfire auth
│   │   ├── Program.cs            # DI, JWT, Hangfire, MediatR, CORS, health checks
│   │   ├── appsettings.json      # Config template (env-secrets kept out of VCS)
│   │   └── Dockerfile
│   ├── FarmClaim.Application/    # CQRS features + FluentValidation + behaviors
│   │   └── Features/
│   │       ├── Auth/ · Claims/ · Farms/ · Farmers/
│   │       ├── InsurancePlans/ · InsurancePolicies/ · Payments/
│   │       └── Admin/ · AuditLogs/ · Notifications/
│   ├── FarmClaim.Domain/         # Entities + enums
│   ├── FarmClaim.Infrastructure/ # EF Core, SQL Server migrations, jobs, email, integrations
│   │   ├── Data/                 # ApplicationDbContext, database provider setup, audit interceptor
│   │   ├── Migrations/           # SQL Server EF Core migrations (existing deployment history)
│   │   ├── Jobs/                 # Weather, AI, maintenance (Hangfire)
│   │   ├── Email/                # Razor templates + SMTP/ElasticEmail + queue
│   │   └── Services/             # Gemini, Weather, Razorpay, Cloudinary, JWT
│   └── FarmClaim.Migrations.PostgreSql/ # PostgreSQL EF Core migrations
│
└── farmclaim-frontend/           # Next.js 16 + React 19 + TypeScript
    ├── public/
    └── src/
        ├── app/                  # Root layout / routes
        ├── components/           # landing, auth, farmer, admin, layout, ui (shadcn)
        └── lib/                  # api client, store (Zustand), notifications, types
```

---

## Getting Started

### Prerequisites

- [.NET SDK 8](https://dotnet.microsoft.com/download/dotnet/8.0)
- A SQL Server instance (SQL Server 2022 / LocalDB) **or** PostgreSQL 14+ (including Neon)
- [Node.js 20+](https://nodejs.org) (Bun optionally used for installs) for the frontend
- [Docker](https://www.docker.com/products/docker-desktop/) + Docker Compose if you want the full stack in one command

### 1. Clone the repository

```bash
git clone https://github.com/naheel0/FarmClaim.git
cd FarmClaim
```

### 2. Run the backend

```bash
cd FarmClaim/FarmClaim.API

# restore packages
dotnet restore

# (optional) apply EF Core migrations explicitly — otherwise the API applies
# pending migrations automatically when running with ASPNETCORE_ENVIRONMENT=Development.
# The app selects the provider and migration set from DatabaseProvider.
dotnet ef database update \
  --project ../FarmClaim.Infrastructure --startup-project ../FarmClaim.Infrastructure

# run with Swagger at http://localhost:5161/swagger
dotnet run --launch-profile http
```

Set the environment variables listed in [Environment Variables](#environment-variables) (startup fails fast if the JWT secret is missing, too short, or a placeholder).

**Switching databases** (configuration only — no code changes):

```bash
# Default: SQL Server (existing behavior; DatabaseProvider defaults to SqlServer)
export DatabaseProvider=SqlServer
export ConnectionStrings__DefaultConnection="Server=localhost,1433;Database=FarmClaimDb;User Id=sa;Password=...;TrustServerCertificate=True;Encrypt=False;"

# PostgreSQL (local, Docker, or Neon)
export DatabaseProvider=PostgreSQL
export ConnectionStrings__PostgreSql="Host=ep-xxxx.region.aws.neon.tech;Database=neondb;Username=neondb_owner;Password=...;SSL Mode=Require;"
```

The connection string can also stay under `ConnectionStrings__DefaultConnection`; a non-empty
provider-specific key (`ConnectionStrings__PostgreSql` / `ConnectionStrings__SqlServer`) takes precedence.
Apply the PostgreSQL migration set when targeting PostgreSQL:

```bash
dotnet ef database update \
  --project FarmClaim/FarmClaim.Migrations.PostgreSql \
  --startup-project FarmClaim/FarmClaim.Migrations.PostgreSql
```

See [DATABASE_COMPATIBILITY.md](DATABASE_COMPATIBILITY.md) for the full compatibility report and Neon notes.

### 3. Run the frontend

```bash
cd farmclaim-frontend

cp .env.example .env.local   # set NEXT_PUBLIC_API_BASE_URL to your API

npm install                  # or: bun install
npm run dev                  # http://localhost:3000
```

> Make sure your API's `AllowedOrigins` includes `http://localhost:3000` (see the API CORS policy in `Program.cs`).

### 4. Run everything with Docker (optional)

Create a `.env` at the repo root with the values from [Environment Variables](#environment-variables), then:

```bash
docker compose up -d --build
```

This starts SQL Server 2022 **and** PostgreSQL 16 (each with a persisted volume), the API, the frontend, an nginx reverse proxy with automatic HTTPS, and (optionally) a DuckDNS updater. The API targets SQL Server by default; set `DATABASE_PROVIDER=PostgreSQL` in `.env` to switch to the bundled PostgreSQL service. Both Hangfire storage backends are created automatically in the selected database.

### Key commands

| Task | Command |
|---|---|
| Run API (dev) | `dotnet run --launch-profile http` |
| Apply migrations (SQL Server) | `dotnet ef database update --project FarmClaim/FarmClaim.Infrastructure --startup-project FarmClaim/FarmClaim.Infrastructure` |
| Apply migrations (PostgreSQL) | `dotnet ef database update --project FarmClaim/FarmClaim.Migrations.PostgreSql --startup-project FarmClaim/FarmClaim.Migrations.PostgreSql` |
| Add SQL Server migration | `dotnet ef migrations add <Name> --project FarmClaim/FarmClaim.Infrastructure --startup-project FarmClaim/FarmClaim.Infrastructure --output-dir Migrations` |
| Add PostgreSQL migration | `dotnet ef migrations add <Name> --project FarmClaim/FarmClaim.Migrations.PostgreSql --startup-project FarmClaim/FarmClaim.Migrations.PostgreSql --output-dir Migrations` |
| Run tests | `dotnet test FarmClaim/FarmClaim.Tests/FarmClaim.Tests.csproj` |
| Run frontend | `npm run dev` |
| Build frontend | `npm run build` |
| Lint frontend | `npm run lint` |
| Full stack (Docker) | `docker compose up -d --build` |

---

## Environment Variables

Sample `.env` file for the root of the repository (used by `docker-compose.yml`):

```bash
# ── Database provider ───────────────────────
# SqlServer (default) or PostgreSQL
DATABASE_PROVIDER=SqlServer

# ── SQL Server ──────────────────────────────
SA_PASSWORD=ChangeMe_StrongPassword_123!

# ── PostgreSQL (used when DATABASE_PROVIDER=PostgreSQL) ──
POSTGRES_USER=farmclaim
POSTGRES_PASSWORD=ChangeMe_StrongPassword_123!
POSTGRES_DB=farmclaim
# For Neon or any external PostgreSQL, override the connection string instead:
# ConnectionStrings__PostgreSql=Host=ep-xxxx.region.aws.neon.tech;Database=neondb;Username=...;Password=...;SSL Mode=Require;

# ── Security ────────────────────────────────
JWT_SECRET=change-me-to-a-random-string-of-at-least-32-chars

# ── AI Vision ───────────────────────────────
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-2.0-flash

# ── File storage ────────────────────────────
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# ── Payments (Razorpay) ─────────────────────
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your-key-secret
RAZORPAY_WEBHOOK_SECRET=your-webhook-secret
RAZORPAY_DUMMY_MODE=false

# ── Email ───────────────────────────────────
EMAIL_PROVIDER=ElasticEmail        # or Smtp
EMAIL_SMTP_HOST=smtp.elasticemail.com
EMAIL_SMTP_PORT=2525
EMAIL_SMTP_USER=your-sender@example.com
EMAIL_SMTP_PASSWORD=your-smtp-password
EMAIL_FROM=your-sender@example.com
EMAIL_DUMMY_MODE=false

# ── (Self-host) Dynamic DNS ─────────────────
DUCKDNS_TOKEN=your-duckdns-token
```

> **Never commit real secrets.** The frontend `.env.example` documents `NEXT_PUBLIC_RAZORPAY_KEY_ID` (public key only) and `NEXT_PUBLIC_API_BASE_URL`. All server-side secrets live in the API configuration or environment variables.

---

## Demo Insurance Plans

FarmClaim seeds a ready-to-display catalogue of **12 illustrative agricultural insurance plans** on startup
(11 active, 1 inactive) through `InsurancePlanSeeder` in `FarmClaim.Infrastructure/Data/Seed`. They are demo
products for the Indian agricultural market offered under the fictional provider **FarmClaim Demo Insurance**
and are **not actual insurer-approved products or government schemes**. Every seeded description, terms block
and the README make this clear.

| Plan | Category | Crop / Asset | Premium / ha (INR) | Sum insured / ha (INR) | Coverage | Eligible area (ha) | Duration | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| Paddy Yield Shield | Crop Insurance | Paddy | 1,200 | 45,000 | 80% | 0.5 - 25 | 6 months | Active |
| Wheat Yield Shield | Crop Insurance | Wheat | 900 | 35,000 | 80% | 0.5 - 25 | 6 months | Active |
| Cotton Yield Shield | Crop Insurance | Cotton | 1,800 | 60,000 | 80% | 1 - 20 | 9 months | Active (3 monthly installments) |
| Sugarcane Yield Shield | Crop Insurance | Sugarcane | 2,200 | 85,000 | 75% | 0.5 - 15 | 12 months | Active (2 quarterly installments) |
| Monsoon Rainfall Shield | Weather-Based Crop Insurance | Paddy | 750 | 30,000 | 90% | 0.5 - 30 | 4 months | Active |
| Heat Stress Weather Shield | Weather-Based Crop Insurance | Wheat | 600 | 28,000 | 90% | 0.5 - 30 | 4 months | Active |
| Dairy & Cattle Livestock Cover | Livestock Insurance | Livestock | 4,500 | 1,20,000 | 85% | 0.5 - 10 | 12 months | Active |
| Tractor & Farm Equipment Cover | Farm Equipment Insurance | Farm Equipment | 3,500 | 80,000 | 90% | 0.5 - 20 | 12 months | Active |
| Farm Property & Barn Cover | Farm Property Insurance | Farm Property | 2,800 | 1,00,000 | 85% | 0.5 - 10 | 12 months | Active |
| Mango & Banana Orchard Cover | Horticulture Insurance | Horticulture | 3,000 | 75,000 | 80% | 0.25 - 10 | 12 months | Active (2 quarterly installments) |
| Soil Health & Land Restoration Cover | Soil and Land Protection Insurance | All Crops | 500 | 20,000 | 70% | 0.5 - 30 | 12 months | Active |
| Pulses Yield Shield | Crop Insurance | Pulses | 700 | 25,000 | 75% | 0.5 - 20 | 6 months | Inactive (status demo) |

Each plan also carries coverage details, exclusions and terms & conditions shown in the plan detail dialog.

**Seeding behaviour**

- Runs automatically at API startup for both SQL Server and PostgreSQL; in Development it runs after auto-migrations.
- Idempotent: stable GUIDs (`d1000000-...-000000000001` ... `000000000012`) and unique plan names mean restarts never duplicate rows.
- Non-destructive: existing rows — including plans renamed, edited, deactivated or soft-deleted by an administrator — are skipped, never overwritten or resurrected.
- Non-crop categories (Livestock, Farm Equipment, Farm Property, Soil and Land Protection) can be purchased for any farm; crop-specific categories still require a matching farm crop type.
- Schema changes are in provider-specific migrations: `AddInsurancePlanDemoDetails` (SQL Server in `FarmClaim.Infrastructure/Migrations`, PostgreSQL in `FarmClaim.Migrations.PostgreSql/Migrations`). Apply the matching migration before deploying.

---

## Usage

**Farmer workflow**

1. **Register** → verify your email with the OTP sent to your inbox.
2. **Add a farm** → pick its location on the map and set the crop type.
3. **Buy insurance** → browse active plans, apply for a policy, then pay the premium (or first installment) via Razorpay once an admin approves it.
4. **File a claim** → select an incident type, date, and description; upload damage photos (up to 5 are AI-analyzed).
5. **Track progress** → watch live updates over SignalR as weather data is fetched and the AI assesses the damage percentage.

**Admin workflow**

1. Open the admin dashboard for an overview (users, policies, claims, premiums collected, claim trends).
2. **Approve/reject/cancel policies** submitted by farmers.
3. **Review claims** using the AI damage estimate and weather snapshot, then `approve` (with amount) or `reject`. `Pay` approved claims.
4. **Manage users** — suspend or block accounts with a recorded reason.
5. **Audit log** — inspect who changed what (with IP, HTTP metadata, old/new values).

---

## Screenshots

### Landing Page
![Landing page](./screenshots/landing.png)

### Weather & Storm Verification
![Storm verification](./screenshots/storm-verification.png)

### Platform Features
![Platform features](./screenshots/features.png)

### Insurance Journey
![Insurance journey](./screenshots/journey.png)

### Insurance Plans
![Insurance plans](./screenshots/plans.png)

### AI Claim Verification
![AI claim verification](./screenshots/ai-verification.png)

---

## API Documentation

Interactive Swagger UI is served at `/swagger` in development. Base path: `/api/v1`.

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/Auth/register` | Create an account (returns verification requirement) | – |
| POST | `/Auth/verify-email` | Confirm email via OTP; issues JWT + refresh-token cookie | – |
| POST | `/Auth/resend-otp` | Re-send verification OTP | – |
| POST | `/Auth/login` | Sign in; returns access token, sets refresh cookie | – |
| POST | `/Auth/refresh` | Rotate refresh token and issue new access token | cookie |
| POST | `/Auth/logout` | Revoke refresh token and clear cookie | Bearer |
| POST | `/Auth/forgot-password` | Send password-reset email | – |
| POST | `/Auth/reset-password` | Reset password with token | – |
| POST | `/Auth/change-email` · `/Auth/confirm-email-change` | Secure email change | Bearer / token |

### Farmer features

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET/PUT | `/Farmers/me` | Read / update own profile | Farmer |
| CRUD | `/Farms` | Manage own farms | Farmer |
| GET | `/InsurancePlans` · `/InsurancePlans/{id}` | Browse insurance plans | Farmer |
| CRUD | `/Policies` · `/Policies/{id}/renew` | Manage own policies & renew | Farmer |
| CRUD | `/Claims` | File, update, delete claims | Farmer |
| POST | `/Claims/{id}/images` · DELETE `/Claims/{id}/images/{imageId}` | Upload/remove damage photos | Farmer |
| GET | `/Claims/{id}/timeline` | Claim status history | Farmer |
| GET | `/Weather/current?lat=&lon=` | Current weather snapshot | Farmer |
| GET | `/Payments/policy/{policyId}` | Payment history for a policy | Farmer |

### Payments

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/Payments/create-order/{policyId}` | Create a Razorpay order (one-time or installment) | Farmer |
| POST | `/Payments/verify` | Verify a completed payment server-side | Farmer |
| POST | `/Payments/webhook` | Razorpay-signed webhook → updates payment state | signature |
| GET | `/config/razorpay-key` | Public Razorpay key for checkout | – |

### Admin

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/Admin/Dashboard` | Aggregated KPIs and charts | Admin |
| GET | `/Admin/Claims` · `/Admin/Claims/{id}` | List/detail claims (filters, search) | Admin |
| PUT | `/Admin/Claims/{id}/review` · `.../approve` · `.../reject` · `.../pay` | Claim pipeline | Admin |
| POST | `/Admin/Claims/{id}/reprocess` | Re-run weather/AI verification | Admin |
| GET | `/Admin/Policies` | List policies | Admin |
| PUT | `/Admin/Policies/{id}/approve` · `.../reject` · `.../cancel` | Policy moderation | Admin |
| CRUD | `/Admin/Plans` · `.../{id}/activate` · `.../{id}/deactivate` | Manage insurance plans | Admin |
| GET | `/Admin/Users` · `/Admin/Users/{id}` | List/detail users | Admin |
| PATCH | `/Admin/Users/{id}/suspend` · `.../block` · `.../activate` | User moderation | Admin |
| GET | `/Admin/AuditLogs` · `/Admin/AuditLogs/{id}` | Audit trail | Admin |

### Example — Create a claim

```http
POST /api/v1/Claims
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "policyId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "incidentType": "Flood",
  "incidentDate": "2026-07-24T00:00:00Z",
  "description": "Heavy rain flooded 2 acres of rice field"
}
```

```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c1d479",
  "policyId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "incidentType": "Flood",
  "status": "Pending",
  "weatherStatus": "Pending",
  "aiAnalysisStatus": "Pending"
}
```

### Example — Verify a claim review

```http
PUT /api/v1/Admin/Claims/{claimId}/approve
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{ "approvedAmount": 15000, "adminNotes": "Weather + AI evidence verified" }
```

---

## Testing

```bash
# Unit tests (EF InMemory) - always run
dotnet test FarmClaim/FarmClaim.Tests/FarmClaim.Tests.csproj

# Full suite including real SQL Server + PostgreSQL integration tests
export FARMCLAIM_TEST_SQLSERVER="Server=localhost,1433;Database=master;User Id=sa;Password=...;TrustServerCertificate=True;Encrypt=False;"
export FARMCLAIM_TEST_POSTGRES="Host=localhost;Port=5432;Database=farmclaim;Username=farmclaim;Password=...;"
export FARMCLAIM_REQUIRE_INTEGRATION_TESTS=1
dotnet test FarmClaim/FarmClaim.Tests/FarmClaim.Tests.csproj
```

The integration suite creates throwaway databases for both engines, applies each provider's real EF Core migrations, and exercises the audit interceptor, type mappings (DateTime/decimal/Guid/long JSON), filtered indexes, transactions, optimistic concurrency, provider-sensitive LINQ handlers (dashboard, searches), auth/refresh tokens, payment verification/webhooks, maintenance jobs, and Hangfire storage (background processing, retries, recurring jobs). Without the two test connection strings the integration tests are skipped; `FARMCLAIM_REQUIRE_INTEGRATION_TESTS=1` fails instead of skipping so CI cannot silently miss a provider.

---

## Deployment

The repository ships with two deployment paths:

**1. Cloud CI/CD (used for the live deployment)**

A GitHub Actions workflow (`.github/workflows/deploy.yml`) runs on every push to `main`:

1. Builds the backend and frontend as Docker images and pushes them to **GHCR** (`ghcr.io/naheel0/farmclaim-backend` / `farmclaim-frontend`).
2. Authenticates to Azure (`AZURE_CREDENTIALS` secret) and updates the **Azure Container Apps** environments.
   When the repository secret `NEON_CONNECTION_STRING` is present, the backend job also stores it as the Container App secret `neon-conn` and sets `DatabaseProvider=PostgreSQL` + `ConnectionStrings__PostgreSql=secretref:neon-conn`; remove that secret (or set it to empty) to keep SQL Server.
3. Verifies the deployment by curling the API health endpoint.

**2. Self-hosted template**

`docker-compose.yml` runs the whole platform on a single host:

- `nginx-proxy` + `acme-companion` → reverse proxy with automatic **Let's Encrypt** certificates.
- Frontend + backend app containers.
- **SQL Server 2022** and **PostgreSQL 16**, each with a persisted volume. Select one with `DATABASE_PROVIDER` (default `SqlServer`).
- Optional **DuckDNS** container for dynamic-DNS hosts.

---

## Technical Highlights

The engineering decisions this project demonstrates:

- **Security**
  - JWT access tokens with **rotating refresh tokens stored in HttpOnly, Secure, SameSite cookies**; single-flight refresh on the client to avoid refresh storms.
  - Startup **fail-fast validation** that rejects placeholder/short JWT secrets in production.
  - **SSRF protection** in the AI pipeline — Gemini can only download images from an allowlisted host (`res.cloudinary.com`) and validates magic bytes to detect MIME types.
  - **Razorpay webhook** signature verification before any payment state changes.
  - Rate limiting (fixed-window, global policy) and structured 401/403/429/500 responses via custom middleware.
  - **Full audit trail** captured automatically with an EF Core `SaveChangesInterceptor` (actor, IP, HTTP metadata, old/new values).
- **Architecture & design**
  - Clean Architecture with **CQRS + MediatR**, plus `ValidationBehavior` and `LoggingBehavior` pipeline concerns kept out of controllers.
  - **Unit-of-Work + domain-driven entities** with string-based progress states (weather/AI) for idempotent retries.
  - Existing SQL Server migration history preserved; a separate PostgreSQL migration set lives in `FarmClaim.Migrations.PostgreSql` (database selection is config-only via `DatabaseProvider`).
- **Reliability & background processing**
  - **Hangfire jobs** with `AutomaticRetry` backoff and `DisableConcurrentExecution` locks for Gemini processing; failed jobs are marked `Failed` (not rethrown) so an admin can re-process instead of wedging the queue.
  - **Polly retry/backoff** (with 429 handling) around all external HTTP calls.
  - Safe client retry semantics — only `GET`/`HEAD` requests are retried, avoiding duplicate policies, claims, and charges.
- **Integrations**
  - Three real third-party APIs behind clean interfaces: Gemini Vision, Open-Meteo, Razorpay — plus Cloudinary storage and ElasticEmail delivery, all swappable by DI registration.
  - Email rendered from **Razor templates** and queued through Hangfire for reliable delivery.
- **Observability**
  - Liveness, readiness (`/health/detail`, admin-only), and DB health endpoints wired to Docker `HEALTHCHECK` and the deployment pipeline.
- **UI/UX**
  - Responsive dashboards with **Recharts** visualizations, form validation via **React Hook Form + Zod**, map-based location picking, and **real-time SignalR** notifications.

---

## What I Learned

Building FarmClaim taught me how the pieces of a production-grade full-stack system fit together:

- **Designing an async verification pipeline** — scheduling weather/AI work as durable background jobs with retries, timeouts, and idempotent status transitions rather than blocking HTTP requests.
- **Security as a first-class concern** — SSRF allowlisting, webhook signature checks, HttpOnly cookie handling, token rotation, and fail-fast secret validation.
- **Wrapping third-party services** — putting Gemini, Open-Meteo, Razorpay, Cloudinary, and email providers behind stable interfaces so the domain logic never depends on a vendor.
- **CQRS + Clean Architecture at a real scale** — keeping controllers thin, validation in the pipeline, and business rules in the Application layer.
- **Monitoring and robustness** — health checks, rate limiting, structured error responses, and retry policies with safe retry semantics.
- **Shipping** — containerizing a .NET + Next.js monorepo and automating deployment with CI/CD end to end.

---

## Future Improvements

> Planned ideas — **not** yet implemented.

- **Automated test suite** — xUnit unit + integration tests for the Application/Infrastructure layers (highest priority).
- **Observability** — OpenTelemetry tracing/metrics, structured logging to a central sink, and error alerting.
- **Caching** — response caching for plan lists and dashboard aggregates to reduce DB load.
- **Notification channels** — in-app push plus email/policy reminders for state changes beyond claims.
- **Admin UX** — bulk claim/policy actions and richer filtering.
- **Multi-tenancy** — support multiple insurer organizations within one deployment.
- **Localization** — multilingual interface for farmers.
- **Fraud heuristics** — flag claims whose incident date lacks severe weather AND low AI confidence.

---

## Author

**Naheel Muhammed PK**

- GitHub: [naheel0](https://github.com/naheel0)
- LinkedIn: [Naheel Muhammed](https://www.linkedin.com/in/naheel-muhammed)
- Portfolio: [naheel.me](https://naheel.me)
- Email: [hello@naheel.me](mailto:hello@naheel.me)