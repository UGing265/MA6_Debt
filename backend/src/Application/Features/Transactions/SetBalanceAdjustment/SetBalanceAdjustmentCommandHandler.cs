using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Features.Transactions.GetTransactionById;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.SetBalanceAdjustment
{
    public class SetBalanceAdjustmentCommandHandler : IRequestHandler<SetBalanceAdjustmentCommand, TransactionDto>
    {
        private readonly IApplicationDbContext _context;

        public SetBalanceAdjustmentCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<TransactionDto> Handle(SetBalanceAdjustmentCommand request, CancellationToken cancellationToken)
        {
            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == request.Id && t.Wallet.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("Transaction", request.Id);

            if (request.IsBalanceAdjustment && (transaction.PartnerId.HasValue || SpendingRules.IsTransferLeg(transaction)))
            {
                throw new InvalidOperationException("A transaction with a partner or a transfer cannot be a balance adjustment.");
            }

            transaction.IsBalanceAdjustment = request.IsBalanceAdjustment;
            await _context.SaveChangesAsync(cancellationToken);

            return await new GetTransactionByIdQueryHandler(_context)
                .Handle(new GetTransactionByIdQuery { Id = request.Id, UserId = request.UserId }, cancellationToken);
        }
    }
}
