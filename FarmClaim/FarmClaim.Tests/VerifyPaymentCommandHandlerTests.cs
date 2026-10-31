using FarmClaim.Application.Common.Exceptions;
using FarmClaim.Application.Features.Payments.Commands.VerifyPayment;
using FarmClaim.Application.Features.Payments.DTOs;
using FarmClaim.Domain.Entities;
using FarmClaim.Domain.Enums;
using FarmClaim.Infrastructure.Data;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace FarmClaim.Tests
{
    /// <summary>
    /// The money path. These tests exist so a refactor can't silently double-charge,
    /// skip signature verification, or revive a dead order.
    /// </summary>
    public class VerifyPaymentCommandHandlerTests
    {
        private static VerifyPaymentRequestDto Request => new()
        {
            RazorpayOrderId = "order_1",
            RazorpayPaymentId = "pay_1",
            RazorpaySignature = "sig_1"
        };

        private static VerifyPaymentCommandHandler Handler(
            ApplicationDbContext db,
            StubPaymentService payments,
            RecordingEmailQueue email) =>
            new(
                db,
                payments,
                email,
                TestDb.Config(("FrontendBaseUrl", "https://app.test")),
                NullLogger<VerifyPaymentCommandHandler>.Instance);

        private static Payment AddPayment(
            ApplicationDbContext db,
            InsurancePolicy policy,
            Guid userId,
            PaymentStatus status = PaymentStatus.Created,
            DateTime? createdAt = null)
        {
            var payment = new Payment
            {
                PolicyId = policy.Id,
                Policy = policy,
                UserId = userId,
                OrderId = "order_1",
                AmountInRupees = 5_000m,
                AmountInPaise = 500_000,
                Status = status,
                CreatedAt = createdAt ?? DateTime.UtcNow
            };
            db.Payments.Add(payment);
            db.SaveChanges();
            return payment;
        }

        [Fact]
        public async Task ValidSignature_CapturesPayment_AndMovesPendingPolicyToPaymentReceived()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            var payment = AddPayment(db, policy, user.Id);

            var email = new RecordingEmailQueue();
            var handler = Handler(db, new StubPaymentService(), email);

            var result = await handler.Handle(
                new VerifyPaymentCommand(Request, user.Id), CancellationToken.None);

            Assert.True(result.Success);
            Assert.Equal(PaymentStatus.Captured, payment.Status);
            Assert.NotNull(payment.CapturedAt);
            Assert.Equal(PolicyStatus.PaymentReceived, policy.Status);

            var queued = Assert.Single(email.Queued);
            Assert.Equal(user.Email, queued.To);
            Assert.Equal("PaymentSuccessEmail", queued.Template);
        }

        [Fact]
        public async Task TamperedSignature_FailsPayment_AndNeverCaptures()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            var payment = AddPayment(db, policy, user.Id);

            var email = new RecordingEmailQueue();
            var handler = Handler(db, new StubPaymentService { SignatureIsValid = false }, email);

            var ex = await Assert.ThrowsAsync<ValidationException>(() =>
                handler.Handle(new VerifyPaymentCommand(Request, user.Id), CancellationToken.None));

            Assert.Contains(ex.Errors, e => e.Contains("signature", StringComparison.OrdinalIgnoreCase));
            Assert.Equal(PaymentStatus.Failed, payment.Status);
            Assert.Equal(PolicyStatus.Pending, policy.Status);
            Assert.Empty(email.Queued);
        }

        [Fact]
        public async Task SecondVerificationOfCapturedPayment_IsRejectedWithoutTouchingRazorpay()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            var payment = AddPayment(db, policy, user.Id, PaymentStatus.Captured);
            payment.CapturedAt = DateTime.UtcNow;
            db.SaveChanges();

            var payments = new StubPaymentService();
            var handler = Handler(db, payments, new RecordingEmailQueue());

            var ex = await Assert.ThrowsAsync<ValidationException>(() =>
                handler.Handle(new VerifyPaymentCommand(Request, user.Id), CancellationToken.None));

            Assert.Contains(ex.Errors, e => e.Contains("already captured", StringComparison.OrdinalIgnoreCase));
            // A replayed webhook/callback must stop before it talks to the payment provider.
            Assert.Equal(0, payments.VerifySignatureCalls);
            Assert.Equal(PaymentStatus.Captured, payment.Status);
        }

        [Fact]
        public async Task ExpiredOrder_IsRejectedAndMarkedExpired()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            var payment = AddPayment(db, policy, user.Id, createdAt: DateTime.UtcNow.AddMinutes(-16));

            var handler = Handler(db, new StubPaymentService(), new RecordingEmailQueue());

            await Assert.ThrowsAsync<ValidationException>(() =>
                handler.Handle(new VerifyPaymentCommand(Request, user.Id), CancellationToken.None));

            Assert.Equal(PaymentStatus.Expired, payment.Status);
            Assert.NotNull(payment.UpdatedAt);
        }

        [Fact]
        public async Task AnotherUsersOrder_CannotBeVerified()
        {
            await using var db = TestDb.Create();
            var (user, _, policy) = db.SeedPolicyGraph();
            AddPayment(db, policy, user.Id);

            var handler = Handler(db, new StubPaymentService(), new RecordingEmailQueue());

            await Assert.ThrowsAsync<ForbiddenException>(() =>
                handler.Handle(new VerifyPaymentCommand(Request, Guid.NewGuid()), CancellationToken.None));
        }

        [Fact]
        public async Task UnknownOrder_ThrowsNotFound()
        {
            await using var db = TestDb.Create();
            var (user, _, _) = db.SeedPolicyGraph();

            var handler = Handler(db, new StubPaymentService(), new RecordingEmailQueue());

            await Assert.ThrowsAsync<NotFoundException>(() =>
                handler.Handle(new VerifyPaymentCommand(Request, user.Id), CancellationToken.None));
        }
    }
}
