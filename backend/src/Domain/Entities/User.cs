using System.ComponentModel.DataAnnotations;

namespace Domain.Entities
{
    public class User
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public string Username { get; set; } = string.Empty;

        [Required]
        public string PasswordHash { get; set; } = string.Empty;

        public string? Name { get; set; }

        public string? Email { get; set; }

        public Guid? DefaultWalletId { get; set; }

        public Guid? DefaultPartnerId { get; set; }

        public bool DailySpendingLimitEnabled { get; set; }

        public decimal? DailySpendingLimitAmount { get; set; }

        // Push reminders. All times are wall clock times in fixed UTC+7.

        /// <summary>Opt-in reminder to log a transaction when none was created today.</summary>
        public bool LogReminderEnabled { get; set; }

        public TimeOnly LogReminderTime { get; set; } = new(21, 0);

        /// <summary>UTC+7 date of the last log reminder claim. Also the cross-instance claim token.</summary>
        public DateOnly? LogReminderLastSentOn { get; set; }

        /// <summary>Opt-in weekly reminder while any active partner has a non-zero balance.</summary>
        public bool DebtReminderEnabled { get; set; }

        public DayOfWeek DebtReminderDay { get; set; } = DayOfWeek.Sunday;

        public TimeOnly DebtReminderTime { get; set; } = new(9, 0);

        /// <summary>UTC+7 date of the last debt reminder claim. Also the cross-instance claim token.</summary>
        public DateOnly? DebtReminderLastSentOn { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public bool IsAdmin { get; set; }

        /// <summary>Set while an admin has locked the account.</summary>
        public DateTime? LockedAt { get; set; }

        public DateTime? LastSeenAt { get; set; }

        /// <summary>One of the page keys the web app sends, never a URL.</summary>
        public string? LastSeenPage { get; set; }

        public string? LastSeenDevice { get; set; }

        // Navigation Properties
        public ICollection<Wallet> Wallets { get; set; } = new List<Wallet>();
        public ICollection<DebtPartner> DebtPartners { get; set; } = new List<DebtPartner>();
        public ICollection<PushSubscription> PushSubscriptions { get; set; } = new List<PushSubscription>();
    }
}
