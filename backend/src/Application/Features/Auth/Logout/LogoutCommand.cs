using MediatR;

namespace Application.Features.Auth.Logout;

public class LogoutCommand : IRequest
{
    public string? RefreshToken { get; set; }

    public string Device { get; set; } = "desktop";
}
