using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace FarmClaim.Infrastructure.Data.Database
{
    /// <summary>
    /// PostgreSQL timestamptz requires UTC DateTime values; Npgsql throws on Unspecified/Local
    /// kinds. The application stores UTC throughout, so normalize on write and mark UTC on read.
    /// </summary>
    public sealed class UtcDateTimeConverter : ValueConverter<DateTime, DateTime>
    {
        public UtcDateTimeConverter()
            : base(
                v => v.Kind == DateTimeKind.Utc
                    ? v
                    : v.Kind == DateTimeKind.Unspecified
                        ? DateTime.SpecifyKind(v, DateTimeKind.Utc)
                        : v.ToUniversalTime(),
                v => DateTime.SpecifyKind(v, DateTimeKind.Utc))
        {
        }
    }
}
