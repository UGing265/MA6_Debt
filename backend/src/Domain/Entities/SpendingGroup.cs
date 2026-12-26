namespace Domain.Entities
{
    /// <summary>Second level of the spending categories, for example "Ăn uống". A transaction points at one of these.</summary>
    public class SpendingGroup
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;

        public Guid BigGroupId { get; set; }
        public SpendingBigGroup BigGroup { get; set; } = null!;

        public string Name { get; set; } = string.Empty;

        /// <summary>Icon key the web app maps to a glyph, for example "bowl".</summary>
        public string Icon { get; set; } = string.Empty;

        public bool IsArchived { get; set; }

        public int SortOrder { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
