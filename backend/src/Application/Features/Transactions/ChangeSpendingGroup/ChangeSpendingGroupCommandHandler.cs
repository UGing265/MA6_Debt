using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Features.SpendingGroups;
using Application.Features.Transactions.GetTransactionById;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.ChangeSpendingGroup
{
    public class ChangeSpendingGroupCommandHandler : IRequestHandler<ChangeSpendingGroupCommand, TransactionDto>
    {
        private readonly IApplicationDbContext _context;

        public ChangeSpendingGroupCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<TransactionDto> Handle(ChangeSpendingGroupCommand request, CancellationToken cancellationToken)
        {
            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == request.Id && t.Wallet.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("Transaction", request.Id);

            if (request.SpendingGroupId.HasValue)
            {
                if (!SpendingRules.CanHaveGroup(transaction))
                {
                    throw new InvalidOperationException("Only spending can have a group.");
                }

                await SpendingGroupRules.RequireAssignableAsync(_context, request.UserId, request.SpendingGroupId.Value, cancellationToken);
            }

            transaction.SpendingGroupId = request.SpendingGroupId;
            await _context.SaveChangesAsync(cancellationToken);

            return await new GetTransactionByIdQueryHandler(_context)
                .Handle(new GetTransactionByIdQuery { Id = request.Id, UserId = request.UserId }, cancellationToken);
        }
    }
}
