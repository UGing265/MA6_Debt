using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.GetMonthlyStats
{
    public class GetMonthlyStatsQueryHandler : IRequestHandler<GetMonthlyStatsQuery, List<MonthlyStatsDto>>
    {
        private readonly IApplicationDbContext _context;

        public GetMonthlyStatsQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<MonthlyStatsDto>> Handle(GetMonthlyStatsQuery request, CancellationToken cancellationToken)
        {
            // Months follow Vietnam local time (UTC+7), like the spending chart and the daily limit.
            var nowLocal = DateTime.UtcNow.AddHours(LocalOffsetHours);
            var startLocal = new DateTime(nowLocal.Year, nowLocal.Month, 1).AddMonths(-(request.Months - 1));
            var startUtc = DateTime.SpecifyKind(startLocal.AddHours(-LocalOffsetHours), DateTimeKind.Utc);

            // Get all transactions for the user in the date range
            var transactions = await _context.Transactions
                .AsNoTracking()
                .Include(t => t.Wallet)
                .Where(t => t.Wallet.UserId == request.UserId)
                .Where(t => t.TransactionDate >= startUtc)
                .ToListAsync(cancellationToken);

            // Group by local month
            var result = new List<MonthlyStatsDto>();

            for (int i = 0; i < request.Months; i++)
            {
                var monthStartLocal = startLocal.AddMonths(i);
                var monthStart = DateTime.SpecifyKind(monthStartLocal.AddHours(-LocalOffsetHours), DateTimeKind.Utc);
                var monthEnd = DateTime.SpecifyKind(monthStartLocal.AddMonths(1).AddHours(-LocalOffsetHours), DateTimeKind.Utc);

                var monthTransactions = transactions
                    .Where(t => t.TransactionDate >= monthStart && t.TransactionDate < monthEnd)
                    .ToList();
                // Moving money between the user's own wallets is neither spending nor income.
                var cashFlow = monthTransactions.Where(t => !IsTransfer(t)).ToList();

                var stats = new MonthlyStatsDto
                {
                    Month = monthStartLocal.ToString("yyyy-MM"),
                    MonthLabel = monthStartLocal.ToString("MM/yy"),  // Format: 01/26, 02/26...
                    // Return absolute values for display
                    Expense = Math.Abs(cashFlow.Where(t => t.Amount < 0).Sum(t => t.Amount)),
                    // A partner paying or repaying is never income, including old PartnerTra rows saved with a positive amount.
                    Income = cashFlow.Where(t => t.Amount > 0 && t.PayerMode != (int)PayerMode.PartnerTra).Sum(t => t.Amount),
                    DebtIncrease = CalculateDebtIncrease(monthTransactions),
                    DebtDecrease = CalculateDebtDecrease(monthTransactions)
                };

                result.Add(stats);
            }
            return result;
        }

        private const int LocalOffsetHours = 7;

        /// <summary>Both legs of a wallet transfer, by the notes CreateTransferCommandHandler writes.</summary>
        private static bool IsTransfer(Domain.Entities.Transaction t) =>
            t.Note != null
            && (t.Note.StartsWith("Transfer to ", StringComparison.OrdinalIgnoreCase)
                || t.Note.StartsWith("Transfer from ", StringComparison.OrdinalIgnoreCase));

        private decimal CalculateDebtIncrease(List<Domain.Entities.Transaction> transactions)
        {
            // Debt increase = when partner balance goes up (partner owes me more, or I owe partner more)
            // Based on PartnerBalanceAfter - PartnerBalanceBefore
            decimal total = 0;

            foreach (var t in transactions)
            {
                if (t.PartnerBalanceBefore.HasValue && t.PartnerBalanceAfter.HasValue)
                {
                    var delta = t.PartnerBalanceAfter.Value - t.PartnerBalanceBefore.Value;
                    // Positive delta = partner owes more (debt increase from partner's perspective)
                    // Negative delta = I owe more (debt increase from my perspective)
                    // We want to track "debt activity" regardless of direction
                    if (delta > 0)
                    {
                        total += delta;  // Partner owes me more
                    }
                }
            }

            return total;
        }

        private decimal CalculateDebtDecrease(List<Domain.Entities.Transaction> transactions)
        {
            // Debt decrease = PartnerTra rows that lowered what the partner owed me.
            decimal total = 0;

            foreach (var t in transactions)
            {
                if (t.PayerMode == (int)PayerMode.PartnerTra
                    && t.PartnerBalanceBefore.HasValue && t.PartnerBalanceAfter.HasValue)
                {
                    total += Math.Max(0m, Math.Max(0m, t.PartnerBalanceBefore.Value) - Math.Max(0m, t.PartnerBalanceAfter.Value));
                }
            }

            return total;
        }
    }
}
