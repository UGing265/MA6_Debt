namespace Application.Common.Interfaces;

public interface IPushNotificationService
{
    string GetPublicKey();

    Task SendTestNotificationAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Sends the payload to every subscription of the user. A failing device never blocks the others;
    /// HTTP 404/410 removes the subscription. Returns the number of successful sends.
    /// </summary>
    Task<int> SendToUserAsync(Guid userId, string payload, CancellationToken cancellationToken = default);

    /// <summary>Same as above, but each device gets the payload built for its own language ("vi" or "en").</summary>
    Task<int> SendToUserAsync(Guid userId, Func<string, string> payloadForLanguage, CancellationToken cancellationToken = default);

    /// <summary>True when VAPID keys are configured, so a send can happen at all.</summary>
    bool IsConfigured { get; }
}
