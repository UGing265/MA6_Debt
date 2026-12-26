using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Application.Common.Security;

public enum SessionStatus
{
    Active,
    Locked,
    Missing
}

public static class UserSessionGuard
{
    private static readonly TimeSpan SeenInterval = TimeSpan.FromMinutes(1);

    public const string LockedMessage = "This account has been locked.";

    /// <summary>
    /// Runs on every authenticated request: one read of the user's lock state and last seen time.
    /// Writes last seen at most once a minute. A locked user is refused even with a live access token.
    /// </summary>
    public static async Task<(SessionStatus Status, bool IsAdmin)> CheckAsync(
        this IApplicationDbContext db, Guid userId, string device, DateTime nowUtc, CancellationToken cancellationToken)
    {
        var state = await db.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.LockedAt, u.IsAdmin, u.LastSeenAt })
            .FirstOrDefaultAsync(cancellationToken);

        if (state is null)
        {
            return (SessionStatus.Missing, false);
        }

        if (state.LockedAt is not null)
        {
            return (SessionStatus.Locked, state.IsAdmin);
        }

        if (state.LastSeenAt is null || nowUtc - state.LastSeenAt.Value >= SeenInterval)
        {
            var user = await db.Users.FirstAsync(u => u.Id == userId, cancellationToken);
            user.LastSeenAt = nowUtc;
            user.LastSeenDevice = device;
            await db.SaveLastSeenAsync(cancellationToken);
        }

        return (SessionStatus.Active, state.IsAdmin);
    }

    /// <summary>Saves a last seen update. Losing a race with a reminder claim is harmless: the next request writes it again.</summary>
    public static async Task SaveLastSeenAsync(this IApplicationDbContext db, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            foreach (var entry in ex.Entries)
            {
                entry.State = EntityState.Detached;
            }
        }
    }
}
