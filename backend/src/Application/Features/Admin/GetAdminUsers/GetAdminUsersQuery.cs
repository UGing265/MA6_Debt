using MediatR;

namespace Application.Features.Admin.GetAdminUsers
{
    public class GetAdminUsersQuery : IRequest<AdminUsersDto>
    {
        public Guid UserId { get; set; }
        public string? Search { get; set; }

        /// <summary>online, today, idle, signedOut or locked. Empty means all.</summary>
        public string? Status { get; set; }
    }

    /// <summary>No balances, amounts, notes, wallet names or partner names. Only who, when, where.</summary>
    public class AdminUsersDto
    {
        public AdminUserCountsDto Counts { get; set; } = new();
        public List<AdminUserDto> Users { get; set; } = new();
    }

    public class AdminUserCountsDto
    {
        public int All { get; set; }
        public int Online { get; set; }
        public int Today { get; set; }
        public int Idle { get; set; }
        public int SignedOut { get; set; }
        public int Locked { get; set; }
    }

    public class AdminUserDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? Page { get; set; }
        public string? Device { get; set; }
        public DateTime? LastSeenAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
