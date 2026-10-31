using FarmClaim.Application.Common.Exceptions;
using FarmClaim.Application.Features.Admin.Commands.ApproveClaim;
using FarmClaim.Application.Features.Admin.DTOs;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using FarmClaim.Infrastructure.Data;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace FarmClaim.Tests
{
    /// <summary>
    /// The payout ceiling. Sum insured must never be exceeded by a single approval or by
    /// the sum of all approvals on a policy - that is the rule that stops over-payment.
    /// </summary>
    public class ApproveClaimCommandHandlerTests
    {
        private static ApproveClaimCommandHandler Handler(
            ApplicationDbContext db,
            RecordingAuditService audit) =>
            new(db, audit, NullLogger<ApproveClaimCommandHandler>.Instance);

        private static Claim AddClaim(
            ApplicationDbContext db,
            InsurancePolicy policy,
            Guid userId,
            ClaimStatus status = ClaimStatus.Pending,
            decimal? approvedAmount = null)
        {
            var claim = new Claim
            {
                PolicyId = policy.Id,
                Policy = policy,
                FarmId = policy.FarmId,
                UserId = userId,
                IncidentDate = DateTime.UtcNow.AddDays(-2),
                IncidentType = IncidentType.Hail,
                Status = status,
                ApprovedAmount = approvedAmount
            };
            db.Claims.Add(claim);
            db.SaveChanges();
            return claim;
        }

        private static ApproveClaimCommand Command(Guid claimId, decimal amount) =>
            new(claimId, Guid.NewGuid(), "admin@test.local",
                new ApproveClaimRequestDto { ApprovedAmount = amount });

        [Fact]
        public async Task ApprovingAPendingClaim_PersistsAmountAndWritesAuditEntry()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph(sumInsured: 100_000m);
            var claim = AddClaim(db, policy, user.Id);

            var audit = new RecordingAuditService();
            await Handler(db, audit).Handle(Command(claim.Id, 40_000m), CancellationToken.None);

            Assert.Equal(ClaimStatus.Approved, claim.Status);
            Assert.Equal(40_000m, claim.ApprovedAmount);
            Assert.NotNull(claim.ReviewedAt);
            Assert.Equal("admin@test.local", claim.ReviewedBy);
            Assert.Contains("claim.approved", audit.Actions);
        }

        [Fact]
        public async Task AmountAboveSumInsured_IsRejected_AndClaimStaysPending()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph(sumInsured: 100_000m);
            var claim = AddClaim(db, policy, user.Id);

            var ex = await Assert.ThrowsAsync<ValidationException>(() =>
                Handler(db, new RecordingAuditService()).Handle(Command(claim.Id, 100_001m), CancellationToken.None));

            Assert.Contains(ex.Errors, e => e.Contains("sum insured", StringComparison.OrdinalIgnoreCase));
            Assert.Equal(ClaimStatus.Pending, claim.Status);
        }

        [Fact]
        public async Task CumulativeApprovals_CannotExceedSumInsured()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph(sumInsured: 100_000m);
            AddClaim(db, policy, user.Id, ClaimStatus.Approved, approvedAmount: 80_000m);
            var claim = AddClaim(db, policy, user.Id);

            var ex = await Assert.ThrowsAsync<ValidationException>(() =>
                Handler(db, new RecordingAuditService()).Handle(Command(claim.Id, 30_000m), CancellationToken.None));

            Assert.Contains(ex.Errors, e => e.Contains("exceed", StringComparison.OrdinalIgnoreCase));
            Assert.Equal(ClaimStatus.Pending, claim.Status);
        }

        [Fact]
        public async Task AlreadyApprovedClaim_IsRejected()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            var claim = AddClaim(db, policy, user.Id, ClaimStatus.Approved, approvedAmount: 10_000m);

            var ex = await Assert.ThrowsAsync<ValidationException>(() =>
                Handler(db, new RecordingAuditService()).Handle(Command(claim.Id, 10_000m), CancellationToken.None));

            Assert.Contains(ex.Errors, e => e.Contains("already approved", StringComparison.OrdinalIgnoreCase));
        }

        [Fact]
        public async Task MissingClaim_ThrowsNotFound()
        {
            await using var db = TestDb.Create();
            db.SeedPolicyGraph();

            await Assert.ThrowsAsync<NotFoundException>(() =>
                Handler(db, new RecordingAuditService()).Handle(Command(Guid.NewGuid(), 1_000m), CancellationToken.None));
        }
    }
}
