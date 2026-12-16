using System.Net;
using System.Text.Json;
using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using WebPush;

namespace Application.Common.Push;

public class PushNotificationService : IPushNotificationService
{
    private readonly IApplicationDbContext _context;
    private readonly IWebPushClient _client;
    private readonly ILogger<PushNotificationService> _logger;
    private readonly string _publicKey;
    private readonly string _privateKey;
    private readonly string _subject;

    public PushNotificationService(
        IApplicationDbContext context,
        IConfiguration configuration,
        IWebPushClient client,
        ILogger<PushNotificationService> logger)
    {
        _context = context;
        _client = client;
        _logger = logger;
        _publicKey = configuration["Vapid:PublicKey"] ?? string.Empty;
        _privateKey = configuration["Vapid:PrivateKey"] ?? string.Empty;
        _subject = configuration["Vapid:Subject"] ?? "mailto:admin@example.com";
    }

    public string GetPublicKey()
    {
        if (string.IsNullOrWhiteSpace(_publicKey))
        {
            throw new InvalidOperationException("VAPID public key is not configured.");
        }

        return _publicKey;
    }

    public async Task SendTestNotificationAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var payload = JsonSerializer.Serialize(new
        {
            type = "push.test",
            group = "system",
            title = "Smart test notification",
            body = "Push payload routing is working.",
            tag = "push-test",
            url = "/profile",
            actions = new[]
            {
                new
                {
                    action = "open-profile",
                    title = "Open profile",
                    url = "/profile"
                },
                new
                {
                    action = "open-dashboard",
                    title = "Open dashboard",
                    url = "/dashboard"
                }
            }
        });

        var sent = await SendToUserAsync(userId, payload, cancellationToken);
        if (sent == 0)
        {
            throw new InvalidOperationException("No push notification could be delivered. Register a device and try again.");
        }
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_publicKey) && !string.IsNullOrWhiteSpace(_privateKey);

    public Task<int> SendToUserAsync(Guid userId, string payload, CancellationToken cancellationToken = default) =>
        SendToUserAsync(userId, _ => payload, cancellationToken);

    public async Task<int> SendToUserAsync(Guid userId, Func<string, string> payloadForLanguage, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_publicKey) || string.IsNullOrWhiteSpace(_privateKey))
        {
            throw new InvalidOperationException("VAPID keys are not configured.");
        }

        var subscriptions = await _context.PushSubscriptions
            .Where(subscription => subscription.UserId == userId)
            .ToListAsync(cancellationToken);

        var vapidDetails = new VapidDetails(_subject, _publicKey, _privateKey);
        var sent = 0;
        var removedDead = false;

        foreach (var saved in subscriptions)
        {
            var subscription = new WebPush.PushSubscription(saved.Endpoint, saved.P256dh, saved.Auth);

            try
            {
                await _client.SendNotificationAsync(subscription, payloadForLanguage(saved.Language), vapidDetails, cancellationToken);
                sent++;
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                // A timeout is a TaskCanceledException with an uncancelled caller token: treat it as a temporary failure.
                // Log only the error type and status: never the endpoint, keys or payload.
                var status = (ex as WebPushException)?.StatusCode;
                if (status is HttpStatusCode.NotFound or HttpStatusCode.Gone)
                {
                    _context.PushSubscriptions.Remove(saved);
                    removedDead = true;
                }
                else
                {
                    _logger.LogWarning(
                        "Push send failed for user {UserId} subscription {SubscriptionId}: {ErrorType} (HTTP {Status})",
                        userId, saved.Id, ex.GetType().Name, status is null ? "n/a" : (int)status);
                }
            }
        }

        if (removedDead)
        {
            await _context.SaveChangesAsync(cancellationToken);
        }

        return sent;
    }
}
