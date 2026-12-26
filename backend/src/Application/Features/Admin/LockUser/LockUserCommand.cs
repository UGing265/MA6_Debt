using MediatR;

namespace Application.Features.Admin.LockUser
{
    public class LockUserCommand : IRequest
    {
        public Guid AdminId { get; set; }
        public Guid TargetId { get; set; }
        public string Device { get; set; } = "desktop";
    }
}
