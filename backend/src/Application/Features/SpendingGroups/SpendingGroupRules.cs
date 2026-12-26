using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups
{
    /// <summary>Defaults, ownership and name rules shared by every use case that touches spending groups.</summary>
    public static class SpendingGroupRules
    {
        // Big group name, color, counts toward the daily limit, then (group name, icon) pairs.
        private static readonly (string Name, int Color, bool Counts, (string Name, string Icon)[] Groups)[] Defaults =
        {
            ("Sinh hoạt", 0, true, new[] { ("Ăn uống", "bowl"), ("Đi chợ", "cart"), ("Xăng xe", "car") }),
            ("Nhà ở", 1, false, new[] { ("Tiền thuê", "home"), ("Điện", "bolt"), ("Nước", "drop"), ("Internet", "wifi") }),
            ("Phát sinh", 2, false, new[] { ("Sửa chữa", "wrench"), ("Quà tặng", "gift"), ("Khám bệnh", "heart") }),
            ("Subscription", 3, false, new[] { ("ChatGPT", "chat"), ("Claude", "chat"), ("Xem phim", "play") }),
        };

        /// <summary>
        /// Creates the default groups once per user: only when the user has no big group rows at all, so renamed or
        /// archived defaults never come back. Idempotent. A concurrent first read loses on the unique (user, name) index
        /// and keeps the winner's rows.
        /// </summary>
        public static async Task EnsureDefaultsAsync(IApplicationDbContext db, Guid userId, CancellationToken ct)
        {
            if (await db.SpendingBigGroups.AnyAsync(b => b.UserId == userId, ct))
            {
                return;
            }

            var bigs = new List<SpendingBigGroup>();
            var groups = new List<SpendingGroup>();
            var order = 0;
            foreach (var (name, color, counts, items) in Defaults)
            {
                var big = new SpendingBigGroup
                {
                    UserId = userId, Name = name, Color = color, CountsTowardDailyLimit = counts, SortOrder = order++,
                };
                bigs.Add(big);
                var groupOrder = 0;
                groups.AddRange(items.Select(i => new SpendingGroup
                {
                    UserId = userId, BigGroup = big, Name = i.Name, Icon = i.Icon, SortOrder = groupOrder++,
                }));
            }

            db.SpendingBigGroups.AddRange(bigs);
            db.SpendingGroups.AddRange(groups);
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                // Drop our copies so a later save in this scope stays clean.
                db.SpendingGroups.RemoveRange(groups);
                db.SpendingBigGroups.RemoveRange(bigs);

                // Only a lost race is fine. Any other failure must not look like an empty result.
                if (!await db.SpendingBigGroups.AnyAsync(b => b.UserId == userId, ct))
                {
                    throw;
                }
            }
        }

        /// <summary>The group must be the user's own and not archived, and so must its big group. Another user's group looks like a missing one.</summary>
        public static async Task<SpendingGroup> RequireAssignableAsync(IApplicationDbContext db, Guid userId, Guid groupId, CancellationToken ct)
        {
            var group = await db.SpendingGroups
                .AsNoTracking()
                .Include(g => g.BigGroup)
                .FirstOrDefaultAsync(g => g.Id == groupId && g.UserId == userId, ct)
                ?? throw new NotFoundException("SpendingGroup", groupId);

            if (group.IsArchived || group.BigGroup.IsArchived)
            {
                throw new InvalidOperationException("This spending group is archived.");
            }

            return group;
        }

        public static async Task RequireFreeNameAsync(IApplicationDbContext db, Guid userId, string name, Guid? exceptBigId, Guid? exceptGroupId, bool big, CancellationToken ct)
        {
            var taken = big
                ? await db.SpendingBigGroups.AnyAsync(b => b.UserId == userId && b.Id != exceptBigId && b.Name.ToLower() == name.ToLower(), ct)
                : await db.SpendingGroups.AnyAsync(g => g.UserId == userId && g.Id != exceptGroupId && g.Name.ToLower() == name.ToLower(), ct);

            if (taken)
            {
                throw new InvalidOperationException("A group with this name already exists.");
            }
        }
    }
}
