using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Transactions
{
    public static class TransactionGroupInfo
    {
        /// <summary>Fills the group name, icon and color of every dto that already carries a SpendingGroupId.</summary>
        public static async Task FillAsync(this IApplicationDbContext db, IReadOnlyCollection<TransactionDto> dtos, CancellationToken ct)
        {
            var ids = dtos.Where(d => d.SpendingGroupId.HasValue).Select(d => d.SpendingGroupId!.Value).Distinct().ToList();
            if (ids.Count == 0)
            {
                return;
            }

            var groups = await db.SpendingGroups
                .AsNoTracking()
                .Where(g => ids.Contains(g.Id))
                .Select(g => new { g.Id, g.Name, g.Icon, g.BigGroup.Color })
                .ToDictionaryAsync(g => g.Id, ct);

            foreach (var dto in dtos)
            {
                if (dto.SpendingGroupId.HasValue && groups.TryGetValue(dto.SpendingGroupId.Value, out var g))
                {
                    dto.SpendingGroupName = g.Name;
                    dto.SpendingGroupIcon = g.Icon;
                    dto.SpendingGroupColor = g.Color;
                }
            }
        }
    }
}
