using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Application.Features.Reminders
{
    /// <summary>
    /// Decides which users get a reminder now and sends it. Called by the background job every few minutes.
    /// All dates and times are fixed UTC+7. At most one send per reminder per day, also across API instances:
    /// the day is claimed (saved) before sending, and a lost claim is skipped quietly.
    /// </summary>
    public class ReminderService
    {
        private static readonly TimeSpan LocalOffset = TimeSpan.FromHours(7);

        private readonly IApplicationDbContext _context;
        private readonly IPushNotificationService _push;
        private readonly TimeProvider _clock;
        private readonly ILogger<ReminderService> _logger;

        public ReminderService(
            IApplicationDbContext context,
            IPushNotificationService push,
            TimeProvider clock,
            ILogger<ReminderService> logger)
        {
            _context = context;
            _push = push;
            _clock = clock;
            _logger = logger;
        }

        public async Task RunAsync(CancellationToken cancellationToken)
        {
            // Without VAPID keys nothing can be sent, and no day may be claimed.
            if (!_push.IsConfigured)
            {
                return;
            }

            var local = _clock.GetUtcNow().ToOffset(LocalOffset);
            var today = DateOnly.FromDateTime(local.DateTime);
            var time = TimeOnly.FromDateTime(local.DateTime);

            var users = await _context.Users
                .AsNoTracking()
                .Where(u => u.LockedAt == null && (u.LogReminderEnabled || u.DebtReminderEnabled))
                .ToListAsync(cancellationToken);

            foreach (var user in users)
            {
                await GuardedAsync(user.Id, "log", async () =>
                {
                    if (user.LogReminderEnabled
                        && time >= user.LogReminderTime
                        && user.LogReminderLastSentOn != today
                        && !await HasTransactionOnAsync(user.Id, today, cancellationToken))
                    {
                        await ClaimAndSendAsync(user.Id, today, ReminderKind.Log, cancellationToken);
                    }
                }, cancellationToken);

                await GuardedAsync(user.Id, "debt", async () =>
                {
                    if (user.DebtReminderEnabled
                        && today.DayOfWeek == user.DebtReminderDay
                        && time >= user.DebtReminderTime
                        && user.DebtReminderLastSentOn != today
                        // The global query filter already hides deleted partners.
                        && await _context.DebtPartners.AnyAsync(p => p.UserId == user.Id && p.Balance != 0, cancellationToken))
                    {
                        await ClaimAndSendAsync(user.Id, today, ReminderKind.Debt, cancellationToken);
                    }
                }, cancellationToken);
            }
        }

        private Task<bool> HasTransactionOnAsync(Guid userId, DateOnly day, CancellationToken cancellationToken)
        {
            var startUtc = DateTime.SpecifyKind(day.ToDateTime(TimeOnly.MinValue) - LocalOffset, DateTimeKind.Utc);
            var endUtc = startUtc.AddDays(1);

            return _context.Transactions.AnyAsync(
                t => t.Wallet.UserId == userId && t.CreatedAt >= startUtc && t.CreatedAt < endUtc,
                cancellationToken);
        }

        private async Task ClaimAndSendAsync(Guid userId, DateOnly today, ReminderKind kind, CancellationToken cancellationToken)
        {
            // No device to notify: leave the day unclaimed so a later device registration can still be served.
            if (!await _context.PushSubscriptions.AnyAsync(s => s.UserId == userId, cancellationToken))
            {
                return;
            }

            if (!await TryClaimAsync(userId, today, kind, cancellationToken))
            {
                return;
            }

            await _push.SendToUserAsync(
                userId,
                kind == ReminderKind.Log ? ReminderTexts.Log : ReminderTexts.Debt,
                cancellationToken);
        }

        private async Task<bool> TryClaimAsync(Guid userId, DateOnly today, ReminderKind kind, CancellationToken cancellationToken)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
            if (user is null)
            {
                return false;
            }

            var lastSentOn = kind == ReminderKind.Log ? user.LogReminderLastSentOn : user.DebtReminderLastSentOn;
            if (lastSentOn == today)
            {
                return false;
            }

            if (kind == ReminderKind.Log)
            {
                user.LogReminderLastSentOn = today;
            }
            else
            {
                user.DebtReminderLastSentOn = today;
            }

            try
            {
                // LastSentOn is a concurrency token: if another instance claimed first, this save throws.
                await _context.SaveChangesAsync(cancellationToken);
                return true;
            }
            catch (DbUpdateConcurrencyException ex)
            {
                foreach (var entry in ex.Entries)
                {
                    entry.State = EntityState.Detached;
                }

                return false;
            }
        }

        private async Task GuardedAsync(Guid userId, string reminder, Func<Task> action, CancellationToken cancellationToken)
        {
            try
            {
                await action();
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                // One failing user must not stop the others. Log ids and the error type only.
                _logger.LogWarning("Reminder '{Reminder}' failed for user {UserId}: {ErrorType}", reminder, userId, ex.GetType().Name);
            }
        }

        private enum ReminderKind
        {
            Log,
            Debt
        }
    }
}
