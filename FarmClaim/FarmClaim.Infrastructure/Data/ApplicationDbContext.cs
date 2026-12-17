using FarmClaim.Application.Common.Interfaces;
using FarmClaim.Domain.Entities;
using FarmClaim.Infrastructure.Data.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Npgsql.EntityFrameworkCore.PostgreSQL;
using RefreshTokenEntity = FarmClaim.Domain.Entities.RefreshToken;

namespace FarmClaim.Infrastructure.Data
{
    public class ApplicationDbContext : DbContext, IApplicationDbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<RefreshTokenEntity> RefreshTokens { get; set; } = null!;
        public DbSet<Farm> Farms { get; set; } = null!;
        public DbSet<InsurancePlan> InsurancePlans { get; set; } = null!;
        public DbSet<InsurancePolicy> InsurancePolicies { get; set; } = null!;
        public DbSet<FarmClaim.Domain.Entities.Claim> Claims { get; set; } = null!;
        public DbSet<ClaimImage> ClaimImages { get; set; } = null!;
        public DbSet<PasswordResetToken> PasswordResetTokens { get; set; } = null!;
        public DbSet<EmailVerificationCode> EmailVerificationCodes { get; set; } = null!;
        public DbSet<EmailChangeToken> EmailChangeTokens { get; set; } = null!;
        public DbSet<Payment> Payments { get; set; } = null!;
        public DbSet<PremiumSchedule> PremiumSchedules { get; set; } = null!;
        public DbSet<WebhookEvent> WebhookEvents { get; set; } = null!;
        public DbSet<AuditLog> AuditLogs { get; set; } = null!;

        private bool IsPostgreSql => Database.IsNpgsql();

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            base.ConfigureConventions(configurationBuilder);

            if (IsPostgreSql)
            {
                // Map DateTime/DateTime? to timestamptz and normalize all values to UTC.
                configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
                configurationBuilder.Properties<DateTime>().HaveColumnType("timestamp with time zone");
            }
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

            // === Provider-specific mappings ===

            // Filtered unique indexes (soft-delete aware plan names, nullable receipt numbers).
            ConfigureFilteredIndex(
                modelBuilder.Entity<InsurancePlan>().HasIndex(p => p.Name).IsUnique(),
                sqlServerFilter: "[IsDeleted] = 0",
                postgreSqlFilter: "\"IsDeleted\" = false");

            ConfigureFilteredIndex(
                modelBuilder.Entity<Payment>().HasIndex(p => p.ReceiptNumber).IsUnique(),
                sqlServerFilter: "[ReceiptNumber] IS NOT NULL",
                postgreSqlFilter: "\"ReceiptNumber\" IS NOT NULL");

            // Optimistic concurrency on InsurancePolicy:
            // SQL Server uses a native rowversion column; PostgreSQL uses a bytea token
            // rotated in SaveChanges (see PrepareEntities).
            var rowVersion = modelBuilder.Entity<InsurancePolicy>().Property(p => p.RowVersion);
            if (IsPostgreSql)
            {
                rowVersion
                    .IsConcurrencyToken()
                    .ValueGeneratedNever()
                    .HasColumnType("bytea")
                    .IsRequired();
            }
            else
            {
                // SQL Server (and EF InMemory in unit tests): store-generated row version.
                rowVersion.IsRowVersion();
            }

            // === Global Query Filters (Soft Delete) ===
            // Only "core" entities have soft-delete filters.
            // Token/audit entities (RefreshToken, PasswordResetToken, EmailVerificationCode,
            // EmailChangeToken) intentionally have NO filter — they must remain queryable
            // for cleanup jobs and audit trails even after a user is soft-deleted.
            modelBuilder.Entity<User>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<Farm>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<InsurancePlan>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<InsurancePolicy>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<FarmClaim.Domain.Entities.Claim>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<ClaimImage>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<PremiumSchedule>().HasQueryFilter(e => !e.IsDeleted);
        }

        private void ConfigureFilteredIndex(
            IndexBuilder indexBuilder,
            string sqlServerFilter,
            string postgreSqlFilter)
        {
            indexBuilder.HasFilter(IsPostgreSql ? postgreSqlFilter : sqlServerFilter);
        }

        public override int SaveChanges(bool acceptAllChangesOnSuccess)
        {
            // Preserve the original sync-save behavior (callers such as test seeding can set
            // CreatedAt explicitly); only rotate the PostgreSQL concurrency token here.
            RotatePostgreSqlRowVersions();
            return base.SaveChanges(acceptAllChangesOnSuccess);
        }

        public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
        {
            PrepareEntities();
            return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }

        public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            PrepareEntities();
            return await base.SaveChangesAsync(ct);
        }

        private void PrepareEntities()
        {
            foreach (var entry in ChangeTracker.Entries<BaseEntity>())
            {
                if (entry.State == EntityState.Added)
                    entry.Entity.CreatedAt = DateTime.UtcNow;

                if (entry.State == EntityState.Modified)
                    entry.Entity.UpdatedAt = DateTime.UtcNow;
            }

            RotatePostgreSqlRowVersions();
        }

        private void RotatePostgreSqlRowVersions()
        {
            if (!IsPostgreSql)
                return;

            // PostgreSQL has no auto-updating rowversion column; rotate the token in the
            // application so EF includes the original value in the UPDATE WHERE clause.
            foreach (var entry in ChangeTracker.Entries<InsurancePolicy>())
            {
                if (entry.State == EntityState.Added || entry.State == EntityState.Modified)
                    entry.Entity.RowVersion = Guid.NewGuid().ToByteArray();
            }
        }
    }
}
