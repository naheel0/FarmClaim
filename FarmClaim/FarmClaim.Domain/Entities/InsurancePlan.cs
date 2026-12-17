using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using FarmClaim.Domain.Enums;

namespace FarmClaim.Domain.Entities
{
    [Table("InsurancePlans")]
    public class InsurancePlan : BaseEntity
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(2000)]
        public string? Description { get; set; }

        /// <summary>
        /// Insurance category (e.g. Crop Insurance, Livestock Insurance).
        /// Nullable for backward compatibility with plans created before categories existed.
        /// </summary>
        [MaxLength(100)]
        public string? Category { get; set; }

        public string? CoverageDetails { get; set; }

        public string? Exclusions { get; set; }

        public string? TermsAndConditions { get; set; }

        [Required]
        [MaxLength(100)]
        public string CropType { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Provider { get; set; } = string.Empty;

        /// <summary>
        /// Premium cost per hectare (e.g., 1500.00 ₹/ha).
        /// </summary>
        [Required]
        [Column(TypeName = "decimal(18, 2)")]
        public decimal PremiumRatePerHectare { get; set; }

        /// <summary>
        /// Maximum sum insured per hectare (e.g., 50000.00 ₹/ha).
        /// </summary>
        [Required]
        [Column(TypeName = "decimal(18, 2)")]
        public decimal SumInsuredPerHectare { get; set; }

        /// <summary>
        /// Percentage of sum insured that is covered (e.g., 80.00 = 80%).
        /// </summary>
        [Required]
        [Column(TypeName = "decimal(5, 2)")]
        public decimal CoveragePercentage { get; set; }

        [Column(TypeName = "decimal(18, 2)")]
        public decimal? MinAreaInHectares { get; set; }

        [Column(TypeName = "decimal(18, 2)")]
        public decimal? MaxAreaInHectares { get; set; }

        [Required]
        public int PolicyDurationMonths { get; set; } = 12;

        [Required]
        public bool IsActive { get; set; } = true;

        // Installment fields
        public bool SupportsInstallments { get; set; } = false;
        public InstallmentFrequency? InstallmentFrequency { get; set; }
        public int? InstallmentCount { get; set; }

        public virtual ICollection<InsurancePolicy> Policies { get; set; } = new List<InsurancePolicy>();
    }
}