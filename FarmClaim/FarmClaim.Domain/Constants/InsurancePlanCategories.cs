namespace FarmClaim.Domain.Constants
{
    /// <summary>
    /// Categories used by the insurance plan catalogue. Kept as constants so seeding,
    /// policy eligibility checks and API filters agree on the exact labels.
    /// </summary>
    public static class InsurancePlanCategories
    {
        public const string Crop = "Crop Insurance";
        public const string WeatherBasedCrop = "Weather-Based Crop Insurance";
        public const string Livestock = "Livestock Insurance";
        public const string FarmEquipment = "Farm Equipment Insurance";
        public const string FarmProperty = "Farm Property Insurance";
        public const string Horticulture = "Horticulture Insurance";
        public const string SoilAndLandProtection = "Soil and Land Protection Insurance";

        public static readonly string[] All =
        {
            Crop,
            WeatherBasedCrop,
            Livestock,
            FarmEquipment,
            FarmProperty,
            Horticulture,
            SoilAndLandProtection
        };

        /// <summary>
        /// Legacy/admin-created plans without a category keep the existing crop-match rule.
        /// Non-crop categories (livestock, equipment, property, soil) apply to any farm.
        /// </summary>
        public static bool RequiresCropMatch(string? category)
        {
            if (string.IsNullOrWhiteSpace(category))
                return true;

            return category.Equals(Crop, StringComparison.OrdinalIgnoreCase)
                || category.Equals(WeatherBasedCrop, StringComparison.OrdinalIgnoreCase)
                || category.Equals(Horticulture, StringComparison.OrdinalIgnoreCase);
        }
    }
}
