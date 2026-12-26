using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Admin.GetAdminUsers
{
    public class GetAdminUsersQueryHandler : IRequestHandler<GetAdminUsersQuery, AdminUsersDto>
    {
        private static readonly TimeSpan OnlineWindow = TimeSpan.FromMinutes(2);
        private const int LocalOffsetHours = 7;

        private readonly IApplicationDbContext _context;

        public GetAdminUsersQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<AdminUsersDto> Handle(GetAdminUsersQuery request, CancellationToken cancellationToken)
        {
            await AdminAccess.EnsureAdminAsync(_context, request.UserId, cancellationToken);

            var now = DateTime.UtcNow;
            var users = await _context.Users
                .AsNoTracking()
                .Where(u => !u.IsAdmin)
                .Select(u => new
                {
                    u.Id, u.Name, u.Username, u.Email, u.CreatedAt, u.LockedAt, u.LastSeenAt, u.LastSeenPage, u.LastSeenDevice,
                })
                .ToListAsync(cancellationToken);

            // Admin accounts are not users of the app: left out of the list and the counts.
            var withLiveToken = (await _context.RefreshTokens
                .AsNoTracking()
                .Where(t => t.RevokedAt == null && t.ExpiresAt > now)
                .Select(t => t.UserId)
                .Distinct()
                .ToListAsync(cancellationToken)).ToHashSet();

            var today = now.AddHours(LocalOffsetHours).Date;
            var all = users.Select(u => new AdminUserDto
            {
                Id = u.Id,
                Name = string.IsNullOrWhiteSpace(u.Name) ? u.Username : u.Name,
                Email = u.Email,
                Status = StatusOf(u.LockedAt, u.LastSeenAt, withLiveToken.Contains(u.Id), now, today),
                Page = u.LastSeenPage,
                Device = u.LastSeenDevice,
                LastSeenAt = u.LastSeenAt,
                CreatedAt = u.CreatedAt,
            }).ToList();

            var counts = new AdminUserCountsDto
            {
                All = all.Count,
                Online = all.Count(u => u.Status == "online"),
                Today = all.Count(u => u.Status == "today"),
                Idle = all.Count(u => u.Status == "idle"),
                SignedOut = all.Count(u => u.Status == "signedOut"),
                Locked = all.Count(u => u.Status == "locked"),
            };

            var usernames = users.ToDictionary(u => u.Id, u => u.Username);
            var filtered = all
                .Where(u => string.IsNullOrWhiteSpace(request.Status) || u.Status == request.Status)
                .Where(u => AdminAccess.Matches(request.Search, u.Name, u.Email, usernames[u.Id]))
                .OrderByDescending(u => u.LastSeenAt ?? DateTime.MinValue)
                .ThenBy(u => u.Name)
                .ToList();

            return new AdminUsersDto { Counts = counts, Users = filtered };
        }

        /// <summary>Locked wins. No usable refresh token means signed out at once. Then online, seen today, idle.</summary>
        private static string StatusOf(DateTime? lockedAt, DateTime? lastSeen, bool hasLiveToken, DateTime now, DateTime todayLocal)
        {
            if (lockedAt is not null)
            {
                return "locked";
            }

            if (!hasLiveToken)
            {
                return "signedOut";
            }

            if (lastSeen is not null && now - lastSeen.Value <= OnlineWindow)
            {
                return "online";
            }

            if (lastSeen is not null && lastSeen.Value.AddHours(LocalOffsetHours).Date == todayLocal)
            {
                return "today";
            }

            return "idle";
        }
    }
}
