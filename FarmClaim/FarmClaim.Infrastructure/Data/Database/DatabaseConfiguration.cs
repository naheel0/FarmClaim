using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;

namespace FarmClaim.Infrastructure.Data.Database
{
    public enum DatabaseProvider
    {
        SqlServer,
        PostgreSql
    }

    public static class DatabaseConfiguration
    {
        public const string ProviderConfigKey = "DatabaseProvider";
        public const string SqlServerMigrationsAssembly = "FarmClaim.Infrastructure";
        public const string PostgreSqlMigrationsAssembly = "FarmClaim.Migrations.PostgreSql";
        public const string DefaultConnectionName = "DefaultConnection";

        /// <summary>
        /// Reads DatabaseProvider from configuration/environment.
        /// Missing value defaults to SqlServer so existing deployments keep working unchanged.
        /// </summary>
        public static DatabaseProvider GetProvider(this IConfiguration configuration)
        {
            var raw = configuration[ProviderConfigKey];
            if (string.IsNullOrWhiteSpace(raw))
                return DatabaseProvider.SqlServer;

            return Parse(raw);
        }

        public static DatabaseProvider Parse(string? value)
        {
            var normalized = value?.Trim();
            if (string.IsNullOrEmpty(normalized))
                return DatabaseProvider.SqlServer;

            if (normalized.Equals("SqlServer", StringComparison.OrdinalIgnoreCase)
                || normalized.Equals("SQLServer", StringComparison.OrdinalIgnoreCase)
                || normalized.Equals("MSSQL", StringComparison.OrdinalIgnoreCase)
                || normalized.Equals("Sql", StringComparison.OrdinalIgnoreCase))
                return DatabaseProvider.SqlServer;

            if (normalized.Equals("PostgreSQL", StringComparison.OrdinalIgnoreCase)
                || normalized.Equals("Postgres", StringComparison.OrdinalIgnoreCase)
                || normalized.Equals("Npgsql", StringComparison.OrdinalIgnoreCase))
                return DatabaseProvider.PostgreSql;

            throw new InvalidOperationException(
                $"Unsupported DatabaseProvider '{value}'. Supported values are 'SqlServer' and 'PostgreSQL'.");
        }

        /// <summary>
        /// Resolves the connection string for the selected provider.
        /// A provider-specific key (ConnectionStrings:SqlServer or ConnectionStrings:PostgreSql)
        /// wins when configured; otherwise the existing ConnectionStrings:DefaultConnection is used.
        /// </summary>
        public static string GetConnectionString(this IConfiguration configuration, DatabaseProvider provider)
        {
            var providerKey = provider == DatabaseProvider.PostgreSql ? "PostgreSql" : "SqlServer";
            var connectionString = configuration.GetConnectionString(providerKey);
            if (string.IsNullOrWhiteSpace(connectionString))
                connectionString = configuration.GetConnectionString(DefaultConnectionName);

            if (string.IsNullOrWhiteSpace(connectionString))
                throw new InvalidOperationException(
                    $"No connection string configured for {provider}. " +
                    $"Set ConnectionStrings:{providerKey} or ConnectionStrings:{DefaultConnectionName}.");

            return connectionString;
        }

        /// <summary>
        /// Configures the shared ApplicationDbContext for the selected provider, including its
        /// dedicated migrations assembly and transient-failure retry strategy.
        /// </summary>
        public static DbContextOptionsBuilder ConfigureFarmClaimDatabase(
            this DbContextOptionsBuilder options,
            DatabaseProvider provider,
            string connectionString)
        {
            options.ReplaceService<IModelCacheKeyFactory, DatabaseModelCacheKeyFactory>();

            switch (provider)
            {
                case DatabaseProvider.PostgreSql:
                    options.UseNpgsql(connectionString, npgsql =>
                    {
                        npgsql.MigrationsAssembly(PostgreSqlMigrationsAssembly);
                        npgsql.EnableRetryOnFailure(
                            maxRetryCount: 3,
                            maxRetryDelay: TimeSpan.FromSeconds(10),
                            errorCodesToAdd: null);
                    });
                    break;

                case DatabaseProvider.SqlServer:
                    options.UseSqlServer(connectionString, sql =>
                    {
                        sql.MigrationsAssembly(SqlServerMigrationsAssembly);
                        // Azure SQL transient faults (gateway failovers, deadlocks, throttling) get
                        // retried instead of surfacing as 500s. Safe because UnitOfWork wraps its
                        // transactions in CreateExecutionStrategy, which this requires.
                        sql.EnableRetryOnFailure(
                            maxRetryCount: 3,
                            maxRetryDelay: TimeSpan.FromSeconds(10),
                            errorNumbersToAdd: null);
                    });
                    break;

                default:
                    throw new InvalidOperationException($"Unsupported database provider '{provider}'.");
            }

            return options;
        }

        public static DbContextOptionsBuilder<TContext> ConfigureFarmClaimDatabase<TContext>(
            this DbContextOptionsBuilder<TContext> options,
            DatabaseProvider provider,
            string connectionString)
            where TContext : DbContext
        {
            ((DbContextOptionsBuilder)options).ConfigureFarmClaimDatabase(provider, connectionString);
            return options;
        }
    }

    /// <summary>
    /// EF Core caches the model per DbContext type. Because a few mappings differ by provider
    /// (row version strategy and filtered index syntax), include the provider in the cache key so
    /// SQL Server and PostgreSQL contexts can safely coexist in one process (e.g. tests).
    /// </summary>
    public sealed class DatabaseModelCacheKeyFactory : IModelCacheKeyFactory
    {
        public object Create(DbContext context, bool designTime)
            => (context.GetType(), context.Database.ProviderName, designTime);
    }
}
