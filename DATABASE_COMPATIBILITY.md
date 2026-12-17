# FarmClaim - SQL Server / PostgreSQL Compatibility Report

FarmClaim now runs on **both Microsoft SQL Server and PostgreSQL** from the same application code,
the same `ApplicationDbContext`, the same entity models and the same CQRS handlers.
The database is selected through configuration only:

```bash
# SQL Server (default - existing deployments need no change)
DatabaseProvider=SqlServer
ConnectionStrings__DefaultConnection="Server=...;Database=FarmClaimDb;..."

# PostgreSQL / Neon
DatabaseProvider=PostgreSQL
ConnectionStrings__PostgreSql="Host=...;Database=...;Username=...;Password=...;SSL Mode=Require;"
```

`DatabaseProvider` defaults to `SqlServer` when omitted, so existing SQL Server environments continue
to work without any configuration change. A non-empty `ConnectionStrings:PostgreSql` or
`ConnectionStrings:SqlServer` takes precedence over `ConnectionStrings:DefaultConnection`;
otherwise `DefaultConnection` is used for the selected provider.

---

## 1. Audit Findings and Fixes

| # | Area | SQL Server-specific code found | Resolution |
|---|---|---|---|
| 1 | DbContext registration (`Program.cs`) | Hard-coded `UseSqlServer(...)` | Added `DatabaseConfiguration.ConfigureFarmClaimDatabase(provider, connectionString)` selecting `UseSqlServer` or `UseNpgsql`, with provider-specific migrations assembly and retry-on-failure strategy. |
| 2 | Hangfire storage (`Program.cs`) | Hard-coded `UseSqlServerStorage(...)` | Provider switch: `UseSqlServerStorage` (existing options preserved) or `UsePostgreSqlStorage` (`Hangfire.PostgreSql`, schema `hangfire`, `PrepareSchemaIfNecessary = true`, 60s queue poll for Neon serverless). Recurring jobs, retry attributes and background server are unchanged and storage-agnostic. |
| 3 | Column types in entity attributes/configs | `[Column(TypeName = "nvarchar(max)")]`, `nvarchar(n)`, `IsUnicode(false)` on long text | Removed SQL Server type names from shared entities/configurations; long text maps to `nvarchar(max)` on SQL Server and `text` on PostgreSQL via EF conventions. Fixed-length strings use `HasMaxLength`/`[MaxLength]` (mapping to `nvarchar(n)` / `character varying(n)`). |
| 4 | Column types | `[Column(TypeName = "uniqueidentifier")]` on `InsurancePolicy` FKs | Removed; both providers map `Guid` natively (`uniqueidentifier` / `uuid`). |
| 5 | Decimal precision | `decimal(18, 2)` / `decimal(5, 2)` | Kept: both SQL Server and PostgreSQL accept these type names (`decimal` / `numeric`). No precision change; round-trip tests cover 16 integer digits + 2 decimals. |
| 6 | Optimistic concurrency (`InsurancePolicy.RowVersion`) | `[Timestamp]` + `.IsRowVersion()` (`rowversion`, SQL Server-only) | `[Timestamp]` removed from the shared entity. SQL Server keeps `.IsRowVersion()` (native `rowversion`). PostgreSQL maps `RowVersion` to `bytea` as an application-rotated concurrency token: `Guid.NewGuid().ToByteArray()` is written on add/update so EF includes the original value in `UPDATE ... WHERE RowVersion = @original`. Verified `DbUpdateConcurrencyException` and refresh/retry on both engines. |
| 7 | Filtered unique indexes | `HasFilter("[IsDeleted] = 0")` on `InsurancePlans.Name`; snapshot had `[ReceiptNumber] IS NOT NULL` on `Payments.ReceiptNumber` but current config had drifted | Filter syntax is now configured per provider in `ApplicationDbContext.OnModelCreating`: `[IsDeleted] = 0` / `"IsDeleted" = false` and `[ReceiptNumber] IS NOT NULL` / `"ReceiptNumber" IS NOT NULL`. Restoring the receipt filter also removed pre-existing SQL Server model drift (no new SQL Server migration needed). Verified soft-delete name reuse and multiple `NULL` receipts on both engines. |
| 8 | DateTime handling | SQL Server `datetime2` accepts any `DateTime.Kind`; Npgsql `timestamptz` rejects `Unspecified`/`Local` values | On PostgreSQL only, all `DateTime`/`DateTime?` properties use `timestamp with time zone` plus an EF value converter that normalizes values to UTC on write and marks them UTC on read. This also makes query parameters parsed from JSON/dates safe. SQL Server mapping stays `datetime2`. |
| 9 | Provider-sensitive LINQ | `GetMyClaimsQueryHandler` used `c.IncidentType.ToString().ToLower().Contains(term)`, which EF Core cannot translate (failed on SQL Server during integration tests; was a pre-existing bug) | Pre-parse the matching `IncidentType` in memory (same pattern already used by `GetAllClaimsQueryHandler`) and compare the enum directly. Dashboard `GroupBy` aggregates, enum `ToString()` in projections, date `Year`/`Month`, `ToLower().Contains`, `ExecuteDeleteAsync`, `SumAsync`, etc. were exercised against both engines and pass. |
| 10 | Raw SQL / provider APIs | No `FromSqlRaw`, `ExecuteSqlRaw`, SQL Server functions or stored procedures in application code. `ExecuteDeleteAsync` used for audit retention. | Nothing to replace; `ExecuteDeleteAsync` is provider-agnostic and tested on both. |
| 11 | Migrations | Single SQL Server migration set in `FarmClaim.Infrastructure/Migrations` | SQL Server set kept **unchanged** in place (same migration IDs/assembly for existing deployments). New PostgreSQL migration set lives in the `FarmClaim.Migrations.PostgreSql` project (initial migration generated from the shared model). Runtime picks the migrations assembly from `DatabaseProvider`; design-time factories were added for both sets. EF model cache key now includes the EF provider name so both models can coexist in one process (integration tests). |
| 12 | Audit interceptor | None SQL Server-specific (uses EF `ChangeTracker` + `System.Text.Json`) | Works unchanged on both. Integration tests verify create/update/delete audit rows, JSON old/new values, actor metadata, long JSON payloads and absence of `AuditLog` recursion. |
| 13 | Transactions | `UnitOfWork` already wraps actions in `CreateExecutionStrategy` + transaction | Unchanged; works with both providers' retry execution strategies. Commit/rollback tested on both. |
| 14 | Auth / JWT / refresh tokens / password hashing | Application-level (`PasswordHasher<User>`, `JwtService`, `RefreshTokens` table) | Unchanged; register/login/refresh-token rotation tested against both providers. |
| 15 | Razorpay payments / verification / webhooks | Application-level; `WebhookEvents` payload stored as long text | Unchanged; payment verification and webhook capture/idempotency/unique event ID tested on both. |
| 16 | SignalR, Gemini, Cloudinary, Open-Meteo, email | No database coupling; unchanged registrations/services | Preserved as-is. |
| 17 | Startup migration / initialisation | Development auto-migration already existed; ran the SQL Server assembly only | Still runs in Development using the selected provider's migrations assembly; verified both providers start, migrate and schedule recurring jobs. There is no production seed-data routine in the codebase; registration/OTP flows create data as before. |
| 18 | Startup Sentry configuration | `o.Dsn = Environment.GetEnvironmentVariable("SENTRY_DSN")` passed `null` when unset, making `Sentry.AspNetCore` throw during host build (blocked local/Docker startup) | Defaults to `string.Empty` (Sentry's documented way to disable itself), so the API starts without a Sentry DSN. |
| 19 | Docker / CI / docs | Compose had SQL Server only; CI ran unit tests without databases | Compose now includes PostgreSQL 16 alongside SQL Server 2022 and selects via `DATABASE_PROVIDER`. CI test job now provisions both SQL Server and PostgreSQL services and requires the dual-provider integration suite. README / PROJECT_DOC updated. |

### Intentionally preserved provider differences

- **String collation**: SQL Server default collation is case-insensitive; PostgreSQL is case-sensitive.
  Application code already lowercases email addresses on register/login/change and uses `ToLower()` for
  search comparisons, so behaviour is consistent for existing queries. The `Users.Email` unique index is
  enforced on the stored lowercase value.
- **Timestamp precision**: SQL Server `datetime2` stores 100 ns ticks; PostgreSQL `timestamptz` stores
  microseconds. The API serialises timestamps to milliseconds, and tests cover millisecond-aligned values.
- **RowVersion mechanics**: SQL Server updates `rowversion` on every SQL UPDATE (including
  `ExecuteUpdate`); the PostgreSQL token is rotated by EF `SaveChanges`. No production code path modifies
  `InsurancePolicy` through `ExecuteUpdate`, so optimistic concurrency behaves the same for all handlers.
- **Hangfire schema**: PostgreSQL uses the `hangfire` schema; SQL Server keeps the default `dbo` tables
  (existing deployments untouched).

---

## 2. Migrations

Existing SQL Server migrations were **not modified**; `dotnet ef migrations has-pending-model-changes`
reports no model changes for SQL Server after the refactor, so existing databases continue to match the
model without a new SQL Server migration.

PostgreSQL uses its own migration assembly and model snapshot:

```bash
# SQL Server (existing)
dotnet ef database update \
  --project FarmClaim/FarmClaim.Infrastructure \
  --startup-project FarmClaim/FarmClaim.Infrastructure

# PostgreSQL (new databases / Neon)
dotnet ef database update \
  --project FarmClaim/FarmClaim.Migrations.PostgreSql \
  --startup-project FarmClaim/FarmClaim.Migrations.PostgreSql

# Add future migrations to the matching set only
dotnet ef migrations add <Name> \
  --project FarmClaim/FarmClaim.Infrastructure \
  --startup-project FarmClaim/FarmClaim.Infrastructure --output-dir Migrations

dotnet ef migrations add <Name> \
  --project FarmClaim/FarmClaim.Migrations.PostgreSql \
  --startup-project FarmClaim/FarmClaim.Migrations.PostgreSql --output-dir Migrations
```

Design-time factories use `FARMCLAIM_SQLSERVER_CONNECTION` / `FARMCLAIM_POSTGRES_CONNECTION` when set,
or local defaults, and do not need the API host or `DatabaseProvider`.

---

## 3. Neon Notes

- Use a Neon connection string such as
  `Host=ep-xxxx.region.aws.neon.tech;Database=neondb;Username=...;Password=...;SSL Mode=Require;`
  (Npgsql 8 encrypts by default; `SSL Mode=Require` is accepted).
- Set `DatabaseProvider=PostgreSQL` and either `ConnectionStrings__PostgreSql` or
  `ConnectionStrings__DefaultConnection`.
- For migrations and Hangfire, prefer Neon's **direct (non-pooler)** host/connection string.
  PgBouncer transaction pooling can interfere with session-level locks used by Hangfire storage.
- The PostgreSQL Hangfire schema is created automatically on first use (`PrepareSchemaIfNecessary = true`),
  and the queue poll interval is 60 seconds to avoid waking Neon serverless compute every 15 seconds.

---

## 4. Verification Performed

All verification was executed against real database engines (not just a build):

| Check | Result |
|---|---|
| SQL Server unit + integration tests | Passed |
| PostgreSQL unit + integration tests | Passed |
| Total test suite (`dotnet test`) | **25 passed, 0 failed** (13 unit + 12 dual-provider integration tests) |
| SQL Server `migrations has-pending-model-changes` | No changes since last migration |
| PostgreSQL `migrations has-pending-model-changes` | No changes since last migration |
| Integration tests (`DualProviderIntegrationTests`) | 12 tests, each executed for **both** SQL Server and PostgreSQL: fresh database creation, full migration apply, audit interceptor, DateTime/decimal/Guid/long JSON round-trip, filtered unique indexes, transactions commit/rollback, optimistic concurrency, dashboard aggregation queries, admin/farmer search queries, auth register/login/refresh, payment verification + webhook idempotency, maintenance jobs (`ExecuteDelete`), Hangfire storage + background processing + retry + recurring job registration |
| API smoke test - SQL Server | Started with `DatabaseProvider=SqlServer`, auto-migrated, `health/db` Healthy, plans query OK, register OK, Hangfire processed queued verification email job |
| API smoke test - PostgreSQL | Started with `DatabaseProvider=PostgreSQL`, auto-migrated (`InitialCreate`), `health/db` Healthy, plans query OK, register OK, Hangfire schema created (12 tables), 6 recurring jobs persisted, Hangfire processed queued verification email job |
| Docker image | Built successfully (`FarmClaim/Dockerfile` copies new migrations project); Linux container started against PostgreSQL, `health/db` Healthy |
| `docker compose config` | Valid |

Integration tests skip cleanly when `FARMCLAIM_TEST_SQLSERVER` / `FARMCLAIM_TEST_POSTGRES` are not set.
Setting `FARMCLAIM_REQUIRE_INTEGRATION_TESTS=1` (done in CI) makes missing provider configuration a failure.
See `.github/workflows/deploy.yml` for the CI service configuration.

---

## 5. Switching Databases

1. **Local / any environment**: set `DatabaseProvider` (`SqlServer` or `PostgreSQL`) and the matching
   connection string environment variable (`ConnectionStrings__DefaultConnection` or
   `ConnectionStrings__PostgreSql`). No rebuild or code change is required.
2. **Docker Compose**: both database services are defined. Use `DATABASE_PROVIDER=SqlServer` (default)
   or `DATABASE_PROVIDER=PostgreSQL` in the repo-root `.env`; override
   `ConnectionStrings__PostgreSql` for an external Neon database.
3. **Production / Azure Container Apps**: existing SQL Server deployment keeps working with no changes.
   To move to Neon, add `DatabaseProvider=PostgreSQL` and `ConnectionStrings__PostgreSql=...` to the
   container app environment, and apply the PostgreSQL migration set before switching traffic.
