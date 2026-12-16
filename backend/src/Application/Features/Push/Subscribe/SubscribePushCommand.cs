using MediatR;

namespace Application.Features.Push.Subscribe;

public class SubscribePushCommand : IRequest
{
    public Guid UserId { get; set; }
    public string Endpoint { get; set; } = string.Empty;
    public string P256dh { get; set; } = string.Empty;
    public string Auth { get; set; } = string.Empty;

    /// <summary>"vi" or "en". Null keeps the stored value ("vi" for a new subscription).</summary>
    public string? Language { get; set; }
}
