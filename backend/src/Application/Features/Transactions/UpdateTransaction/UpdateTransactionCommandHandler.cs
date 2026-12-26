using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Locking;
using Application.Features.Transactions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.UpdateTransaction
{
    public class UpdateTransactionCommandHandler : IRequestHandler<UpdateTransactionCommand, TransactionDto>
    {
        private readonly IApplicationDbContext _context;

        public UpdateTransactionCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<TransactionDto> Handle(UpdateTransactionCommand request, CancellationToken cancellationToken)
        {
            var nowUtc = DateTimeOffset.UtcNow;

            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == request.Id && t.Wallet.UserId == request.UserId, cancellationToken);

            if (transaction is null)
            {
                throw new NotFoundException("Transaction", request.Id);
            }

            if (MonthLockPolicy.IsLocked(transaction.TransactionDate, nowUtc))
            {
                throw new InvalidOperationException("Transaction is locked and cannot be edited.");
            }

            var originalPayerMode = transaction.PayerMode;
            var originalTotalAmount = transaction.TotalAmount;
            var originalDebtAmount = transaction.DebtAmount;
            var originalPartnerId = transaction.PartnerId;
            var receivedCash = TransactionLedger.ReceivedCash(transaction);

            // Determine the effective partner ID (new or existing)
            var effectivePartnerId = request.PartnerId ?? transaction.PartnerId;
            var isAddingNewPartner = !transaction.PartnerId.HasValue && request.PartnerId.HasValue;
            var isRemovingPartner = transaction.PartnerId.HasValue && !request.PartnerId.HasValue;

            // Handle removing partner (clear debt info)
            if (isRemovingPartner && originalPartnerId.HasValue)
            {
                // Rollback original partner balance
                var originalPartnerDelta = TransactionLedger.OriginalPartnerDelta(transaction);

                var originalPartner = await _context.DebtPartners
                    .IgnoreQueryFilters()
                    .FirstOrDefaultAsync(dp => dp.Id == originalPartnerId.Value && dp.UserId == request.UserId, cancellationToken);

                if (originalPartner is not null && originalPartnerDelta != 0m)
                {
                    originalPartner.Balance -= originalPartnerDelta;
                }

                transaction.PartnerId = null;
                transaction.PartnerBalanceBefore = null;
                transaction.PartnerBalanceAfter = null;
                transaction.DebtAmount = null;
            }
            // Handle adding new partner or updating existing partner debt
            else if (effectivePartnerId.HasValue)
            {
                var shouldRecomputePartnerBalance = isAddingNewPartner
                    || (originalPartnerId.HasValue &&
                        (originalPartnerId != effectivePartnerId
                         || originalPayerMode != (int)request.PayerMode
                         || originalTotalAmount != request.Total
                         || originalDebtAmount != request.DebtAmount));

                if (shouldRecomputePartnerBalance)
                {
                    // Rollback original partner balance if exists
                    if (originalPartnerId.HasValue && !isAddingNewPartner)
                    {
                        var originalPartnerDelta = TransactionLedger.OriginalPartnerDelta(transaction);

                        var originalPartner = await _context.DebtPartners
                            .IgnoreQueryFilters()
                            .FirstOrDefaultAsync(dp => dp.Id == originalPartnerId.Value && dp.UserId == request.UserId, cancellationToken);

                        if (originalPartner is not null && originalPartnerDelta != 0m)
                        {
                            originalPartner.Balance -= originalPartnerDelta;
                        }
                    }

                    // Get the effective partner (new or existing)
                    var partner = await _context.DebtPartners
                        .IgnoreQueryFilters()
                        .FirstOrDefaultAsync(dp => dp.Id == effectivePartnerId.Value && dp.UserId == request.UserId, cancellationToken);

                    if (partner is null)
                    {
                        throw new NotFoundException("DebtPartner", effectivePartnerId.Value);
                    }

                    var newPartnerDelta = TransactionLedger.PartnerDelta(request.PayerMode, request.DebtAmount);
                    var partnerBalanceBefore = partner.Balance;

                    transaction.PartnerId = effectivePartnerId;
                    transaction.PartnerBalanceBefore = partnerBalanceBefore;
                    transaction.PartnerBalanceAfter = partnerBalanceBefore + newPartnerDelta;

                    if (newPartnerDelta != 0m)
                    {
                        partner.Balance += newPartnerDelta;
                    }
                }
            }

            transaction.PayerMode = (int)request.PayerMode;
            transaction.TotalAmount = request.Total;
            transaction.DebtAmount = request.DebtAmount;

            // Keep the stored Amount unless mode or total really changes, so editing a note, date or
            // partner never moves the wallet. A PartnerTra row that put cash in (a repayment) keeps
            // doing so when its total changes.
            if (originalPayerMode != (int)request.PayerMode || originalTotalAmount != request.Total)
            {
                transaction.Amount = TransactionLedger.WalletDelta(request.PayerMode, request.Total, receivedCash);
            }

            var trimmedNote = request.Note?.Trim();
            transaction.Note = string.IsNullOrEmpty(trimmedNote) ? null : trimmedNote;

            if (request.TransactionDate.HasValue)
            {
                transaction.TransactionDate = request.TransactionDate.Value;
            }

            if (!effectivePartnerId.HasValue && !isRemovingPartner)
            {
                transaction.PartnerBalanceBefore = null;
                transaction.PartnerBalanceAfter = null;
            }
            await _context.SaveChangesAsync(cancellationToken);

            var dto = await _context.Transactions
                .AsNoTracking()
                .Where(t => t.Id == request.Id && t.Wallet.UserId == request.UserId)
                .Select(t => new TransactionDto
                {
                    Id = t.Id,
                    WalletId = t.WalletId,
                    PartnerId = t.PartnerId,
                    PartnerName = t.Partner != null ? t.Partner.Name : null,
                    Amount = t.Amount,
                    Note = t.Note,
                    TransactionDate = t.TransactionDate,
                    CreatedAt = t.CreatedAt,
                    PayerMode = (PayerMode?)t.PayerMode,
                    TotalAmount = t.TotalAmount,
                    DebtAmount = t.DebtAmount,
                    SpendingGroupId = t.SpendingGroupId,
                    IsBalanceAdjustment = t.IsBalanceAdjustment
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (dto is null)
            {
                throw new NotFoundException("Transaction", request.Id);
            }

            await _context.FillAsync(new[] { dto }, cancellationToken);
            dto.IsLocked = MonthLockPolicy.IsLocked(dto.TransactionDate, nowUtc);
            return dto;
        }
    }
}
