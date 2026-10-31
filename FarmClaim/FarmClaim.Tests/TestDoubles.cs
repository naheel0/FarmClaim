using FarmClaim.Application.Common.Interfaces;
using FarmClaim.Application.Common.Services;
using FarmClaim.Application.Features.Payments.DTOs;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using FarmClaim.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace FarmClaim.Tests
{
    internal static class TestDb
    {
        // ponytail: EF InMemory, not a mocked DbSet. The interesting logic in these
        // handlers is their LINQ (SumAsync over prior approvals, Include chains, the
        // global soft-delete filters) - a hand-rolled fake DbSet returns whatever it is
        // handed and would let all of that rot silently. One unique database per test.
        public static ApplicationDbContext Create() =>
            new(new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options);

        public static IConfiguration Config(params (string Key, string Value)[] values) =>
            new ConfigurationBuilder()
                .AddInMemoryCollection(values.ToDictionary(v => v.Key, v => (string?)v.Value))
                .Build();

        /// <summary>Seeds the farmer -> farm -> policy graph every test needs.</summary>
        public static (User User, Farm Farm, InsurancePolicy Policy) SeedPolicyGraph(
            this ApplicationDbContext db,
            decimal sumInsured = 100_000m,
            PolicyStatus status = PolicyStatus.Pending)
        {
            var user = new User { Email = "farmer@test.local", FirstName = "Test", LastName = "Farmer" };
            var farm = new Farm { Name = "River Farm", UserId = user.Id, User = user };
            var policy = new InsurancePolicy
            {
                FarmId = farm.Id,
                Farm = farm,
                PolicyNumber = "POL-0001",
                Provider = "TestProvider",
                CropType = "Wheat",
                SumInsured = sumInsured,
                CoverageAmount = sumInsured,
                Premium = 5_000m,
                StartDate = DateTime.UtcNow.Date,
                EndDate = DateTime.UtcNow.Date.AddMonths(6),
                Status = status
            };

            db.Users.Add(user);
            db.Farms.Add(farm);
            db.InsurancePolicies.Add(policy);
            db.SaveChanges();

            return (user, farm, policy);
        }
    }

    internal sealed class RecordingEmailQueue : IEmailQueueService
    {
        public List<(string To, string Template)> Queued { get; } = new();

        public Task EnqueueEmailAsync<T>(string toEmail, string templateName, T model, string? subject = null)
        {
            Queued.Add((toEmail, templateName));
            return Task.CompletedTask;
        }

        public Task EnqueueEmailAsync(string toEmail, string subject, string htmlBody)
        {
            Queued.Add((toEmail, subject));
            return Task.CompletedTask;
        }

        public Task SendImmediateAsync(string toEmail, string subject, string htmlBody) => Task.CompletedTask;
    }

    internal sealed class RecordingAuditService : IAuditService
    {
        public List<string> Actions { get; } = new();

        public Task LogActionAsync(
            string action,
            string entityType,
            string? entityId = null,
            string? description = null,
            object? oldValue = null,
            object? newValue = null,
            CancellationToken ct = default)
        {
            Actions.Add(action);
            return Task.CompletedTask;
        }
    }

    internal sealed class StubPaymentService : IPaymentService
    {
        public bool SignatureIsValid { get; set; } = true;
        public int VerifySignatureCalls { get; private set; }

        public Task<bool> VerifySignatureAsync(string orderId, string paymentId, string signature)
        {
            VerifySignatureCalls++;
            return Task.FromResult(SignatureIsValid);
        }

        public Task<PaymentDetailsDto> FetchPaymentDetailsAsync(string paymentId) =>
            Task.FromResult(new PaymentDetailsDto());

        public Task<CreateOrderResponseDto> CreateOrderAsync(
            decimal amountInRupees, string currency, string receipt,
            Guid policyId, Guid userId, CancellationToken ct = default) =>
            throw new NotSupportedException();

        public bool VerifyWebhookSignature(string payload, string signature) => SignatureIsValid;

        public Task<RefundResultDto> RefundPaymentAsync(
            string razorpayPaymentId, decimal amountInRupees, string reason,
            CancellationToken ct = default) => throw new NotSupportedException();
    }

    internal sealed class StubPolicyCreationService : IPolicyCreationService
    {
        public InsurancePolicy Result { get; set; } = null!;

        public Task<InsurancePolicy> CreatePolicyAsync(
            Guid userId, Guid farmId, Guid insurancePlanId,
            DateTime startDate, DateTime? endDate, string? policyNumber,
            CancellationToken ct, bool isRenewal = false) => Task.FromResult(Result);
    }
}
