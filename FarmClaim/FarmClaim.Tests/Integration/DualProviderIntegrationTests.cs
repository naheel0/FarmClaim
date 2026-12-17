using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using FarmClaim.Application.Common.Exceptions;
using FarmClaim.Application.Common.Interfaces;
using FarmClaim.Application.Common.Services;
using FarmClaim.Application.Features.Admin.Queries.GetAllClaims;
using FarmClaim.Application.Features.Admin.Queries.GetAllPolicies;
using FarmClaim.Application.Features.Admin.Queries.GetAllUsers;
using FarmClaim.Application.Features.Admin.Queries.GetDashboardStats;
using FarmClaim.Application.Features.AuditLogs.Queries.GetAuditLogs;
using FarmClaim.Application.Features.Auth.Commands.Login;
using FarmClaim.Application.Features.Auth.Commands.RefreshToken;
using FarmClaim.Application.Features.Auth.Commands.Register;
using FarmClaim.Application.Features.Auth.DTOs;
using FarmClaim.Application.Features.Claims.Queries.GetMyClaims;
using FarmClaim.Application.Features.Farmers.Queries.GetAllFarmers;
using FarmClaim.Application.Features.InsurancePlans.Queries.GetAllPlans;
using FarmClaim.Application.Features.InsurancePlans.Queries.GetPlanById;
using FarmClaim.Application.Features.Notifications.DTOs;
using FarmClaim.Application.Features.Payments.Commands.ProcessWebhookEvent;
using FarmClaim.Application.Features.Payments.Commands.VerifyPayment;
using FarmClaim.Application.Features.Payments.DTOs;
using FarmClaim.Domain.Constants;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using FarmClaim.Infrastructure.Data;
using FarmClaim.Infrastructure.Data.Database;
using FarmClaim.Infrastructure.Data.Seed;
using FarmClaim.Infrastructure.JWT;
using FarmClaim.Infrastructure.Jobs;
using FarmClaim.Infrastructure.Services;
using Hangfire;
using Hangfire.PostgreSql;
using Hangfire.SqlServer;
using Hangfire.Storage;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;
using Claim = FarmClaim.Domain.Entities.Claim;
using RefreshTokenEntity = FarmClaim.Domain.Entities.RefreshToken;

namespace FarmClaim.Tests.Integration
{
    [Collection("DualDatabase")]
    public class DualProviderIntegrationTests
    {
        private readonly DualDatabaseFixture _fixture;

        public DualProviderIntegrationTests(DualDatabaseFixture fixture)
        {
            _fixture = fixture;
        }

        // ============================================================
        // Migration / schema
        // ============================================================

        [Fact]
        public async Task Migrations_apply_cleanly_for_every_configured_provider()
        {
            await _fixture.ForEachProviderAsync(async target =>
            {
                await using var ctx = _fixture.CreateContext(target, withAuditInterceptor: false);

                var pending = await ctx.Database.GetPendingMigrationsAsync();
                Assert.Empty(pending);

                var applied = (await ctx.Database.GetAppliedMigrationsAsync()).ToList();
                Assert.NotEmpty(applied);

                if (target.Provider == DatabaseProvider.PostgreSql)
                    Assert.Contains(applied, id => id.EndsWith("_InitialCreate"));
                else
                    Assert.Contains(applied, id => id.EndsWith("_AddVerificationStatusToClaims"));

                // Every entity table is queryable after migrations.
                Assert.Equal(0, await ctx.Users.CountAsync());
                Assert.Equal(0, await ctx.Farms.CountAsync());
                Assert.Equal(0, await ctx.InsurancePlans.CountAsync());
                Assert.Equal(0, await ctx.InsurancePolicies.CountAsync());
                Assert.Equal(0, await ctx.Claims.CountAsync());
                Assert.Equal(0, await ctx.Payments.CountAsync());
                Assert.Equal(0, await ctx.WebhookEvents.CountAsync());
                Assert.Equal(0, await ctx.AuditLogs.CountAsync());
            });
        }

        // ============================================================
        // Audit interceptor
        // ============================================================

        [Fact]
        public async Task Audit_interceptor_captures_create_update_delete_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, _) =>
            {
                var httpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[]
                    {
                        new System.Security.Claims.Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
                        new System.Security.Claims.Claim(ClaimTypes.Email, "auditor@test.local"),
                        new System.Security.Claims.Claim(ClaimTypes.Role, "Admin")
                    }, "TestAuth"))
                };
                var accessor = new HttpContextAccessor { HttpContext = httpContext };

                await using var ctx = _fixture.CreateContext(target, withAuditInterceptor: true, httpContextAccessor: accessor);

                var user = new User { Email = "audit-farmer@test.local", FirstName = "Audit", LastName = "Farmer" };
                var farm = new Farm
                {
                    Name = "Audit Farm",
                    User = user,
                    Address = "Field 1",
                    LocationGeoJson = "{\"type\":\"Point\",\"coordinates\":[75.1,30.2]}"
                };
                ctx.Users.Add(user);
                ctx.Farms.Add(farm);
                await ctx.SaveChangesAsync();

                var created = await ctx.AuditLogs
                    .Where(a => a.EntityType == "Farm" && a.Action == "entity.created" && a.EntityId == farm.Id.ToString())
                    .SingleAsync();
                Assert.Equal("auditor@test.local", created.UserEmail);
                Assert.Equal("Admin", created.UserRole);
                Assert.Null(created.OldValues);
                Assert.NotNull(created.NewValues);
                using (var json = JsonDocument.Parse(created.NewValues!))
                {
                    Assert.Equal("Audit Farm", json.RootElement.GetProperty("Name").GetString());
                    Assert.Equal("Field 1", json.RootElement.GetProperty("Address").GetString());
                }

                farm.Name = "Renamed Farm";
                farm.UpdatedAt = null;
                await ctx.SaveChangesAsync();

                var updated = await ctx.AuditLogs
                    .Where(a => a.EntityType == "Farm" && a.Action == "entity.updated" && a.EntityId == farm.Id.ToString())
                    .SingleAsync();
                Assert.NotNull(updated.OldValues);
                Assert.NotNull(updated.NewValues);
                Assert.Contains("Audit Farm", updated.OldValues!);
                Assert.Contains("Renamed Farm", updated.NewValues!);
                Assert.Contains("Name", updated.ChangedColumns!);
                using (var json = JsonDocument.Parse(updated.NewValues!))
                    Assert.Equal("Renamed Farm", json.RootElement.GetProperty("Name").GetString());

                ctx.Farms.Remove(farm);
                await ctx.SaveChangesAsync();

                var deleted = await ctx.AuditLogs
                    .Where(a => a.EntityType == "Farm" && a.Action == "entity.deleted" && a.EntityId == farm.Id.ToString())
                    .SingleAsync();
                Assert.NotNull(deleted.OldValues);
                Assert.Contains("Renamed Farm", deleted.OldValues!);
                Assert.Null(deleted.NewValues);

                // The interceptor must not create audit rows for AuditLog itself.
                Assert.False(await ctx.AuditLogs.AnyAsync(a => a.EntityType == "AuditLog"));
            });
        }

        // ============================================================
        // Type mappings: DateTime, decimal, Guid, JSON
        // ============================================================

        [Fact]
        public async Task DateTime_decimal_guid_and_json_roundtrip_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var userId = Guid.Parse("11111111-2222-3333-4444-555555555555");
                var farmId = Guid.Parse("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
                var policyId = Guid.Parse("99999999-8888-7777-6666-555555555555");
                var claimId = Guid.Parse("12345678-1234-1234-1234-123456789abc");

                var utcInstant = new DateTime(2026, 3, 15, 12, 34, 56, 789, DateTimeKind.Utc);
                var localWallClock = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Unspecified);
                var largeJson = JsonSerializer.Serialize(new
                {
                    note = "unicode \u20b9 \u092b\u0938\u0932 \"quoted\" \n newline",
                    values = Enumerable.Range(0, 600).Select(i => new { i, text = new string('x', 20) }).ToArray()
                });
                Assert.True(largeJson.Length > 10_000);

                var user = new User { Id = userId, Email = "types@test.local", FirstName = "Type", LastName = "Tester" };
                var farm = new Farm
                {
                    Id = farmId,
                    User = user,
                    Name = "Types Farm",
                    AreaInHectares = 1234567890123456.78m,
                    Latitude = 30.123456789,
                    Longitude = 75.987654321,
                    LocationGeoJson = largeJson
                };
                var policy = new InsurancePolicy
                {
                    Id = policyId,
                    Farm = farm,
                    InsurancePlanId = null,
                    PolicyNumber = "POL-TYPES-1",
                    Provider = "Test",
                    CropType = "Rice",
                    CoverageAmount = 9876543210987654.32m,
                    Premium = 12345.67m,
                    SumInsured = 9876543210987654.32m,
                    StartDate = utcInstant,
                    EndDate = utcInstant.AddMonths(6),
                    Status = PolicyStatus.Pending
                };
                var claim = new Claim
                {
                    Id = claimId,
                    Policy = policy,
                    Farm = farm,
                    User = user,
                    IncidentDate = localWallClock,
                    IncidentType = IncidentType.Hail,
                    Status = ClaimStatus.Pending,
                    ApprovedAmount = 43210.98m,
                    WeatherSnapshot = largeJson,
                    AIAnalysisResult = "{\"damagePercentage\":12.5,\"confidence\":\"High\"}",
                    AIAnalysisUpdatedAt = utcInstant
                };

                ctx.Users.Add(user);
                ctx.Farms.Add(farm);
                ctx.InsurancePolicies.Add(policy);
                ctx.Claims.Add(claim);
                await ctx.SaveChangesAsync();

                await using var read = _fixture.CreateContext(target, withAuditInterceptor: false);
                var loadedClaim = await read.Claims.SingleAsync(c => c.Id == claimId);
                Assert.Equal(userId, loadedClaim.UserId);
                Assert.Equal(farmId, loadedClaim.FarmId);
                Assert.Equal(policyId, loadedClaim.PolicyId);
                Assert.Equal(utcInstant, loadedClaim.AIAnalysisUpdatedAt);
                Assert.InRange(loadedClaim.CreatedAt, DateTime.UtcNow.AddMinutes(-5), DateTime.UtcNow.AddMinutes(5));
                Assert.Equal(localWallClock, loadedClaim.IncidentDate);
                Assert.Equal(43210.98m, loadedClaim.ApprovedAmount);
                Assert.Equal(largeJson, loadedClaim.WeatherSnapshot);
                Assert.Equal("{\"damagePercentage\":12.5,\"confidence\":\"High\"}", loadedClaim.AIAnalysisResult);
                Assert.Equal(IncidentType.Hail, loadedClaim.IncidentType);
                Assert.Equal(ClaimStatus.Pending, loadedClaim.Status);

                var loadedFarm = await read.Farms.SingleAsync(f => f.Id == farmId);
                Assert.Equal(1234567890123456.78m, loadedFarm.AreaInHectares);
                Assert.Equal(30.123456789, loadedFarm.Latitude);
                Assert.Equal(75.987654321, loadedFarm.Longitude);
                Assert.Equal(largeJson, loadedFarm.LocationGeoJson);

                var loadedPolicy = await read.InsurancePolicies.SingleAsync(p => p.Id == policyId);
                Assert.Equal(9876543210987654.32m, loadedPolicy.SumInsured);
                Assert.Equal(12345.67m, loadedPolicy.Premium);
                Assert.Equal(utcInstant, loadedPolicy.StartDate);
                Assert.NotEmpty(loadedPolicy.RowVersion);

                // Query parameters with Unspecified kind (e.g. from JSON query strings) must work on PostgreSQL too.
                var unspecifiedCutoff = new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Unspecified);
                var auditCount = await read.AuditLogs.CountAsync(a => a.Timestamp >= unspecifiedCutoff);
                Assert.True(auditCount > 0);

                var loadedUser = await read.Users.SingleAsync(u => u.Id == userId);
                Assert.NotNull(loadedUser.PasswordHash);
            });
        }

        // ============================================================
        // Indexes and constraints
        // ============================================================

        [Fact]
        public async Task Filtered_unique_indexes_match_provider_semantics()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var plan1 = new InsurancePlan
                {
                    Name = "Kharif Gold",
                    CropType = "Rice",
                    Provider = "AgriCorp",
                    PremiumRatePerHectare = 100m,
                    SumInsuredPerHectare = 1000m,
                    CoveragePercentage = 80m,
                    PolicyDurationMonths = 12
                };
                ctx.InsurancePlans.Add(plan1);
                await ctx.SaveChangesAsync();

                await using (var dupCtx = _fixture.CreateContext(target))
                {
                    dupCtx.InsurancePlans.Add(new InsurancePlan
                    {
                        Name = "Kharif Gold",
                        CropType = "Rice",
                        Provider = "AgriCorp",
                        PremiumRatePerHectare = 100m,
                        SumInsuredPerHectare = 1000m,
                        CoveragePercentage = 80m,
                        PolicyDurationMonths = 12
                    });
                    await Assert.ThrowsAsync<DbUpdateException>(() => dupCtx.SaveChangesAsync());
                }

                // Soft-deleting the first plan frees the name for reuse.
                plan1.IsDeleted = true;
                await ctx.SaveChangesAsync();

                await using (var reuseCtx = _fixture.CreateContext(target))
                {
                    reuseCtx.InsurancePlans.Add(new InsurancePlan
                    {
                        Name = "Kharif Gold",
                        CropType = "Rice",
                        Provider = "AgriCorp",
                        PremiumRatePerHectare = 100m,
                        SumInsuredPerHectare = 1000m,
                        CoveragePercentage = 80m,
                        PolicyDurationMonths = 12
                    });
                    await reuseCtx.SaveChangesAsync();
                }

                // Multiple NULL receipt numbers are allowed; duplicate non-null values are rejected.
                await using (var payCtx = _fixture.CreateContext(target))
                {
                    var (user, farm, policy) = SeedGraph(payCtx, policyNumber: "POL-IDX-1");
                    await payCtx.SaveChangesAsync();

                    payCtx.Payments.Add(NewPayment(policy, user, "order_null_1", receiptNumber: null));
                    payCtx.Payments.Add(NewPayment(policy, user, "order_null_2", receiptNumber: null));
                    payCtx.Payments.Add(NewPayment(policy, user, "order_receipt_1", receiptNumber: "RCPT-001"));
                    await payCtx.SaveChangesAsync();
                }

                await using (var dupPayCtx = _fixture.CreateContext(target))
                {
                    var policy = await dupPayCtx.InsurancePolicies.IgnoreQueryFilters()
                        .Include(p => p.Farm)
                        .SingleAsync(p => p.PolicyNumber == "POL-IDX-1");
                    dupPayCtx.Payments.Add(NewPayment(policy, null, "order_receipt_dup", receiptNumber: "RCPT-001"));
                    await Assert.ThrowsAsync<DbUpdateException>(() => dupPayCtx.SaveChangesAsync());
                }
            });
        }

        // ============================================================
        // Transactions and concurrency
        // ============================================================

        [Fact]
        public async Task Transactions_commit_and_rollback_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var (user, _, _) = SeedGraph(ctx, policyNumber: "POL-TX-0");
                await ctx.SaveChangesAsync();

                var uow = new UnitOfWork(ctx);
                var committedFarmId = Guid.NewGuid();
                await uow.ExecuteInTransactionAsync(async ct =>
                {
                    ctx.Farms.Add(new Farm { Id = committedFarmId, Name = "Committed Farm", UserId = user.Id });
                    await Task.CompletedTask;
                });

                await using (var verify = _fixture.CreateContext(target, withAuditInterceptor: false))
                    Assert.True(await verify.Farms.AnyAsync(f => f.Id == committedFarmId));

                var rolledBackFarmId = Guid.NewGuid();
                await Assert.ThrowsAsync<InvalidOperationException>(() =>
                    uow.ExecuteInTransactionAsync(async _ =>
                    {
                        ctx.Farms.Add(new Farm { Id = rolledBackFarmId, Name = "Rolled Back Farm", UserId = user.Id });
                        await Task.CompletedTask;
                        throw new InvalidOperationException("boom");
                    }));

                await using (var verify = _fixture.CreateContext(target, withAuditInterceptor: false))
                    Assert.False(await verify.Farms.AnyAsync(f => f.Id == rolledBackFarmId));
            });
        }

        [Fact]
        public async Task Optimistic_concurrency_detects_conflicting_policy_updates()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var (_, _, policy) = SeedGraph(ctx, policyNumber: "POL-CONC-1");
                await ctx.SaveChangesAsync();
                var policyId = policy.Id;

                byte[]? initialToken;
                await using (var setup = _fixture.CreateContext(target, withAuditInterceptor: false))
                    initialToken = (await setup.InsurancePolicies.SingleAsync(p => p.Id == policyId)).RowVersion;

                await using var ctx1 = _fixture.CreateContext(target, withAuditInterceptor: false);
                await using var ctx2 = _fixture.CreateContext(target, withAuditInterceptor: false);
                var p1 = await ctx1.InsurancePolicies.SingleAsync(p => p.Id == policyId);
                var p2 = await ctx2.InsurancePolicies.SingleAsync(p => p.Id == policyId);

                p1.Provider = "Provider A";
                await ctx1.SaveChangesAsync();

                Assert.NotEqual(initialToken, p1.RowVersion);
                Assert.NotEmpty(p1.RowVersion);

                p2.Provider = "Provider B";
                await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => ctx2.SaveChangesAsync());

                // Refresh after conflict and retry successfully.
                await using var ctx3 = _fixture.CreateContext(target, withAuditInterceptor: false);
                var p3 = await ctx3.InsurancePolicies.SingleAsync(p => p.Id == policyId);
                Assert.Equal("Provider A", p3.Provider);
                p3.Provider = "Provider C";
                await ctx3.SaveChangesAsync();
                Assert.Equal("Provider C", (await ctx3.InsurancePolicies.AsNoTracking().SingleAsync(p => p.Id == policyId)).Provider);
            });
        }

        // ============================================================
        // Provider-sensitive query handlers
        // ============================================================

        [Fact]
        public async Task Dashboard_stats_queries_run_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (_, ctx) =>
            {
                var (user, farm, policy) = SeedGraph(ctx, policyNumber: "POL-DASH-1", policyStatus: PolicyStatus.Active);
                var otherFarm = new Farm { Name = "Second Farm", User = user, CropType = "Wheat" };
                ctx.Farms.Add(otherFarm);
                ctx.Payments.Add(NewPayment(policy, user, "order_dash_1", status: PaymentStatus.Captured, amountRupees: 5000m));

                var now = DateTime.UtcNow;
                ctx.Claims.AddRange(
                    new Claim
                    {
                        Policy = policy, Farm = farm, User = user,
                        IncidentDate = now.AddDays(-5), IncidentType = IncidentType.Hail,
                        Status = ClaimStatus.Approved, ApprovedAmount = 4000m, ReviewedAt = now.AddHours(-2),
                        AIAnalysisResult = "{\"damagePercentage\":25}"
                    },
                    new Claim
                    {
                        Policy = policy, Farm = farm, User = user,
                        IncidentDate = now.AddDays(-3), IncidentType = IncidentType.Hail,
                        Status = ClaimStatus.Paid, ApprovedAmount = 2000m, ReviewedAt = now.AddHours(-1), PaidAt = now
                    },
                    new Claim
                    {
                        Policy = policy, Farm = farm, User = user,
                        IncidentDate = now.AddDays(-2), IncidentType = IncidentType.Flood,
                        Status = ClaimStatus.Pending, AIAnalysisResult = "{\"isError\":true}"
                    },
                    new Claim
                    {
                        Policy = policy, Farm = otherFarm, User = user,
                        IncidentDate = now.AddDays(-1), IncidentType = IncidentType.Drought,
                        Status = ClaimStatus.Rejected, RejectionReason = "Insufficient evidence"
                    });
                await ctx.SaveChangesAsync();

                var handler = new GetDashboardStatsQueryHandler(ctx, NullLogger<GetDashboardStatsQueryHandler>.Instance);
                var stats = await handler.Handle(new GetDashboardStatsQuery(), CancellationToken.None);

                Assert.Equal(4, stats.TotalClaims);
                Assert.Equal(1, stats.PendingClaims);
                Assert.Equal(1, stats.ApprovedClaims);
                Assert.Equal(1, stats.RejectedClaims);
                Assert.Equal(1, stats.PaidClaims);
                Assert.Equal(6000m, stats.TotalPayoutAmount);
                Assert.Equal(2000m, stats.TotalClaimsPaidAmount);
                Assert.Equal(4000m, stats.PendingPayoutAmount);
                Assert.Equal(5000m, stats.TotalPremiumCollected);
                Assert.Equal(1, stats.ClaimsWithAIAnalysis);
                Assert.Equal(1, stats.TotalPolicies);
                Assert.Equal(1, stats.TotalFarmers);
                Assert.Equal(2, stats.TotalFarms);
                Assert.Equal(4, stats.IncidentBreakdown.Sum(x => x.Count));
                Assert.Contains(stats.IncidentBreakdown, x => x.IncidentType == "Hail" && x.Count == 2);
                Assert.Single(stats.MonthlyTrends);
                Assert.Equal(6000m, stats.MonthlyTrends[0].Amount);
                Assert.Equal(4, stats.MonthlyTrends[0].Claims);
                Assert.Equal(2, stats.TopFarms.Count);
                Assert.Equal(farm.Id, stats.TopFarms[0].FarmId);
                Assert.Equal(3, stats.TopFarms[0].ClaimCount);
                Assert.Equal(6000m, stats.TopFarms[0].TotalClaimed);
            });
        }

        [Fact]
        public async Task Admin_and_farmer_search_queries_run_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (_, ctx) =>
            {
                var alice = new User { Email = "alice@example.com", FirstName = "Alice", LastName = "Wonder", Role = UserRole.Farmer };
                var bob = new User { Email = "bob@example.com", FirstName = "Bob", LastName = "Builder", Role = UserRole.Farmer };
                var farm = new Farm { Name = "River Farm", User = alice, CropType = "Rice" };
                var plan = new InsurancePlan
                {
                    Name = "Kharif Rice Plan", CropType = "Rice", Provider = "AgriCorp",
                    PremiumRatePerHectare = 1500m, SumInsuredPerHectare = 50000m,
                    CoveragePercentage = 80m, PolicyDurationMonths = 12, IsActive = true
                };
                var policy = new InsurancePolicy
                {
                    Farm = farm, InsurancePlan = plan, PolicyNumber = "POL-SEARCH-1",
                    Provider = "AgriCorp", CropType = "Rice", CoverageAmount = 40000m,
                    Premium = 1200m, SumInsured = 50000m, Status = PolicyStatus.Active,
                    StartDate = DateTime.UtcNow.AddDays(-10), EndDate = DateTime.UtcNow.AddDays(100)
                };
                var claim = new Claim
                {
                    Policy = policy, Farm = farm, User = alice,
                    IncidentDate = DateTime.UtcNow.AddDays(-2), IncidentType = IncidentType.Hail,
                    Status = ClaimStatus.Pending, Description = "Storm damage on north field"
                };
                ctx.Users.AddRange(alice, bob);
                ctx.Farms.Add(farm);
                ctx.InsurancePlans.Add(plan);
                ctx.InsurancePolicies.Add(policy);
                ctx.Claims.Add(claim);
                ctx.AuditLogs.Add(new AuditLog
                {
                    Action = "custom.action",
                    EntityType = "Test",
                    Description = "Searchable audit entry",
                    Timestamp = DateTime.UtcNow,
                    CorrelationId = "corr-1"
                });
                await ctx.SaveChangesAsync();

                var claimsHandler = new GetAllClaimsQueryHandler(ctx, NullLogger<GetAllClaimsQueryHandler>.Instance);
                var claimsByFarm = await claimsHandler.Handle(new GetAllClaimsQuery(SearchTerm: "river"), CancellationToken.None);
                Assert.Equal(1, claimsByFarm.TotalCount);
                var claimsByIncident = await claimsHandler.Handle(new GetAllClaimsQuery(SearchTerm: "hail"), CancellationToken.None);
                Assert.Equal(1, claimsByIncident.TotalCount);

                var myClaimsHandler = new GetMyClaimsQueryHandler(ctx, NullLogger<GetMyClaimsQueryHandler>.Instance);
                var myClaimsByFarm = await myClaimsHandler.Handle(new GetMyClaimsQuery(alice.Id, SearchTerm: "river"), CancellationToken.None);
                Assert.Equal(1, myClaimsByFarm.TotalCount);
                var myClaimsByIncident = await myClaimsHandler.Handle(new GetMyClaimsQuery(alice.Id, SearchTerm: "hail"), CancellationToken.None);
                Assert.Equal(1, myClaimsByIncident.TotalCount);

                var policiesHandler = new GetAllPoliciesQueryHandler(ctx, NullLogger<GetAllPoliciesQueryHandler>.Instance);
                var policiesByFarmer = await policiesHandler.Handle(new GetAllPoliciesQuery(SearchTerm: "alice"), CancellationToken.None);
                Assert.Equal(1, policiesByFarmer.TotalCount);
                var policiesByProvider = await policiesHandler.Handle(new GetAllPoliciesQuery(SearchTerm: "agricorp"), CancellationToken.None);
                Assert.Equal(1, policiesByProvider.TotalCount);

                var usersHandler = new GetAllUsersQueryHandler(ctx, NullLogger<GetAllUsersQueryHandler>.Instance);
                var usersByEmail = await usersHandler.Handle(new GetAllUsersQuery(SearchTerm: "alice@example"), CancellationToken.None);
                Assert.Equal(1, usersByEmail.TotalCount);

                var farmersHandler = new GetAllFarmersQueryHandler(ctx, NullLogger<GetAllFarmersQueryHandler>.Instance);
                var farmers = await farmersHandler.Handle(new GetAllFarmersQuery(SearchTerm: "wonder"), CancellationToken.None);
                Assert.Equal(1, farmers.TotalCount);

                var plansHandler = new GetAllPlansQueryHandler(ctx, NullLogger<GetAllPlansQueryHandler>.Instance);
                var plans = await plansHandler.Handle(new GetAllPlansQuery(SearchTerm: "kharif", CropType: "rice"), CancellationToken.None);
                Assert.Equal(1, plans.TotalCount);

                var auditHandler = new GetAuditLogsQueryHandler(ctx, NullLogger<GetAuditLogsQueryHandler>.Instance);
                var auditByText = await auditHandler.Handle(new GetAuditLogsQuery(SearchTerm: "searchable"), CancellationToken.None);
                Assert.Equal(1, auditByText.TotalCount);
                var auditByDate = await auditHandler.Handle(new GetAuditLogsQuery(
                    FromDate: new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Unspecified),
                    ToDate: new DateTime(2035, 1, 1, 0, 0, 0, DateTimeKind.Unspecified)), CancellationToken.None);
                Assert.True(auditByDate.TotalCount >= 1);
            });
        }

        // ============================================================
        // Auth: registration, password hashing, login, refresh tokens
        // ============================================================

        [Fact]
        public async Task Auth_register_login_and_refresh_tokens_work_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (_, ctx) =>
            {
                var emailQueue = new RecordingEmailQueue();
                var register = new RegisterUserCommandHandler(ctx, emailQueue, NullLogger<RegisterUserCommandHandler>.Instance);

                var registerResponse = await register.Handle(new RegisterUserCommand(new RegisterRequestDto
                {
                    Email = "New.Farmer@Example.com",
                    Password = "S3curePass!",
                    FirstName = "New",
                    LastName = "Farmer",
                    PhoneNumber = "+919999999999"
                }), CancellationToken.None);

                Assert.True(registerResponse.RequiresEmailVerification);
                Assert.Equal("new.farmer@example.com", registerResponse.Email);
                Assert.Contains(emailQueue.Queued, q => q.Template == "EmailVerificationOtp");

                var user = await ctx.Users.SingleAsync(u => u.Id == registerResponse.UserId);
                Assert.Equal(UserStatus.PendingVerification, user.Status);
                Assert.NotEqual("S3curePass!", user.PasswordHash);
                Assert.True(await ctx.EmailVerificationCodes.AnyAsync(c => c.UserId == user.Id));

                await Assert.ThrowsAsync<InvalidOperationException>(() =>
                    register.Handle(new RegisterUserCommand(new RegisterRequestDto
                    {
                        Email = "new.farmer@example.com",
                        Password = "S3curePass!",
                        FirstName = "Dup",
                        LastName = "Farmer"
                    }), CancellationToken.None));

                var jwtConfig = TestDb.Config(
                    ("Jwt:Secret", "integration-test-secret-that-is-at-least-32-chars!"),
                    ("Jwt:Issuer", "farmclaim.test"),
                    ("Jwt:Audience", "farmclaim.test"),
                    ("Jwt:ExpireMinutes", "60"));
                var jwt = new JwtService(jwtConfig);
                var login = new LoginCommandHandler(ctx, jwt, NullLogger<LoginCommandHandler>.Instance);

                await Assert.ThrowsAsync<ForbiddenException>(() =>
                    login.Handle(new LoginCommand(new LoginRequestDto
                    {
                        Email = "new.farmer@example.com",
                        Password = "S3curePass!"
                    }), CancellationToken.None));

                user = await ctx.Users.SingleAsync(u => u.Id == registerResponse.UserId);
                user.Status = UserStatus.Active;
                await ctx.SaveChangesAsync();

                await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                    login.Handle(new LoginCommand(new LoginRequestDto
                    {
                        Email = "new.farmer@example.com",
                        Password = "WrongPassword"
                    }), CancellationToken.None));

                var auth = await login.Handle(new LoginCommand(new LoginRequestDto
                {
                    Email = "NEW.FARMER@EXAMPLE.COM",
                    Password = "S3curePass!"
                }), CancellationToken.None);

                Assert.False(string.IsNullOrWhiteSpace(auth.AccessToken));
                Assert.False(string.IsNullOrWhiteSpace(auth.RefreshToken));
                Assert.Equal(user.Id, auth.User.Id);

                var token = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().ReadJwtToken(auth.AccessToken);
                Assert.Equal(user.Id.ToString(), token.Claims.First(c => c.Type == ClaimTypes.NameIdentifier).Value);
                Assert.Equal("Farmer", token.Claims.First(c => c.Type == ClaimTypes.Role).Value);
                Assert.True(await ctx.RefreshTokens.AnyAsync(t => t.UserId == user.Id && !t.IsRevoked));

                var refresh = new RefreshTokenCommandHandler(ctx, jwt, NullLogger<RefreshTokenCommandHandler>.Instance);
                var refreshed = await refresh.Handle(new RefreshTokenCommand(auth.AccessToken, auth.RefreshToken), CancellationToken.None);
                Assert.NotEqual(auth.RefreshToken, refreshed.RefreshToken);

                var tokens = await ctx.RefreshTokens.Where(t => t.UserId == user.Id).OrderBy(t => t.CreatedAt).ToListAsync();
                Assert.Equal(2, tokens.Count);
                Assert.True(tokens[0].IsRevoked);
                Assert.False(tokens[1].IsRevoked);

                await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                    refresh.Handle(new RefreshTokenCommand(auth.AccessToken, auth.RefreshToken), CancellationToken.None));
            });
        }

        // ============================================================
        // Payments: verification + webhook idempotency
        // ============================================================

        [Fact]
        public async Task Payment_verification_and_webhooks_work_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var (user, _, policy) = SeedGraph(ctx, policyNumber: "POL-PAY-1");
                var payment = NewPayment(policy, user, "order_verify_1");
                payment.ReceiptNumber = "RCT-2026-ABC12345";
                ctx.Payments.Add(payment);
                await ctx.SaveChangesAsync();

                var paymentService = new StubPaymentService();
                var emailQueue = new RecordingEmailQueue();
                var config = TestDb.Config(("FrontendBaseUrl", "https://app.test"));
                var verify = new VerifyPaymentCommandHandler(
                    ctx, paymentService, emailQueue, config, NullLogger<VerifyPaymentCommandHandler>.Instance);

                var response = await verify.Handle(new VerifyPaymentCommand(
                    new VerifyPaymentRequestDto
                    {
                        RazorpayOrderId = "order_verify_1",
                        RazorpayPaymentId = "pay_verify_1",
                        RazorpaySignature = "sig_verify_1"
                    }, user.Id, "127.0.0.1"), CancellationToken.None);

                Assert.True(response.Success);
                Assert.Equal(PaymentStatus.Captured, payment.Status);
                Assert.Equal(PaymentStatus.Captured, (await ctx.Payments.AsNoTracking().SingleAsync(p => p.Id == payment.Id)).Status);
                Assert.Equal("pay_verify_1", payment.PaymentId);
                Assert.Contains(emailQueue.Queued, q => q.Template == "PaymentSuccessEmail");
                var reloadedPolicy = await ctx.InsurancePolicies.AsNoTracking().SingleAsync(p => p.Id == policy.Id);
                Assert.Equal(PolicyStatus.PaymentReceived, reloadedPolicy.Status);

                // Webhook event: first call captures and records; second identical call is idempotent.
                var webhookPolicy = new InsurancePolicy
                {
                    FarmId = policy.FarmId,
                    PolicyNumber = "POL-WEBHOOK-1",
                    Provider = "AgriCorp",
                    CropType = "Rice",
                    CoverageAmount = 10000m,
                    Premium = 1000m,
                    SumInsured = 10000m,
                    StartDate = DateTime.UtcNow,
                    EndDate = DateTime.UtcNow.AddMonths(6),
                    Status = PolicyStatus.Pending
                };
                ctx.InsurancePolicies.Add(webhookPolicy);
                var webhookPayment = NewPayment(webhookPolicy, user, "order_webhook_1");
                ctx.Payments.Add(webhookPayment);
                await ctx.SaveChangesAsync();

                var payload = JsonSerializer.Serialize(new
                {
                    entity = "event",
                    @event = "payment.captured",
                    created_at = 1760000000L,
                    payload = new
                    {
                        payment = new
                        {
                            entity = "payment",
                            id = "pay_webhook_1",
                            order_id = "order_webhook_1",
                            amount = 100000,
                            currency = "INR",
                            status = "captured",
                            method = "upi",
                            fee = 2360,
                            tax = 360
                        }
                    }
                });
                var webhookDto = JsonSerializer.Deserialize<RazorpayWebhookEventDto>(payload)!;
                var handler = new ProcessWebhookEventCommandHandler(ctx, NullLogger<ProcessWebhookEventCommandHandler>.Instance);

                Assert.True(await handler.Handle(new ProcessWebhookEventCommand(webhookDto, payload, "sig"), CancellationToken.None));
                var storedPayment = await ctx.Payments.AsNoTracking().SingleAsync(p => p.Id == webhookPayment.Id);
                Assert.Equal(PaymentStatus.Captured, storedPayment.Status);
                Assert.Equal(23.60m, storedPayment.Fee);
                Assert.Equal(3.60m, storedPayment.Tax);
                Assert.Equal(PolicyStatus.PaymentReceived, (await ctx.InsurancePolicies.AsNoTracking().SingleAsync(p => p.Id == webhookPolicy.Id)).Status);

                var storedEvent = await ctx.WebhookEvents.AsNoTracking().SingleAsync();
                Assert.Equal("payment.captured_pay_webhook_1", storedEvent.EventId);
                Assert.NotNull(storedEvent.ProcessedAt);
                Assert.Equal(payload, storedEvent.Payload);

                // Duplicate delivery is ignored and does not create a second row.
                Assert.True(await handler.Handle(new ProcessWebhookEventCommand(webhookDto, payload, "sig"), CancellationToken.None));
                Assert.Equal(1, await ctx.WebhookEvents.CountAsync());

                // Unique EventId constraint holds even when two different payloads map to the same id.
                Assert.True(await ctx.WebhookEvents.AnyAsync(e => e.EventId == "payment.captured_pay_webhook_1"));
            });
        }

        // ============================================================
        // Maintenance jobs (queries + ExecuteDelete)
        // ============================================================

        [Fact]
        public async Task Maintenance_jobs_run_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var now = DateTime.UtcNow;
                var (user, farm, expiredPolicy) = SeedGraph(ctx, policyNumber: "POL-EXP-1", policyStatus: PolicyStatus.Active);
                expiredPolicy.EndDate = now.AddDays(-1);
                ctx.PremiumSchedules.Add(new PremiumSchedule
                {
                    Policy = expiredPolicy, InstallmentNumber = 1, DueDate = now.AddDays(-10),
                    AmountDue = 500m, Status = PremiumScheduleStatus.Pending
                });
                var pendingClaim = new Claim
                {
                    Policy = expiredPolicy, Farm = farm, User = user,
                    IncidentDate = now.AddDays(-20), IncidentType = IncidentType.Hail, Status = ClaimStatus.Pending
                };
                ctx.Claims.Add(pendingClaim);

                // Stale pending policy (CreatedAt set to 45 days ago via ExecuteUpdate below)
                var stalePolicy = new InsurancePolicy
                {
                    FarmId = farm.Id, PolicyNumber = "POL-STALE-1", Provider = "AgriCorp",
                    CropType = "Rice", CoverageAmount = 1000m, Premium = 100m, SumInsured = 1000m,
                    StartDate = now.AddMonths(-2), EndDate = now.AddMonths(4), Status = PolicyStatus.Pending
                };
                ctx.InsurancePolicies.Add(stalePolicy);

                // Active policy with an overdue installment (past 30-day grace period)
                var overduePolicy = new InsurancePolicy
                {
                    FarmId = farm.Id, PolicyNumber = "POL-OVERDUE-1", Provider = "AgriCorp",
                    CropType = "Rice", CoverageAmount = 2000m, Premium = 200m, SumInsured = 2000m,
                    StartDate = now.AddMonths(-2), EndDate = now.AddMonths(4), Status = PolicyStatus.Active
                };
                ctx.InsurancePolicies.Add(overduePolicy);
                var overdueSchedule = new PremiumSchedule
                {
                    Policy = overduePolicy, InstallmentNumber = 1, DueDate = now.AddDays(-45),
                    AmountDue = 200m, Status = PremiumScheduleStatus.Pending
                };
                ctx.PremiumSchedules.Add(overdueSchedule);

                var oldAudit = new AuditLog
                {
                    Action = "old.action", EntityType = "Test", Timestamp = now.AddDays(-200)
                };
                var recentAudit = new AuditLog
                {
                    Action = "recent.action", EntityType = "Test", Timestamp = now.AddDays(-5)
                };
                ctx.AuditLogs.AddRange(oldAudit, recentAudit);
                await ctx.SaveChangesAsync();

                // Backdate the stale pending policy's CreatedAt (SaveChanges sets it to UtcNow on insert).
                await ctx.InsurancePolicies.IgnoreQueryFilters()
                    .Where(p => p.Id == stalePolicy.Id)
                    .ExecuteUpdateAsync(s => s.SetProperty(p => p.CreatedAt, now.AddDays(-45)));
                // SQL Server rowversion changes on any UPDATE; refresh the tracked copy.
                await ctx.Entry(stalePolicy).ReloadAsync();

                var jobs = new MaintenanceJobs(
                    ctx,
                    new RecordingEmailQueue(),
                    new StubNotificationService(),
                    TestDb.Config(("AuditLogRetentionDays", "180")),
                    NullLogger<MaintenanceJobs>.Instance);

                await jobs.PurgeOldAuditLogsAsync();
                Assert.False(await ctx.AuditLogs.AsNoTracking().AnyAsync(a => a.Id == oldAudit.Id));
                Assert.True(await ctx.AuditLogs.AsNoTracking().AnyAsync(a => a.Id == recentAudit.Id));

                await jobs.ExpirePoliciesAsync();
                var expired = await ctx.InsurancePolicies.IgnoreQueryFilters()
                    .Include(p => p.PremiumSchedules)
                    .SingleAsync(p => p.Id == expiredPolicy.Id);
                Assert.Equal(PolicyStatus.Expired, expired.Status);
                Assert.Equal(PremiumScheduleStatus.Waived, expired.PremiumSchedules.Single().Status);
                Assert.Equal(ClaimStatus.Rejected, (await ctx.Claims.IgnoreQueryFilters().SingleAsync(c => c.Id == pendingClaim.Id)).Status);

                await jobs.CancelStalePendingPoliciesAsync();
                Assert.Equal(PolicyStatus.Cancelled, (await ctx.InsurancePolicies.IgnoreQueryFilters().SingleAsync(p => p.Id == stalePolicy.Id)).Status);

                await jobs.CancelOverdueInstallmentPoliciesAsync();
                var overdue = await ctx.InsurancePolicies.IgnoreQueryFilters().SingleAsync(p => p.Id == overduePolicy.Id);
                Assert.Equal(PolicyStatus.Cancelled, overdue.Status);
                Assert.Equal(PremiumScheduleStatus.Waived, (await ctx.PremiumSchedules.IgnoreQueryFilters().SingleAsync(s => s.Id == overdueSchedule.Id)).Status);

                // Cleanup job (ExecuteDelete on token tables)
                ctx.RefreshTokens.Add(new RefreshTokenEntity
                {
                    UserId = user.Id,
                    Token = "old-refresh-token",
                    ExpiresAt = now.AddDays(-60),
                    IsRevoked = true,
                    RevokedAt = now.AddDays(-60)
                });
                await ctx.SaveChangesAsync();
                await jobs.CleanupExpiredTokensAsync();
                Assert.False(await ctx.RefreshTokens.IgnoreQueryFilters().AnyAsync(t => t.Token == "old-refresh-token"));
            });
        }

        // ============================================================
        // Hangfire storage, background processing, retries and recurring jobs
        // ============================================================

        [Fact]
        public async Task Hangfire_storage_processes_jobs_retries_and_recurring_jobs_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async target =>
            {
                JobStorage storage = target.Provider == DatabaseProvider.PostgreSql
                    ? new PostgreSqlStorage(target.ConnectionString, _ => { }, new PostgreSqlStorageOptions
                    {
                        SchemaName = "hangfire",
                        PrepareSchemaIfNecessary = true,
                        QueuePollInterval = TimeSpan.FromSeconds(1)
                    })
                    : new SqlServerStorage(target.ConnectionString, new SqlServerStorageOptions
                    {
                        PrepareSchemaIfNecessary = true,
                        QueuePollInterval = TimeSpan.FromSeconds(1)
                    });

                var key = Guid.NewGuid().ToString("N");
                HangfireProbeJobs.Reset();

                var client = new BackgroundJobClient(storage);
                var runJobId = client.Enqueue<HangfireProbeJobs>(j => j.RunAsync(key, "processed"));
                Assert.False(string.IsNullOrWhiteSpace(runJobId));

                var retryJobId = client.Enqueue<HangfireProbeJobs>(j => j.RunWithRetryAsync(key, "retried"));
                Assert.False(string.IsNullOrWhiteSpace(retryJobId));

                var recurring = new RecurringJobManager(storage);
                recurring.AddOrUpdate(
                    "farmclaim-test-recurring-" + key,
                    () => HangfireProbeJobs.RecurringTick(),
                    Cron.Daily());
                var recurringJobs = storage.GetConnection().GetRecurringJobs();
                Assert.Contains(recurringJobs, r => r.Id == "farmclaim-test-recurring-" + key);

                var statistics = storage.GetMonitoringApi().GetStatistics();
                Assert.True(statistics.Enqueued >= 2 || statistics.Processing >= 1 || statistics.Succeeded >= 1);

                var options = new BackgroundJobServerOptions
                {
                    ServerName = "farmclaim-test-" + key,
                    WorkerCount = 2,
                    Queues = new[] { "default" },
                    SchedulePollingInterval = TimeSpan.FromSeconds(1)
                };
                using (var server = new BackgroundJobServer(options, storage))
                {
                    var deadline = DateTime.UtcNow.AddSeconds(45);
                    while (DateTime.UtcNow < deadline)
                    {
                        if (HangfireProbeJobs.Results.TryGetValue(key + ":run", out var runResult)
                            && runResult == "processed"
                            && HangfireProbeJobs.Results.TryGetValue(key + ":retry", out var retryResult)
                            && retryResult == "retried")
                            break;
                        await Task.Delay(250);
                    }
                }

                Assert.Equal("processed", HangfireProbeJobs.Results.GetValueOrDefault(key + ":run"));
                Assert.Equal("retried", HangfireProbeJobs.Results.GetValueOrDefault(key + ":retry"));
                Assert.Equal(2, HangfireProbeJobs.Attempts.GetValueOrDefault(key + ":retry"));

                // The real application jobs still carry their retry / concurrency attributes.
                var maintenanceExpire = typeof(MaintenanceJobs).GetMethod(nameof(MaintenanceJobs.ExpirePoliciesAsync))!;
                Assert.NotNull(maintenanceExpire.GetCustomAttributes(typeof(AutomaticRetryAttribute), false).SingleOrDefault());
                var aiJob = typeof(ClaimBackgroundJobService).GetMethod(nameof(ClaimBackgroundJobService.ProcessAIAnalysisAsync))!;
                Assert.NotNull(aiJob.GetCustomAttributes(typeof(AutomaticRetryAttribute), false).SingleOrDefault());
                Assert.NotNull(aiJob.GetCustomAttributes(typeof(DisableConcurrentExecutionAttribute), false).SingleOrDefault());
            });
        }

        // ============================================================
        // Demo insurance plan seeding
        // ============================================================

        [Fact]
        public async Task Demo_plan_seeding_is_idempotent_and_preserves_admin_changes_on_both_providers()
        {
            await _fixture.ForEachProviderAsync(async (target, ctx) =>
            {
                var added = await InsurancePlanSeeder.SeedAsync(ctx);
                Assert.Equal(12, added);

                var seeded = await ctx.InsurancePlans.IgnoreQueryFilters().AsNoTracking().ToListAsync();
                Assert.Equal(12, seeded.Count);
                Assert.Equal(InsurancePlanCategories.All.Length, seeded.Select(p => p.Category).Distinct().Count());
                Assert.True(seeded.Count(p => p.IsActive) >= 10);
                Assert.Equal(12, seeded.Select(p => p.Id).Distinct().Count());
                Assert.Equal(12, seeded.Select(p => p.Name.ToLowerInvariant()).Distinct().Count());
                Assert.All(seeded, p =>
                {
                    Assert.Contains(p.Id, InsurancePlanSeeder.DemoPlanIds);
                    Assert.False(string.IsNullOrWhiteSpace(p.Name));
                    Assert.False(string.IsNullOrWhiteSpace(p.Description));
                    Assert.Contains("not an insurer-approved", p.Description!, StringComparison.OrdinalIgnoreCase);
                    Assert.False(string.IsNullOrWhiteSpace(p.Category));
                    Assert.False(string.IsNullOrWhiteSpace(p.CropType));
                    Assert.Equal(InsurancePlanSeeder.DemoProviderName, p.Provider);
                    Assert.True(p.PremiumRatePerHectare > 0);
                    Assert.True(p.SumInsuredPerHectare > 0);
                    Assert.InRange(p.CoveragePercentage, 1, 100);
                    Assert.True(p.PolicyDurationMonths > 0);
                    Assert.True(p.MinAreaInHectares > 0);
                    Assert.True(p.MaxAreaInHectares >= p.MinAreaInHectares);
                    Assert.False(string.IsNullOrWhiteSpace(p.CoverageDetails));
                    Assert.False(string.IsNullOrWhiteSpace(p.Exclusions));
                    Assert.False(string.IsNullOrWhiteSpace(p.TermsAndConditions));
                    if (p.SupportsInstallments)
                    {
                        Assert.True(p.InstallmentCount > 1);
                        Assert.NotNull(p.InstallmentFrequency);
                    }
                });

                // Restarting/rerunning the seeder inserts nothing.
                Assert.Equal(0, await InsurancePlanSeeder.SeedAsync(ctx));
                Assert.Equal(12, await ctx.InsurancePlans.IgnoreQueryFilters().CountAsync());

                // Simulate admin edits and soft delete; rerunning must not overwrite or resurrect.
                var edited = await ctx.InsurancePlans.SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[0]);
                edited.Name = "Paddy Yield Shield - Admin Edition";
                edited.Description = "Admin customised description";
                edited.PremiumRatePerHectare = 1999m;
                edited.Category = "Admin Custom Category";
                edited.CoverageDetails = "Admin customised coverage";
                var deleted = await ctx.InsurancePlans.IgnoreQueryFilters().SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[1]);
                deleted.IsDeleted = true;
                deleted.IsActive = false;
                await ctx.SaveChangesAsync();

                Assert.Equal(0, await InsurancePlanSeeder.SeedAsync(ctx));

                await using var verify = _fixture.CreateContext(target, withAuditInterceptor: false);
                Assert.Equal(12, await verify.InsurancePlans.IgnoreQueryFilters().CountAsync());
                var persistedEdit = await verify.InsurancePlans.IgnoreQueryFilters()
                    .SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[0]);
                Assert.Equal("Paddy Yield Shield - Admin Edition", persistedEdit.Name);
                Assert.Equal("Admin customised description", persistedEdit.Description);
                Assert.Equal(1999m, persistedEdit.PremiumRatePerHectare);
                Assert.Equal("Admin Custom Category", persistedEdit.Category);
                Assert.Equal("Admin customised coverage", persistedEdit.CoverageDetails);
                var persistedDeleted = await verify.InsurancePlans.IgnoreQueryFilters()
                    .SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[1]);
                Assert.True(persistedDeleted.IsDeleted);
                Assert.False(persistedDeleted.IsActive);

                // Idempotent even from a brand-new DbContext (fresh startup).
                await using var restartCtx = _fixture.CreateContext(target);
                Assert.Equal(0, await InsurancePlanSeeder.SeedAsync(restartCtx));
                Assert.Equal(12, await restartCtx.InsurancePlans.IgnoreQueryFilters().CountAsync());
            });
        }

        [Fact]
        public async Task Seeded_plans_are_listed_and_detailed_with_categories_and_metadata()
        {
            await _fixture.ForEachProviderAsync(async (_, ctx) =>
            {
                await InsurancePlanSeeder.SeedAsync(ctx);

                var listHandler = new GetAllPlansQueryHandler(ctx, NullLogger<GetAllPlansQueryHandler>.Instance);
                var publicList = await listHandler.Handle(new GetAllPlansQuery(PageNumber: 1, PageSize: 50, AdminContext: false), CancellationToken.None);

                // 11 active demo plans are publicly visible; the inactive demo plan is hidden.
                Assert.Equal(11, publicList.TotalCount);
                Assert.All(publicList.Items, p =>
                {
                    Assert.True(p.IsActive);
                    Assert.False(string.IsNullOrWhiteSpace(p.Description));
                    Assert.False(string.IsNullOrWhiteSpace(p.Category));
                    Assert.True(p.PremiumRatePerHectare > 0);
                    Assert.True(p.SumInsuredPerHectare > 0);
                });
                Assert.DoesNotContain(publicList.Items, p => p.Name == "Pulses Yield Shield");
                Assert.Equal(InsurancePlanCategories.All.Length,
                    publicList.Items.Select(p => p.Category).Distinct().Count());

                var weatherCrop = await listHandler.Handle(
                    new GetAllPlansQuery(PageNumber: 1, PageSize: 50, SearchTerm: "weather-based", AdminContext: false),
                    CancellationToken.None);
                Assert.Equal(2, weatherCrop.TotalCount);

                var paddyPlans = await listHandler.Handle(
                    new GetAllPlansQuery(PageNumber: 1, PageSize: 50, CropType: "Paddy", AdminContext: false),
                    CancellationToken.None);
                Assert.Equal(2, paddyPlans.TotalCount);

                var adminList = await listHandler.Handle(
                    new GetAllPlansQuery(PageNumber: 1, PageSize: 50, AdminContext: true),
                    CancellationToken.None);
                Assert.Equal(12, adminList.TotalCount);
                Assert.Contains(adminList.Items, p => p.Name == "Pulses Yield Shield" && !p.IsActive);

                var detailHandler = new GetPlanByIdQueryHandler(ctx);
                var detail = await detailHandler.Handle(
                    new GetPlanByIdQuery(InsurancePlanSeeder.DemoPlanIds[0], AdminContext: false),
                    CancellationToken.None);
                Assert.Equal("Paddy Yield Shield", detail.Name);
                Assert.Equal(InsurancePlanCategories.Crop, detail.Category);
                Assert.False(string.IsNullOrWhiteSpace(detail.CoverageDetails));
                Assert.False(string.IsNullOrWhiteSpace(detail.Exclusions));
                Assert.False(string.IsNullOrWhiteSpace(detail.TermsAndConditions));
                Assert.NotNull(detail.MinAreaInHectares);
                Assert.NotNull(detail.MaxAreaInHectares);
                Assert.Contains("not an insurer-approved", detail.Description!, StringComparison.OrdinalIgnoreCase);

                await Assert.ThrowsAsync<NotFoundException>(() => detailHandler.Handle(
                    new GetPlanByIdQuery(InsurancePlanSeeder.DemoPlanIds[11], AdminContext: false),
                    CancellationToken.None));
            });
        }

        [Fact]
        public async Task Seeded_non_crop_plans_can_be_purchased_on_crop_farms_and_inactive_is_blocked()
        {
            await _fixture.ForEachProviderAsync(async (_, ctx) =>
            {
                await InsurancePlanSeeder.SeedAsync(ctx);

                var user = new User
                {
                    Email = "buyer@test.local",
                    FirstName = "Demo",
                    LastName = "Buyer",
                    Role = UserRole.Farmer,
                    Status = UserStatus.Active
                };
                var paddyFarm = new Farm { Name = "Paddy Plot", User = user, CropType = "Paddy", AreaInHectares = 1.5m };
                var wheatFarm = new Farm { Name = "Wheat Plot", User = user, CropType = "Wheat", AreaInHectares = 2m };
                ctx.Users.Add(user);
                ctx.Farms.AddRange(paddyFarm, wheatFarm);
                await ctx.SaveChangesAsync();

                var service = new PolicyCreationService(
                    ctx,
                    new UnitOfWork(ctx),
                    NullLogger<PolicyCreationService>.Instance);

                var paddyPlan = await ctx.InsurancePlans.AsNoTracking()
                    .SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[0]);
                var policy = await service.CreatePolicyAsync(
                    user.Id, paddyFarm.Id, paddyPlan.Id,
                    DateTime.UtcNow.Date, null, null, CancellationToken.None);

                Assert.Equal(paddyPlan.Id, policy.InsurancePlanId);
                Assert.Equal(paddyPlan.PremiumRatePerHectare * paddyFarm.AreaInHectares, policy.Premium);
                Assert.Equal(paddyPlan.SumInsuredPerHectare * paddyFarm.AreaInHectares, policy.SumInsured);
                Assert.True(await ctx.InsurancePolicies.AnyAsync(p => p.Id == policy.Id));

                // Crop-specific plan still rejects a mismatched farm crop type.
                await Assert.ThrowsAsync<ValidationException>(() => service.CreatePolicyAsync(
                    user.Id, wheatFarm.Id, paddyPlan.Id,
                    DateTime.UtcNow.Date, null, null, CancellationToken.None));

                // Non-crop category (livestock) skips the crop-type match and can be bought on a wheat farm.
                var livestockPlan = await ctx.InsurancePlans.AsNoTracking()
                    .SingleAsync(p => p.Category == InsurancePlanCategories.Livestock);
                var livestockPolicy = await service.CreatePolicyAsync(
                    user.Id, wheatFarm.Id, livestockPlan.Id,
                    DateTime.UtcNow.Date, null, null, CancellationToken.None);
                Assert.Equal(livestockPlan.Id, livestockPolicy.InsurancePlanId);

                // Inactive seeded plan is not purchasable.
                var inactivePlan = await ctx.InsurancePlans.IgnoreQueryFilters().AsNoTracking()
                    .SingleAsync(p => p.Id == InsurancePlanSeeder.DemoPlanIds[11]);
                Assert.False(inactivePlan.IsActive);
                await Assert.ThrowsAsync<NotFoundException>(() => service.CreatePolicyAsync(
                    user.Id, paddyFarm.Id, inactivePlan.Id,
                    DateTime.UtcNow.Date, null, null, CancellationToken.None));
            });
        }

        // ============================================================
        // Helpers
        // ============================================================

        private static (User User, Farm Farm, InsurancePolicy Policy) SeedGraph(
            ApplicationDbContext ctx,
            string policyNumber = "POL-0001",
            PolicyStatus policyStatus = PolicyStatus.Pending)
        {
            var user = new User
            {
                Email = $"farmer-{Guid.NewGuid():N}@test.local",
                FirstName = "Test",
                LastName = "Farmer",
                Role = UserRole.Farmer,
                Status = UserStatus.Active
            };
            var farm = new Farm
            {
                Name = "River Farm",
                User = user,
                CropType = "Rice",
                AreaInHectares = 2.5m,
                Latitude = 30.1,
                Longitude = 75.2
            };
            var policy = new InsurancePolicy
            {
                Farm = farm,
                PolicyNumber = policyNumber,
                Provider = "AgriCorp",
                CropType = "Rice",
                CoverageAmount = 100000m,
                Premium = 5000m,
                SumInsured = 100000m,
                StartDate = DateTime.UtcNow.Date,
                EndDate = DateTime.UtcNow.Date.AddMonths(6),
                Status = policyStatus
            };
            ctx.Users.Add(user);
            ctx.Farms.Add(farm);
            ctx.InsurancePolicies.Add(policy);
            return (user, farm, policy);
        }

        private static Payment NewPayment(
            InsurancePolicy policy,
            User? user,
            string orderId,
            string? receiptNumber = null,
            PaymentStatus status = PaymentStatus.Created,
            decimal amountRupees = 1000m)
        {
            return new Payment
            {
                Policy = policy,
                PolicyId = policy.Id,
                UserId = user?.Id ?? policy.Farm?.UserId ?? Guid.Empty,
                User = user,
                OrderId = orderId,
                AmountInPaise = (long)(amountRupees * 100),
                AmountInRupees = amountRupees,
                Currency = "INR",
                Status = status,
                ReceiptNumber = receiptNumber
            };
        }
    }

    public sealed class StubNotificationService : INotificationService
    {
        public List<(Guid UserId, ClaimNotificationDto Notification)> Sent { get; } = new();

        public Task SendClaimUpdateAsync(Guid userId, ClaimNotificationDto notification)
        {
            Sent.Add((userId, notification));
            return Task.CompletedTask;
        }
    }

    public class HangfireProbeJobs
    {
        public static readonly ConcurrentDictionary<string, int> Attempts = new();
        public static readonly ConcurrentDictionary<string, string> Results = new();

        public static void Reset()
        {
            Attempts.Clear();
            Results.Clear();
        }

        public Task RunAsync(string key, string value)
        {
            Results[key + ":run"] = value;
            return Task.CompletedTask;
        }

        [AutomaticRetry(Attempts = 2, DelaysInSeconds = new[] { 1 })]
        public Task RunWithRetryAsync(string key, string value)
        {
            var attempt = Attempts.AddOrUpdate(key + ":retry", 1, (_, current) => current + 1);
            if (attempt < 2)
                throw new InvalidOperationException("Simulated transient failure");

            Results[key + ":retry"] = value;
            return Task.CompletedTask;
        }

        public static void RecurringTick()
        {
        }
    }
}
