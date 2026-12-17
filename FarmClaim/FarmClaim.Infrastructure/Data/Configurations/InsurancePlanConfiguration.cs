using FarmClaim.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FarmClaim.Infrastructure.Data.Configurations
{
    public class InsurancePlanConfiguration : IEntityTypeConfiguration<InsurancePlan>
    {
        public void Configure(EntityTypeBuilder<InsurancePlan> b)
        {
            b.ToTable("InsurancePlans");
            b.HasKey(p => p.Id);

            b.Property(p => p.Name).IsRequired().HasMaxLength(200);
            b.Property(p => p.Description).HasMaxLength(2000);
            b.Property(p => p.Category).HasMaxLength(100);
            // CoverageDetails, Exclusions and TermsAndConditions are long-form text
            // (nvarchar(max) on SQL Server, text on PostgreSQL).
            b.Property(p => p.CropType).IsRequired().HasMaxLength(100);
            b.Property(p => p.Provider).IsRequired().HasMaxLength(200);

            b.Property(p => p.PremiumRatePerHectare)
                .IsRequired()
                .HasColumnType("decimal(18, 2)");

            b.Property(p => p.SumInsuredPerHectare)
                .IsRequired()
                .HasColumnType("decimal(18, 2)");

            b.Property(p => p.CoveragePercentage)
                .IsRequired()
                .HasColumnType("decimal(5, 2)");

            b.Property(p => p.MinAreaInHectares).HasColumnType("decimal(18, 2)");
            b.Property(p => p.MaxAreaInHectares).HasColumnType("decimal(18, 2)");

            b.Property(p => p.PolicyDurationMonths).IsRequired();
            b.Property(p => p.IsActive).IsRequired().HasDefaultValue(true);

            // Unique index is filtered per provider in ApplicationDbContext.OnModelCreating.
            b.HasIndex(p => p.Name)
                .IsUnique();

            b.HasIndex(p => p.CropType);
            b.HasIndex(p => p.IsActive);

            // NOTE: The relationship to InsurancePolicy is configured in
            // InsurancePolicyConfiguration.cs to ensure InsurancePlanId is
            // treated as nullable (Guid?) with ON DELETE Restrict.
            // Defining it here caused EF to mark the FK as NOT NULL,
            // which conflicts with ON DELETE SET NULL.
        }
    }
}