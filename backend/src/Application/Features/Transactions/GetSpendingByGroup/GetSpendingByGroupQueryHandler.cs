using System.Globalization;
using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions.GetSpendingByGroup
{
    public class GetSpendingByGroupQueryHandler : IRequestHandler<GetSpendingByGroupQuery, SpendingByGroupDto>
    {
        private const int LocalOffsetHours = 7;

        private readonly IApplicationDbContext _context;

        public GetSpendingByGroupQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<SpendingByGroupDto> Handle(GetSpendingByGroupQuery request, CancellationToken cancellationToken)
        {
            var monthLocal = ParseMonth(request.Month);
            var startUtc = DateTime.SpecifyKind(monthLocal.AddHours(-LocalOffsetHours), DateTimeKind.Utc);
            var endUtc = DateTime.SpecifyKind(monthLocal.AddMonths(1).AddHours(-LocalOffsetHours), DateTimeKind.Utc);

            var rows = (await _context.Transactions
                .AsNoTracking()
                .Where(t => t.Wallet.UserId == request.UserId)
                .Where(t => t.TransactionDate >= startUtc && t.TransactionDate < endUtc)
                .Where(t => t.Amount < 0)
                .ToListAsync(cancellationToken));

            var spending = rows.Where(SpendingRules.IsSpending).ToList();
            var totals = spending
                .Where(t => t.SpendingGroupId.HasValue)
                .GroupBy(t => t.SpendingGroupId!.Value)
                .ToDictionary(g => g.Key, g => g.Sum(t => Math.Abs(t.Amount)));

            var bigGroups = await _context.SpendingBigGroups
                .AsNoTracking()
                .Include(b => b.Groups)
                .Where(b => b.UserId == request.UserId)
                .OrderBy(b => b.SortOrder).ThenBy(b => b.CreatedAt)
                .ToListAsync(cancellationToken);

            var result = new SpendingByGroupDto
            {
                Total = spending.Sum(t => Math.Abs(t.Amount)),
                AdjustmentTotal = rows.Where(SpendingRules.IsAdjustmentSpending).Sum(t => Math.Abs(t.Amount)),
                BigGroups = bigGroups.Select(b => new BigGroupTotalDto
                {
                    Id = b.Id,
                    Name = b.Name,
                    Color = b.Color,
                    Groups = b.Groups.OrderBy(g => g.SortOrder).ThenBy(g => g.CreatedAt)
                        .Select(g => new GroupTotalDto
                        {
                            Id = g.Id, Name = g.Name, Icon = g.Icon,
                            Total = totals.GetValueOrDefault(g.Id),
                        })
                        .Where(g => g.Total > 0 || !b.Groups.First(x => x.Id == g.Id).IsArchived)
                        .ToList(),
                })
                .Select(b => { b.Total = b.Groups.Sum(g => g.Total); return b; })
                .Where(b => b.Total > 0 || !bigGroups.First(x => x.Id == b.Id).IsArchived)
                .ToList(),
            };
            // Ungrouped spending, and spending whose group was removed, belongs to no big group.
            result.UngroupedTotal = result.Total - result.BigGroups.Sum(b => b.Total);
            return result;
        }

        private static DateTime ParseMonth(string? month)
        {
            if (string.IsNullOrWhiteSpace(month))
            {
                var now = DateTime.UtcNow.AddHours(LocalOffsetHours);
                return new DateTime(now.Year, now.Month, 1);
            }

            if (!DateTime.TryParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            {
                throw new InvalidOperationException("Month must look like 2026-12.");
            }

            return parsed;
        }
    }
}
