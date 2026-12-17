using FarmClaim.Domain.Constants;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FarmClaim.Infrastructure.Data.Seed
{
    /// <summary>
    /// Inserts the default demo insurance plan catalogue. Idempotent:
    /// - Uses stable GUIDs and unique plan names so restarts never duplicate rows.
    /// - Skips any row that already exists (including soft-deleted or admin-modified rows),
    ///   so administrator changes and removals are never overwritten.
    /// The catalogue is illustrative demo data for the Indian agricultural market, not
    /// actual insurer-approved products or government schemes.
    /// </summary>
    public static class InsurancePlanSeeder
    {
        public const string DemoProviderName = "FarmClaim Demo Insurance";
        public const string DemoDisclaimer =
            "Illustrative demo product only - not an insurer-approved policy or government scheme.";

        public static readonly Guid[] DemoPlanIds =
        {
            Guid.Parse("d1000000-0000-4000-8000-000000000001"),
            Guid.Parse("d1000000-0000-4000-8000-000000000002"),
            Guid.Parse("d1000000-0000-4000-8000-000000000003"),
            Guid.Parse("d1000000-0000-4000-8000-000000000004"),
            Guid.Parse("d1000000-0000-4000-8000-000000000005"),
            Guid.Parse("d1000000-0000-4000-8000-000000000006"),
            Guid.Parse("d1000000-0000-4000-8000-000000000007"),
            Guid.Parse("d1000000-0000-4000-8000-000000000008"),
            Guid.Parse("d1000000-0000-4000-8000-000000000009"),
            Guid.Parse("d1000000-0000-4000-8000-000000000010"),
            Guid.Parse("d1000000-0000-4000-8000-000000000011"),
            Guid.Parse("d1000000-0000-4000-8000-000000000012")
        };

        /// <summary>Returns fresh InsurancePlan instances for the demo catalogue.</summary>
        public static IReadOnlyList<InsurancePlan> GetDemoPlans() => new List<InsurancePlan>
        {
            new()
            {
                Id = DemoPlanIds[0],
                Name = "Paddy Yield Shield",
                Category = InsurancePlanCategories.Crop,
                CropType = "Paddy",
                Provider = DemoProviderName,
                Description = "Seasonal yield protection for irrigated and rain-fed paddy against hailstorm, flood, drought and notified pest or disease damage. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 1200m,
                SumInsuredPerHectare = 45000m,
                CoveragePercentage = 80m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 25m,
                PolicyDurationMonths = 6,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Standing crop loss from hailstorm, cyclonic rain, flood, inundation, drought and notified pest or disease outbreaks.\nPost-harvest loss cover for up to 14 days while the crop is in cut-and-spread condition.\nLocalized calamity assessment included for blocks of 1 hectare or more.",
                Exclusions = "War, nuclear risks, malicious damage, theft and grazing by stray cattle.\nLoss after the 14-day post-harvest window or after the policy end date.\nPre-existing damage, undeclared crop area or crops grown outside the declared season.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover starts on the selected start date and runs for 6 months.\nSum insured = sum insured per hectare x insured area; payout depends on the assessed damage percentage and the 80% coverage limit.\nClaims require geo-tagged photos, incident date, weather verification and proof of sowing."
            },
            new()
            {
                Id = DemoPlanIds[1],
                Name = "Wheat Yield Shield",
                Category = InsurancePlanCategories.Crop,
                CropType = "Wheat",
                Provider = DemoProviderName,
                Description = "Rabi-season wheat cover for yield loss caused by hail, frost, unseasonal rain, flood and localized pest attacks. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 900m,
                SumInsuredPerHectare = 35000m,
                CoveragePercentage = 80m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 25m,
                PolicyDurationMonths = 6,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Yield loss from hailstorm, frost, unseasonal rainfall, flood and waterlogging during the Rabi season.\nNotified pest and disease incidence assessed by the claim review team.\nPost-harvest loss cover for up to 14 days in cut-and-spread storage conditions.",
                Exclusions = "War, nuclear risks, intentional damage, theft and damage by domestic or stray animals.\nLoss arising from late sowing, poor seed quality or failure to follow recommended agronomy.\nClaims reported after the policy end date.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover runs for 6 months from the selected start date.\nPayout is capped at the sum insured per hectare x insured area, subject to the 80% coverage limit and damage assessment.\nWeather verification for the farm location and incident date is required for claims."
            },
            new()
            {
                Id = DemoPlanIds[2],
                Name = "Cotton Yield Shield",
                Category = InsurancePlanCategories.Crop,
                CropType = "Cotton",
                Provider = DemoProviderName,
                Description = "Long-duration cotton protection for rainfall deficiency, excess rain, pest outbreaks and storm damage, with a three-installment premium option. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 1800m,
                SumInsuredPerHectare = 60000m,
                CoveragePercentage = 80m,
                MinAreaInHectares = 1m,
                MaxAreaInHectares = 20m,
                PolicyDurationMonths = 9,
                IsActive = true,
                SupportsInstallments = true,
                InstallmentCount = 3,
                InstallmentFrequency = InstallmentFrequency.Monthly,
                CoverageDetails = "Standing crop loss from storm, hailstorm, flood, drought and pink bollworm or whitefly outbreak.\nSowing failure cover when germination falls below the notified threshold due to weather.\nInstallment premium option spreads the premium across three monthly payments.",
                Exclusions = "War, nuclear risks, theft, malicious damage and grazing by stray cattle.\nLoss after harvest or from unapproved pesticides and seed varieties.\nPre-existing damage or crops grown beyond the declared area.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 9 months from the start date and the premium can be paid in 3 monthly installments.\nSum insured = sum insured per hectare x insured area; maximum payout is 80% of assessed loss subject to the sum insured.\nClaims need geo-tagged photos, incident date, weather verification and input purchase evidence where applicable."
            },
            new()
            {
                Id = DemoPlanIds[3],
                Name = "Sugarcane Yield Shield",
                Category = InsurancePlanCategories.Crop,
                CropType = "Sugarcane",
                Provider = DemoProviderName,
                Description = "Annual cover for sugarcane yield loss due to flood, waterlogging, cyclone, drought and major pest or disease outbreaks. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 2200m,
                SumInsuredPerHectare = 85000m,
                CoveragePercentage = 75m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 15m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = true,
                InstallmentCount = 2,
                InstallmentFrequency = InstallmentFrequency.Quarterly,
                CoverageDetails = "Yield loss from cyclone, flood, waterlogging, drought and red rot or shoot borer outbreaks.\nRatoon crop protection for one cycle when the crop is damaged before the harvest window.\nTransport or mill-gate rejection cover for up to 7 days after cutting due to weather events.",
                Exclusions = "War, nuclear risks, theft, malicious damage and losses from fire outside the farm plot.\nLoss caused by delayed harvesting, poor drainage or use of uncertified planting material.\nLoss after the crushing season or beyond the policy period.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 12 months and premium can be paid in 2 quarterly installments.\nSum insured = sum insured per hectare x insured area; settlement is based on assessed damage and the 75% coverage limit.\nClaims require incident photos, farm geo-tags and weather verification."
            },
            new()
            {
                Id = DemoPlanIds[4],
                Name = "Monsoon Rainfall Shield",
                Category = InsurancePlanCategories.WeatherBasedCrop,
                CropType = "Paddy",
                Provider = DemoProviderName,
                Description = "Parametric-style weather cover that pays when seasonal rainfall at the farm location is significantly below or above the normal range for the Kharif paddy season. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 750m,
                SumInsuredPerHectare = 30000m,
                CoveragePercentage = 90m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 30m,
                PolicyDurationMonths = 4,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Rainfall deficiency cover when cumulative seasonal rainfall is below the trigger threshold for the farm's weather grid.\nExcess rainfall and prolonged dry-spell cover during the sowing and flowering stages.\nPayout is linked to the weather data for the farm coordinates and incident period, reducing physical inspection needs.",
                Exclusions = "Losses not linked to the recorded rainfall deficit or excess for the farm's weather grid.\nWar, nuclear risks, theft and non-weather pest or disease losses.\nClaims without valid farm coordinates or reported outside the policy period.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover runs for 4 months of the Kharif season from the selected start date.\nPayout is calculated from recorded weather data against the product triggers and is capped at the sum insured per hectare x insured area.\nThis demo does not rely on any government scheme or actual insurer trigger table."
            },
            new()
            {
                Id = DemoPlanIds[5],
                Name = "Heat Stress Weather Shield",
                Category = InsurancePlanCategories.WeatherBasedCrop,
                CropType = "Wheat",
                Provider = DemoProviderName,
                Description = "Weather-index cover for wheat during the Rabi season against prolonged heat stress and unseasonal temperature spikes during grain filling. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 600m,
                SumInsuredPerHectare = 28000m,
                CoveragePercentage = 90m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 30m,
                PolicyDurationMonths = 4,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Heat-stress payout when maximum temperature exceeds the trigger for the notified number of consecutive days.\nTerminal heat and unseasonal rain index cover during flowering and grain filling.\nUses the recorded weather for the farm coordinates to assess the index without a field visit.",
                Exclusions = "Losses from pest, disease, frost or hail that are not caused by the temperature index.\nFarms without valid coordinates or crops outside the declared Rabi window.\nWar, nuclear risks and intentional damage.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 4 months of the Rabi season from the selected start date.\nPayout depends on the recorded temperature index against the demo triggers and is capped at the sum insured per hectare x insured area.\nWeather data for the farm location and policy dates is required for claim verification."
            },
            new()
            {
                Id = DemoPlanIds[6],
                Name = "Dairy & Cattle Livestock Cover",
                Category = InsurancePlanCategories.Livestock,
                CropType = "Livestock",
                Provider = DemoProviderName,
                Description = "Cover for milch and draught cattle against accidental death, illness, natural calamity and transit risks, with a per-hectare equivalent pricing basis for this demo platform. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 4500m,
                SumInsuredPerHectare = 120000m,
                CoveragePercentage = 85m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 10m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Accidental death, permanent disability and loss of milk yield following illness or injury for covered cattle.\nNatural calamity, flood, fire, lightning and transit cover within the service area.\nVeterinary treatment support and emergency slaughter cover subject to assessment.",
                Exclusions = "Pre-existing illness, pregnancy complications, intentional slaughter or theft without FIR.\nAnimals without ear tagging, vaccination records or ownership proof.\nWar, nuclear risks and self-inflicted injury.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover runs for 12 months from the selected start date and is priced per hectare equivalent on this demo platform (indicatively covering up to five milch animals per hectare equivalent).\nPayout is based on the assessed loss and is capped at the sum insured per hectare x insured area.\nClaims require animal identification, veterinary certificate, photographs and incident evidence."
            },
            new()
            {
                Id = DemoPlanIds[7],
                Name = "Tractor & Farm Equipment Cover",
                Category = InsurancePlanCategories.FarmEquipment,
                CropType = "Farm Equipment",
                Provider = DemoProviderName,
                Description = "Protection for tractors, rotavators, pumps, harvesters and other farm machinery against fire, flood, accident and breakdown-related losses. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 3500m,
                SumInsuredPerHectare = 80000m,
                CoveragePercentage = 90m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 20m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Fire, lightning, flood, inundation, storm and accidental damage to listed farm machinery.\nTheft of equipment with valid FIR and transit damage up to the notified limit.\nStandalone pump-set and tractor-implement cover listed under one farm equipment schedule.",
                Exclusions = "Mechanical or electrical breakdown without an accidental external event.\nNormal wear and tear, tyres, tubes and consumable parts.\nWar, nuclear risks, intentional damage and use outside the declared purpose.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 12 months and applies to equipment declared at policy inception.\nPayout is based on repair or replacement cost assessment, subject to depreciation and the 90% coverage limit; maximum payout is the sum insured per hectare x insured area.\nClaims require invoices, photographs, FIR where applicable and repair estimates."
            },
            new()
            {
                Id = DemoPlanIds[8],
                Name = "Farm Property & Barn Cover",
                Category = InsurancePlanCategories.FarmProperty,
                CropType = "Farm Property",
                Provider = DemoProviderName,
                Description = "Cover for farm houses, barns, storage sheds, fences and stored inputs against fire, storm, flood, theft and allied perils. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 2800m,
                SumInsuredPerHectare = 100000m,
                CoveragePercentage = 85m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 10m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Fire, lightning, explosion, storm, flood, inundation and subsidence damage to farm buildings and boundary walls.\nBurglary and theft of stored seeds, fertilizers and equipment kept in the insured shed.\nTemporary accommodation and debris removal costs up to the notified sub-limit.",
                Exclusions = "War, nuclear risks, intentional damage and losses from poor construction or lack of maintenance.\nLuxury fittings, cash, jewellery and high-value personal property.\nLoss to buildings used for non-agricultural commercial purposes.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 12 months and applies to the structures and stored items declared by the farmer.\nPayout is based on assessed damage or reconstruction cost, subject to the 85% coverage limit and the sum insured per hectare x insured area.\nClaims need photographs, asset list, FIR for theft and repair or replacement estimates."
            },
            new()
            {
                Id = DemoPlanIds[9],
                Name = "Mango & Banana Orchard Cover",
                Category = InsurancePlanCategories.Horticulture,
                CropType = "Horticulture",
                Provider = DemoProviderName,
                Description = "Horticulture cover for mango, banana and mixed fruit orchards against cyclone, hail, frost, unseasonal rain and pest or disease outbreaks. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 3000m,
                SumInsuredPerHectare = 75000m,
                CoveragePercentage = 80m,
                MinAreaInHectares = 0.25m,
                MaxAreaInHectares = 10m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = true,
                InstallmentCount = 2,
                InstallmentFrequency = InstallmentFrequency.Quarterly,
                CoverageDetails = "Orchard loss from cyclone, hailstorm, frost, unseasonal rain and flood during flowering and fruiting.\nNotified pest and disease outbreaks affecting mango and banana orchards.\nPost-harvest loss during transport up to the notified distance and value limit.",
                Exclusions = "Loss from old age, poor orchard management, delayed pruning or unapproved planting material.\nWar, nuclear risks, theft and malicious damage.\nLoss after harvest beyond the notified transport window.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover runs for 12 months and premium can be paid in 2 quarterly installments.\nPayout is based on orchard damage assessment and capped at the sum insured per hectare x insured area within the 80% coverage limit.\nClaims require geo-tagged photos, incident date evidence and weather verification."
            },
            new()
            {
                Id = DemoPlanIds[10],
                Name = "Soil Health & Land Restoration Cover",
                Category = InsurancePlanCategories.SoilAndLandProtection,
                CropType = "All Crops",
                Provider = DemoProviderName,
                Description = "Protection for the cost of restoring farmland after soil erosion, salinization, contamination or severe land degradation events. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 500m,
                SumInsuredPerHectare = 20000m,
                CoveragePercentage = 70m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 30m,
                PolicyDurationMonths = 12,
                IsActive = true,
                SupportsInstallments = false,
                CoverageDetails = "Cost of soil testing, gypsum or organic amendment, re-leveling and bunding after a covered erosion or salinization event.\nRestoration of field drainage channels, check dams and erosion-control structures damaged by flood or storm.\nReplanting support for perennial grass or cover crops used for soil stabilization.",
                Exclusions = "Gradual degradation from farming practices, over-irrigation or lack of crop rotation.\nLand acquisition, industrial contamination and legal disputes over land ownership.\nWar, nuclear risks and damage from unauthorized construction.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nCover is for 12 months and applies to the declared farmland area.\nPayout is based on approved restoration estimates and capped at the sum insured per hectare x insured area within the 70% coverage limit.\nClaims require soil or lab test reports, geo-tagged photographs, incident evidence and contractor estimates."
            },
            new()
            {
                Id = DemoPlanIds[11],
                Name = "Pulses Yield Shield",
                Category = InsurancePlanCategories.Crop,
                CropType = "Pulses",
                Provider = DemoProviderName,
                Description = "Seasonal cover for gram, tur and other pulses against drought, excess rain, hailstorm and pest damage. This entry is seeded inactive to demonstrate plan status controls. Demo catalogue data only - not an insurer-approved policy or government scheme.",
                PremiumRatePerHectare = 700m,
                SumInsuredPerHectare = 25000m,
                CoveragePercentage = 75m,
                MinAreaInHectares = 0.5m,
                MaxAreaInHectares = 20m,
                PolicyDurationMonths = 6,
                IsActive = false,
                SupportsInstallments = false,
                CoverageDetails = "Yield loss from drought, excess rainfall, hailstorm, flood and notified pod borer or wilt outbreaks.\nSowing failure cover when germination fails due to deficient rainfall.\nPost-harvest loss cover for up to 10 days in cut-and-spread storage.",
                Exclusions = "War, nuclear risks, theft, malicious damage and stray cattle grazing.\nLoss from uncertified seed, poor storage or delayed harvest beyond the post-harvest window.\nPre-existing damage and undeclared area.",
                TermsAndConditions = "Illustrative demo product only - not an insurer-approved policy or government scheme.\nThis demo plan is seeded inactive and is hidden from the public catalogue until an administrator activates it.\nCover, when activated, runs for 6 months from the start date with a 75% coverage limit.\nSum insured = sum insured per hectare x insured area; claims require photos, incident date and weather verification."
            }
        };

        /// <summary>
        /// Inserts any missing demo plans. Returns the number of rows inserted.
        /// Existing rows are never updated, undeleted or duplicated.
        /// </summary>
        public static async Task<int> SeedAsync(
            ApplicationDbContext context,
            ILogger? logger = null,
            CancellationToken ct = default)
        {
            var demoPlans = GetDemoPlans();

            // IgnoreQueryFilters so soft-deleted plans are treated as existing and not resurrected.
            var existing = await context.InsurancePlans
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Select(p => new { p.Id, p.Name })
                .ToListAsync(ct);

            var existingIds = existing.Select(p => p.Id).ToHashSet();
            var existingNames = existing
                .Select(p => p.Name.Trim().ToLowerInvariant())
                .ToHashSet();

            var toInsert = demoPlans
                .Where(p => !existingIds.Contains(p.Id)
                            && !existingNames.Contains(p.Name.Trim().ToLowerInvariant()))
                .ToList();

            if (toInsert.Count == 0)
            {
                logger?.LogInformation("Demo insurance plans already present; seeder skipped.");
                return 0;
            }

            await context.InsurancePlans.AddRangeAsync(toInsert, ct);
            await context.SaveChangesAsync(ct);

            logger?.LogInformation("Seeded {Count} demo insurance plans.", toInsert.Count);
            return toInsert.Count;
        }
    }
}
