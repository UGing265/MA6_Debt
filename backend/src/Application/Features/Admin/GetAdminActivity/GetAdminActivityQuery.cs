using MediatR;

namespace Application.Features.Admin.GetAdminActivity
{
    public class GetAdminActivityQuery : IRequest<AdminActivityDto>
    {
        public Guid UserId { get; set; }
        public string? Search { get; set; }

        /// <summary>login, logout, write, view, locked or unlocked. Empty means all.</summary>
        public string? Type { get; set; }
        public Guid? FilterUserId { get; set; }

        /// <summary>Cursor: only rows older than this.</summary>
        public DateTime? Before { get; set; }
        public int Take { get; set; } = 50;
    }

    public class AdminActivityDto
    {
        public List<AdminActivityItemDto> Items { get; set; } = new();
        public bool HasMore { get; set; }
    }

    public class AdminActivityItemDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;

        /// <summary>Page key, set on view rows only.</summary>
        public string? Page { get; set; }
        public string? Device { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
