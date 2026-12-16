using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Locking;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.DeleteTransaction
{
    public class DeleteTransactionCommandHandler : IRequestHandler<DeleteTransactionCommand, Unit>
    {
        private readonly IApplicationDbContext _context;

        public DeleteTransactionCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Unit> Handle(DeleteTransactionCommand request, CancellationToken cancellationToken)
        {
            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == request.Id && t.Wallet.UserId == request.UserId, cancellationToken);

            if (transaction is null)
            {
                throw new NotFoundException("Transaction", request.Id);
            }

            var nowUtc = DateTimeOffset.UtcNow;
            if (MonthLockPolicy.IsLocked(transaction.TransactionDate, nowUtc))
            {
                throw new InvalidOperationException("Cannot delete a locked transaction");
            }

            if (transaction.PartnerId.HasValue)
            {
                var originalPartnerDelta = TransactionLedger.OriginalPartnerDelta(transaction);

                var partner = await _context.DebtPartners
                    .IgnoreQueryFilters()
                    .FirstOrDefaultAsync(dp => dp.Id == transaction.PartnerId.Value && dp.UserId == request.UserId, cancellationToken);

                if (partner is null)
                {
                    throw new InvalidOperationException("Cannot rollback partner balance: partner not found");
                }

                if (originalPartnerDelta != 0)
                {
                    partner.Balance -= originalPartnerDelta;
                }
            }

            _context.Transactions.Remove(transaction);
            await _context.SaveChangesAsync(cancellationToken);

            return Unit.Value;
        }
    }
}
