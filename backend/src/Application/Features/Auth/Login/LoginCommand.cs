using MediatR;
using System.ComponentModel.DataAnnotations;

namespace Application.Features.Auth.Login;

public class LoginCommand : IRequest<LoginResponse>
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    /// <summary>Device kind for the activity feed. Set by the controller, never read from the body.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public string Device { get; set; } = "desktop";
}
