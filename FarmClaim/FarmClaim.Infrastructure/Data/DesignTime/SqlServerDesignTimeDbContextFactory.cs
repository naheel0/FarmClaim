using FarmClaim.Infrastructure.Data;
using FarmClaim.Infrastructure.Data.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FarmClaim.Infrastructure.Data.DesignTime
{
    /// <summary>
    /// Design-time factory for the SQL Server migration set that lives in this assembly
    /// (FarmClaim.Infrastructure/Migrations). Runtime configuration is selected from
    /// DatabaseProvider in Program.cs.
    /// </summary>
    public sealed class SqlServerDesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var connectionString =
                Environment.GetEnvironmentVariable("FARMCLAIM_SQLSERVER_CONNECTION")
                ?? "Server=(localdb)\\MSSQLLocalDB;Database=FarmClaim;Trusted_Connection=True;TrustServerCertificate=True;";

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .ConfigureFarmClaimDatabase(DatabaseProvider.SqlServer, connectionString)
                .Options;

            return new ApplicationDbContext(options);
        }
    }
}
