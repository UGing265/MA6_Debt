using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.GetDailySpendingLimit
{
    public class GetDailySpendingLimitQueryHandler : IRequestHandler<GetDailySpendingLimitQuery, DailySpendingLimitDto>
    {
        private readonly IApplicationDbContext _context;

        public GetDailySpendingLimitQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<DailySpendingLimitDto> Handle(GetDailySpendingLimitQuery request, CancellationToken cancellationToken)
        {
            var nowLocal = DateTime.UtcNow.AddHours(7);
            var startLocal = new DateTime(nowLocal.Year, nowLocal.Month, nowLocal.Day);
            var startUtc = DateTime.SpecifyKind(startLocal.AddHours(-7), DateTimeKind.Utc);
            var endUtc = startUtc.AddDays(1);

            var user = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

            var today = await _context.Transactions
                .AsNoTracking()
                .Where(t => t.Wallet.UserId == request.UserId)
                .Where(t => t.TransactionDate >= startUtc && t.TransactionDate < endUtc)
                .Where(t => t.Amount < 0)
                .ToListAsync(cancellationToken);

            // Spending in a big group that does not count toward the limit is left out. Ungrouped spending counts.
            var excludedGroupIds = await _context.SpendingGroups
                .AsNoTracking()
                .Where(g => g.UserId == request.UserId && !g.BigGroup.CountsTowardDailyLimit)
                .Select(g => g.Id)
                .ToListAsync(cancellationToken);

            var spentAmount = today
                .Where(IsCountedSpending)
                .Where(t => t.SpendingGroupId == null || !excludedGroupIds.Contains(t.SpendingGroupId.Value))
                .Sum(t => Math.Abs(t.Amount));

            var enabled = user?.DailySpendingLimitEnabled ?? false;
            var limitAmount = enabled ? user?.DailySpendingLimitAmount : null;
            var remaining = limitAmount.HasValue ? limitAmount.Value - spentAmount : (decimal?)null;

            return new DailySpendingLimitDto
            {
                Date = startLocal.ToString("yyyy-MM-dd"),
                Enabled = enabled,
                LimitAmount = limitAmount,
                SpentAmount = spentAmount,
                RemainingAmount = remaining.HasValue && remaining.Value >= 0 ? remaining.Value : null,
                OverAmount = remaining.HasValue && remaining.Value < 0 ? Math.Abs(remaining.Value) : null
            };
        }

        /// <summary>
        /// Same rule as before spending groups: the note "Transfer to " is matched case-sensitively, so old numbers cannot change.
        /// Balance adjustments are the only new exclusion.
        /// </summary>
        private static bool IsCountedSpending(Domain.Entities.Transaction t) =>
            t.Amount < 0 && !t.IsBalanceAdjustment
            && (t.Note == null || !t.Note.StartsWith("Transfer to ", StringComparison.Ordinal));
    }
}
