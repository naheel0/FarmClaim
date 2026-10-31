using FarmClaim.Application.Features.InsurancePolicies.Commands.CreatePolicy;
using FarmClaim.Application.Features.InsurancePolicies.DTOs;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using FarmClaim.Infrastructure.Data;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace FarmClaim.Tests
{
    public class CreatePolicyCommandHandlerTests
    {
        private static CreatePolicyCommandHandler Handler(
            ApplicationDbContext db,
            StubPolicyCreationService creation) =>
            new(creation, db, NullLogger<CreatePolicyCommandHandler>.Instance);

        private static CreatePolicyCommand Command(Guid userId, Guid farmId) =>
            new(userId, new CreatePolicyRequestDto
            {
                FarmId = farmId,
                InsurancePlanId = Guid.NewGuid(),
                StartDate = DateTime.UtcNow.Date
            });

        [Fact]
        public async Task MapsPolicyFieldsFarmNameAndInstallments()
        {
            await using var db = TestDb.Create();
            var (user, farm, _) = db.SeedPolicyGraph();

            var due = DateTime.UtcNow.Date.AddMonths(1);
            var creation = new StubPolicyCreationService
            {
                Result = new InsurancePolicy
                {
                    FarmId = farm.Id,
                    PolicyNumber = "POL-0042",
                    Provider = "TestProvider",
                    CropType = "Rice",
                    SumInsured = 90_000m,
                    CoverageAmount = 90_000m,
                    Premium = 4_500m,
                    Status = PolicyStatus.Pending,
                    CurrentInstallmentNumber = 1,
                    InstallmentAmount = 3_000m,
                    PremiumSchedules = new List<PremiumSchedule>
                    {
                        new()
                        {
                            InstallmentNumber = 1,
                            DueDate = due,
                            AmountDue = 3_000m,
                            Status = PremiumScheduleStatus.Pending
                        }
                    }
                }
            };

            var dto = await Handler(db, creation)
                .Handle(Command(user.Id, farm.Id), CancellationToken.None);

            Assert.Equal("River Farm", dto.FarmName);
            Assert.Equal("POL-0042", dto.PolicyNumber);
            Assert.Equal(user.Id, dto.UserId);
            Assert.Equal(PolicyStatus.Pending, dto.Status);
            Assert.Equal(90_000m, dto.SumInsured);
            var schedule = Assert.Single(dto.PremiumSchedules!);
            Assert.Equal(1, schedule.InstallmentNumber);
            Assert.Equal(3_000m, schedule.AmountDue);
            Assert.Equal(PremiumScheduleStatus.Pending, schedule.Status);
        }

        [Fact]
        public async Task MissingFarm_YieldsEmptyFarmNameInsteadOfFailing()
        {
            await using var db = TestDb.Create();
            var (user, _, _) = db.SeedPolicyGraph();

            var creation = new StubPolicyCreationService
            {
                Result = new InsurancePolicy
                {
                    FarmId = Guid.NewGuid(),   // farm row deliberately not in the database
                    PolicyNumber = "POL-0043",
                    Status = PolicyStatus.Pending
                }
            };

            var dto = await Handler(db, creation)
                .Handle(Command(user.Id, creation.Result.FarmId), CancellationToken.None);

            Assert.Equal(string.Empty, dto.FarmName);
            Assert.Equal("POL-0043", dto.PolicyNumber);
        }
    }
}
