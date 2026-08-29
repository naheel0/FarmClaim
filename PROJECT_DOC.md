# FarmClaim - Project Documentation

## Overview

FarmClaim is an AI-powered crop insurance and claim management platform that digitizes the entire crop-insurance lifecycle for farmers and insurers. It replaces manual, paper-based inspections with automated, data-backed verification using AI vision and weather data.

**Live URL:** https://farmclaim.naheel.me  
**GitHub:** https://github.com/naheel0/FarmClaim.git

---

## Tech Stack

### Frontend
- **Next.js 16** (App Router, SPA with hash-based routing)
- **React 19** + **TypeScript 5**
- **Tailwind CSS 4** + **shadcn/ui** + **Radix UI**
- **Zustand** (state management)
- **Leaflet / react-leaflet** (farm location picker)
- **Recharts** (admin dashboard charts)
- **GSAP** + **Framer Motion** (animations)
- **SignalR** (real-time notifications)

### Backend
- **ASP.NET Core 8** (C#) Web API
- **Clean Architecture** (Domain / Application / Infrastructure / API)
- **MediatR** + **CQRS** with **FluentValidation**
- **EF Core 8** + **SQL Server 2022**
- **Hangfire** (background jobs)
- **SignalR** (real-time push)

### External Services
- **Google Gemini Vision** - AI crop-damage assessment from claim photos
- **Open-Meteo** - Historical weather lookup
- **Razorpay** - Premium payments & webhooks
- **Cloudinary** - Claim image storage/CDN
- **ElasticEmail** - Transactional emails

### DevOps
- **Docker** + **Docker Compose**
- **GitHub Actions** (CI/CD)
- **Azure Container Apps** (hosting)
- **Nginx** + **acme-companion** (reverse proxy with HTTPS)

---

## Project Structure

```
FarmClaim/
├── FarmClaim/                        # .NET Backend
│   ├── FarmClaim.API/               # HTTP layer, controllers, middleware, SignalR hub
│   ├── FarmClaim.Application/       # Business logic, CQRS features, validators
│   ├── FarmClaim.Domain/            # Entities & enums
│   └── FarmClaim.Infrastructure/    # EF Core, migrations, external services
│
├── farmclaim-frontend/              # Next.js Frontend
│   └── src/
│       ├── app/page.tsx             # SPA entry (all routing)
│       ├── components/              # Landing, Farmer, Admin, Auth, UI components
│       └── lib/                     # API client, store, types, utilities
│
├── docker-compose.yml               # Full self-host stack
├── .github/workflows/deploy.yml    # CI/CD pipeline
└── README.md                        # Full project documentation
```

---

## Key Features

### For Farmers
- Registration with email OTP verification
- Farm geotagging with interactive map
- Browse & purchase insurance policies
- Pay premiums online via Razorpay
- File claims with damage photos (up to 5, AI-analyzed)
- Real-time claim status tracking via SignalR

### For Admins/Insurers
- Dashboard with aggregated KPIs & charts
- Claim review with AI damage estimate + weather data
- Approve/reject claims with amount & reason
- Policy moderation (approve/reject/cancel)
- Insurance plan CRUD
- User management (suspend/block/activate)
- Full audit trail of all sensitive actions

---

## Getting Started

### Prerequisites
- .NET SDK 8
- SQL Server (or LocalDB)
- Node.js 20+
- Docker + Docker Compose (optional)

### Backend Setup
```bash
cd FarmClaim/FarmClaim.API
dotnet restore
dotnet ef database update
dotnet run --launch-profile http   # API at http://localhost:5161
```

### Frontend Setup
```bash
cd farmclaim-frontend
cp .env.example .env.local
npm install
npm run dev                         # Frontend at http://localhost:3000
```

### Docker (Full Stack)
```bash
# Create .env at repo root with all secrets, then:
docker compose up -d --build
```

---

## Environment Variables

### Backend / Docker (.env at repo root)
| Variable | Description |
|---|---|
| `SA_PASSWORD` | SQL Server password |
| `JWT_SECRET` | At least 32 characters |
| `GEMINI_API_KEY` | Google Gemini Vision API key |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook secret |
| `EMAIL_*` | SMTP email settings (host, port, user, password, from) |
| `DUCKDNS_TOKEN` | DuckDNS token (for self-host DNS) |

### Frontend (.env.local)
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend API URL |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public Razorpay key |

---

## Useful Commands

| Task | Command |
|---|---|
| Run API (dev) | `dotnet run --launch-profile http` |
| Apply migrations | `dotnet ef database update` |
| Run frontend dev | `npm run dev` |
| Build frontend | `npm run build` |
| Lint frontend | `npm run lint` |
| Full stack (Docker) | `docker compose up -d --build` |

---

## Architecture Highlights

- **Clean Architecture**: Domain has no dependencies; Application contains business logic; Infrastructure implements external services; API handles HTTP.
- **CQRS with MediatR**: Commands and queries are separated with FluentValidation pipeline behaviors and logging.
- **Async Claim Verification**: Hangfire background jobs fetch weather data and run Gemini Vision analysis with retries and idempotent status transitions.
- **Security**: SSRF protection, webhook signature verification, rate limiting, fail-fast JWT secret validation.
- **Audit Trail**: Automatically captured via EF Core SaveChangesInterceptor.
- **Real-time Updates**: SignalR for live claim status notifications to farmers.
