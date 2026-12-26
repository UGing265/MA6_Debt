using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Application.Common.Security;

public static class ActivityLogCleanup
{
    /// <summary>Deletes feed rows older than 30 days. Returns how many were removed.</summary>
    public static async Task<int> DeleteOldAsync(this IApplicationDbContext db, DateTime nowUtc, CancellationToken cancellationToken)
    {
        var cutoff = nowUtc.AddDays(-ActivityLogging.KeepDays);
        var old = await db.ActivityLogs.Where(l => l.CreatedAt < cutoff).ToListAsync(cancellationToken);
        db.ActivityLogs.RemoveRange(old);
        await db.SaveChangesAsync(cancellationToken);
        return old.Count;
    }
}
