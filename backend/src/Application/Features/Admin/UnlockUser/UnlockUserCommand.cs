using MediatR;

namespace Application.Features.Admin.UnlockUser
{
    public class UnlockUserCommand : IRequest
    {
        public Guid AdminId { get; set; }
        public Guid TargetId { get; set; }
        public string Device { get; set; } = "desktop";
    }
}
