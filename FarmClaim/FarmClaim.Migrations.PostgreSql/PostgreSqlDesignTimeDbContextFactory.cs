using FarmClaim.Infrastructure.Data;
using FarmClaim.Infrastructure.Data.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FarmClaim.Migrations.PostgreSql
{
    /// <summary>
    /// Design-time factory used by `dotnet ef migrations add` / `database update` for the
    /// PostgreSQL migration set. Runtime configuration is selected from DatabaseProvider in Program.cs.
    /// </summary>
    public sealed class PostgreSqlDesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var connectionString =
                Environment.GetEnvironmentVariable("FARMCLAIM_POSTGRES_CONNECTION")
                ?? "Host=localhost;Port=5432;Database=farmclaim;Username=farmclaim;Password=farmclaim";

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .ConfigureFarmClaimDatabase(DatabaseProvider.PostgreSql, connectionString)
                .Options;

            return new ApplicationDbContext(options);
        }
    }
}
