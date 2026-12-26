using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Wallets.AdjustBalance
{
    public class AdjustBalanceCommandHandler : IRequestHandler<AdjustBalanceCommand, AdjustBalanceResponse>
    {
        private readonly IApplicationDbContext _context;

        public AdjustBalanceCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<AdjustBalanceResponse> Handle(AdjustBalanceCommand request, CancellationToken cancellationToken)
        {
            var walletExists = await _context.Wallets
                .AnyAsync(w => w.Id == request.Id && w.UserId == request.UserId, cancellationToken);
            if (!walletExists)
            {
                throw new NotFoundException("Wallet", request.Id);
            }

            var previous = await _context.Transactions
                .Where(t => t.WalletId == request.Id)
                .SumAsync(t => (decimal?)t.Amount, cancellationToken) ?? 0m;
            var difference = request.ActualBalance - previous;

            // A wallet balance is the sum of its rows, so the correction is one flagged row. Nothing to fix means no row.
            if (difference != 0m)
            {
                _context.Transactions.Add(new Transaction
                {
                    WalletId = request.Id,
                    Amount = difference,
                    IsBalanceAdjustment = true,
                });
                await _context.SaveChangesAsync(cancellationToken);
            }

            return new AdjustBalanceResponse
            {
                PreviousBalance = previous,
                NewBalance = request.ActualBalance,
                Difference = difference,
            };
        }
    }
}
