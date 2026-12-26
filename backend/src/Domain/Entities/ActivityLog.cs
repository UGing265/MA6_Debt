namespace Domain.Entities
{
    /// <summary>One thing a user did, for the admin activity feed. Holds no money, notes or names. Kept 30 days.</summary>
    public class ActivityLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;

        public ActivityType Type { get; set; }

        /// <summary>mobile, tablet or desktop.</summary>
        public string? Device { get; set; }

        /// <summary>Page key, only on view rows.</summary>
        public string? Page { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
