using Application.Common.Interfaces;
using Domain.Entities;

namespace Application.Common.Security;

public static class ActivityLogging
{
    public const int KeepDays = 30;

    /// <summary>Adds a feed row. The caller saves, so the row and the change it describes are stored together.</summary>
    public static void LogActivity(this IApplicationDbContext db, Guid userId, ActivityType type, string? device, string? page = null) =>
        db.ActivityLogs.Add(new ActivityLog { UserId = userId, Type = type, Device = device, Page = page });
}
