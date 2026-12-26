using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.Presence.UpdatePresence
{
    /// <summary>
    /// Heartbeat from the web app: which page the user is on. Returns Unit, not plain IRequest,
    /// because ValidationBehavior only runs for IRequest&lt;TResponse&gt;.
    /// </summary>
    public class UpdatePresenceCommand : IRequest<Unit>
    {
        public static readonly string[] Pages =
            { "home", "quick", "history", "wallets", "partners", "transfers", "profile", "help", "other" };

        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public string Device { get; set; } = "desktop";
        public string Page { get; set; } = "other";
    }
}
