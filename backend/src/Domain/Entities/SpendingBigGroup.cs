namespace Domain.Entities
{
    /// <summary>Top level of the spending categories, for example "Sinh hoạt".</summary>
    public class SpendingBigGroup
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;

        public string Name { get; set; } = string.Empty;

        /// <summary>Palette index, 0 to 5. The web app owns the actual colors.</summary>
        public int Color { get; set; }

        public bool CountsTowardDailyLimit { get; set; }

        /// <summary>Archive replaces delete, so old transactions keep their group.</summary>
        public bool IsArchived { get; set; }

        public int SortOrder { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<SpendingGroup> Groups { get; set; } = new List<SpendingGroup>();
    }
}
