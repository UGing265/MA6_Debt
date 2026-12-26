using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups.GetSpendingGroups
{
    public class GetSpendingGroupsQueryHandler : IRequestHandler<GetSpendingGroupsQuery, SpendingGroupsDto>
    {
        private const int SuggestionCount = 4;
        private const int SuggestionDays = 60;

        private readonly IApplicationDbContext _context;

        public GetSpendingGroupsQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<SpendingGroupsDto> Handle(GetSpendingGroupsQuery request, CancellationToken cancellationToken)
        {
            await SpendingGroupRules.EnsureDefaultsAsync(_context, request.UserId, cancellationToken);

            var bigGroups = await _context.SpendingBigGroups
                .AsNoTracking()
                .Include(b => b.Groups)
                .Where(b => b.UserId == request.UserId)
                .OrderBy(b => b.SortOrder).ThenBy(b => b.CreatedAt)
                .ToListAsync(cancellationToken);

            // Default order: big group order, then group order. Fills the list after the most used groups.
            var activeIds = bigGroups
                .Where(b => !b.IsArchived)
                .SelectMany(b => b.Groups.Where(g => !g.IsArchived).OrderBy(g => g.SortOrder).ThenBy(g => g.CreatedAt))
                .Select(g => g.Id)
                .ToList();

            var since = DateTime.UtcNow.AddDays(-SuggestionDays);
            var used = await _context.Transactions
                .AsNoTracking()
                .Where(t => t.Wallet.UserId == request.UserId && t.SpendingGroupId != null && t.TransactionDate >= since)
                .GroupBy(t => t.SpendingGroupId!.Value)
                .Select(g => new { Id = g.Key, Count = g.Count() })
                .ToListAsync(cancellationToken);

            var suggested = used
                .Where(u => activeIds.Contains(u.Id))
                .OrderByDescending(u => u.Count)
                .Select(u => u.Id)
                .Concat(activeIds)
                .Distinct()
                .Take(SuggestionCount)
                .ToList();

            var lastGroupId = await _context.Transactions
                .AsNoTracking()
                .Where(t => t.Wallet.UserId == request.UserId && t.SpendingGroupId != null)
                .OrderByDescending(t => t.TransactionDate).ThenByDescending(t => t.CreatedAt)
                .Select(t => t.SpendingGroupId)
                .FirstOrDefaultAsync(cancellationToken);

            return new SpendingGroupsDto
            {
                BigGroups = bigGroups.Select(b => new BigGroupDto
                {
                    Id = b.Id,
                    Name = b.Name,
                    Color = b.Color,
                    CountsTowardDailyLimit = b.CountsTowardDailyLimit,
                    IsArchived = b.IsArchived,
                    Groups = b.Groups.OrderBy(g => g.SortOrder).ThenBy(g => g.CreatedAt)
                        .Select(g => new GroupDto { Id = g.Id, Name = g.Name, Icon = g.Icon, IsArchived = g.IsArchived })
                        .ToList(),
                }).ToList(),
                SuggestedGroupIds = suggested,
                LastGroupId = lastGroupId.HasValue && activeIds.Contains(lastGroupId.Value) ? lastGroupId : null,
            };
        }
    }
}
