using FarmClaim.Infrastructure.Data;
using FarmClaim.Infrastructure.Data.Audit;
using FarmClaim.Infrastructure.Data.Database;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;
using Xunit;

namespace FarmClaim.Tests.Integration
{
    public sealed class ProviderTarget
    {
        public DatabaseProvider Provider { get; init; }
        public string ConnectionString { get; init; } = string.Empty;
        public string DatabaseName { get; init; } = string.Empty;
        public string MaintenanceConnectionString { get; init; } = string.Empty;
    }

    /// <summary>
    /// Spins up one throwaway SQL Server database and one throwaway PostgreSQL database,
    /// applies the real provider-specific EF Core migrations, and exposes helpers for tests.
    /// Configure via FARMCLAIM_TEST_SQLSERVER / FARMCLAIM_TEST_POSTGRES. When neither is set
    /// the integration tests are skipped so plain `dotnet test` still works without databases.
    /// Set FARMCLAIM_REQUIRE_INTEGRATION_TESTS=1 to fail when either is missing (used in CI).
    /// </summary>
    public sealed class DualDatabaseFixture : IAsyncLifetime
    {
        private readonly List<ProviderTarget> _targets = new();

        public IReadOnlyList<ProviderTarget> Targets => _targets;

        public async Task InitializeAsync()
        {
            var sqlServerConn = Environment.GetEnvironmentVariable("FARMCLAIM_TEST_SQLSERVER");
            var postgresConn = Environment.GetEnvironmentVariable("FARMCLAIM_TEST_POSTGRES");
            var require = Environment.GetEnvironmentVariable("FARMCLAIM_REQUIRE_INTEGRATION_TESTS") == "1";

            if (require && (string.IsNullOrWhiteSpace(sqlServerConn) || string.IsNullOrWhiteSpace(postgresConn)))
                throw new InvalidOperationException(
                    "FARMCLAIM_REQUIRE_INTEGRATION_TESTS=1 requires both FARMCLAIM_TEST_SQLSERVER and FARMCLAIM_TEST_POSTGRES.");

            if (!string.IsNullOrWhiteSpace(sqlServerConn))
                _targets.Add(await CreateSqlServerDatabaseAsync(sqlServerConn));

            if (!string.IsNullOrWhiteSpace(postgresConn))
                _targets.Add(await CreatePostgreSqlDatabaseAsync(postgresConn));

            foreach (var target in _targets)
            {
                await using var ctx = CreateContext(target);
                await ctx.Database.MigrateAsync();
            }

            if (require)
                Assert.Equal(2, _targets.Count);
        }

        public async Task DisposeAsync()
        {
            foreach (var target in _targets)
            {
                try
                {
                    if (target.Provider == DatabaseProvider.SqlServer)
                    {
                        await using var conn = new SqlConnection(target.MaintenanceConnectionString);
                        await conn.OpenAsync();
                        await using var cmd = conn.CreateCommand();
                        cmd.CommandText =
                            $"IF DB_ID(N'{target.DatabaseName}') IS NOT NULL BEGIN " +
                            $"ALTER DATABASE [{target.DatabaseName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; " +
                            $"DROP DATABASE [{target.DatabaseName}]; END";
                        await cmd.ExecuteNonQueryAsync();
                    }
                    else
                    {
                        await using var conn = new NpgsqlConnection(target.MaintenanceConnectionString);
                        await conn.OpenAsync();
                        await using (var terminate = conn.CreateCommand())
                        {
                            terminate.CommandText =
                                "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = @name AND pid <> pg_backend_pid()";
                            terminate.Parameters.AddWithValue("name", target.DatabaseName);
                            await terminate.ExecuteNonQueryAsync();
                        }
                        await using var drop = conn.CreateCommand();
                        drop.CommandText = $"DROP DATABASE IF EXISTS \"{target.DatabaseName}\"";
                        await drop.ExecuteNonQueryAsync();
                    }
                }
                catch
                {
                    // Best effort cleanup of throwaway test databases.
                }
            }
        }

        private static async Task<ProviderTarget> CreateSqlServerDatabaseAsync(string baseConnectionString)
        {
            var dbName = "FarmClaim_IT_" + Guid.NewGuid().ToString("N")[..12];
            var maintenanceBuilder = new SqlConnectionStringBuilder(baseConnectionString)
            {
                InitialCatalog = "master",
                Pooling = false
            };
            var maintenance = maintenanceBuilder.ConnectionString;

            await using (var conn = new SqlConnection(maintenance))
            {
                await conn.OpenAsync();
                await using var cmd = conn.CreateCommand();
                cmd.CommandText = $"CREATE DATABASE [{dbName}]";
                await cmd.ExecuteNonQueryAsync();
            }

            var targetBuilder = new SqlConnectionStringBuilder(baseConnectionString)
            {
                InitialCatalog = dbName
            };

            return new ProviderTarget
            {
                Provider = DatabaseProvider.SqlServer,
                DatabaseName = dbName,
                MaintenanceConnectionString = maintenance,
                ConnectionString = targetBuilder.ConnectionString
            };
        }

        private static async Task<ProviderTarget> CreatePostgreSqlDatabaseAsync(string baseConnectionString)
        {
            var dbName = "farmclaim_it_" + Guid.NewGuid().ToString("N")[..12];
            var maintenanceBuilder = new NpgsqlConnectionStringBuilder(baseConnectionString)
            {
                Database = "postgres",
                Pooling = false
            };
            var maintenance = maintenanceBuilder.ConnectionString;

            await using (var conn = new NpgsqlConnection(maintenance))
            {
                await conn.OpenAsync();
                await using var cmd = conn.CreateCommand();
                cmd.CommandText = $"CREATE DATABASE \"{dbName}\"";
                await cmd.ExecuteNonQueryAsync();
            }

            var targetBuilder = new NpgsqlConnectionStringBuilder(baseConnectionString)
            {
                Database = dbName
            };

            return new ProviderTarget
            {
                Provider = DatabaseProvider.PostgreSql,
                DatabaseName = dbName,
                MaintenanceConnectionString = maintenance,
                ConnectionString = targetBuilder.ConnectionString
            };
        }

        public ApplicationDbContext CreateContext(
            ProviderTarget target,
            bool withAuditInterceptor = true,
            IHttpContextAccessor? httpContextAccessor = null)
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>();
            options.ConfigureFarmClaimDatabase(target.Provider, target.ConnectionString);

            if (withAuditInterceptor)
                options.AddInterceptors(new AuditSaveChangesInterceptor(httpContextAccessor ?? new HttpContextAccessor()));

            return new ApplicationDbContext(options.Options);
        }

        public async Task ForEachProviderAsync(Func<ProviderTarget, ApplicationDbContext, Task> test)
        {
            foreach (var target in _targets)
            {
                await using var ctx = CreateContext(target);
                await ResetDataAsync(ctx);
                await test(target, ctx);
            }
        }

        public async Task ForEachProviderAsync(Func<ProviderTarget, Task> test)
        {
            foreach (var target in _targets)
            {
                await using var ctx = CreateContext(target);
                await ResetDataAsync(ctx);
                await test(target);
            }
        }

        public async Task ResetDataAsync(ApplicationDbContext ctx)
        {
            await ctx.AuditLogs.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.WebhookEvents.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.EmailChangeTokens.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.EmailVerificationCodes.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.PasswordResetTokens.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.RefreshTokens.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.ClaimImages.IgnoreQueryFilters().ExecuteDeleteAsync();

            // Break the Payment <-> PremiumSchedule reference cycle before deleting both sides.
            await ctx.Payments.IgnoreQueryFilters()
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.PremiumScheduleId, (Guid?)null));
            await ctx.PremiumSchedules.IgnoreQueryFilters()
                .ExecuteUpdateAsync(s => s.SetProperty(s => s.PaymentId, (Guid?)null));

            await ctx.PremiumSchedules.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.Payments.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.Claims.IgnoreQueryFilters().ExecuteDeleteAsync();

            // Self-referencing renewal chain: clear links before deleting all policies.
            await ctx.InsurancePolicies.IgnoreQueryFilters()
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.RenewedFromPolicyId, (Guid?)null));
            await ctx.InsurancePolicies.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.InsurancePlans.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.Farms.IgnoreQueryFilters().ExecuteDeleteAsync();
            await ctx.Users.IgnoreQueryFilters().ExecuteDeleteAsync();
        }
    }

    [CollectionDefinition("DualDatabase")]
    public sealed class DualDatabaseCollection : ICollectionFixture<DualDatabaseFixture>
    {
    }
}
