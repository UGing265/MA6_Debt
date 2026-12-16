using System.Net;
using WebPush;

namespace Application.Tests;

/// <summary>Replaces the network client only; keyed by subscription endpoint.</summary>
internal sealed class FakePushClient : IWebPushClient
{
    public Dictionary<string, HttpStatusCode> Fail { get; } = new();
    public HashSet<string> Timeout { get; } = new();
    public List<string> Received { get; } = new();
    public List<(string Endpoint, string Payload)> Sent { get; } = new();
    public Action<string>? OnSend { get; set; }

    public Task SendNotificationAsync(
        WebPush.PushSubscription subscription,
        string? payload = null,
        VapidDetails? vapidDetails = null,
        CancellationToken cancellationToken = default)
    {
        OnSend?.Invoke(subscription.Endpoint);
        cancellationToken.ThrowIfCancellationRequested();

        // HttpClient timeouts surface as TaskCanceledException while the caller token is not cancelled.
        if (Timeout.Contains(subscription.Endpoint))
        {
            throw new TaskCanceledException("timeout");
        }

        if (Fail.TryGetValue(subscription.Endpoint, out var status))
        {
            throw new WebPushException("failed", subscription, new HttpResponseMessage(status));
        }

        Received.Add(subscription.Endpoint);
        Sent.Add((subscription.Endpoint, payload ?? string.Empty));
        return Task.CompletedTask;
    }

    // Unused members of IWebPushClient.
    public void SetGcmApiKey(string gcmApiKey) => throw new NotSupportedException();
    public void SetVapidDetails(VapidDetails vapidDetails) => throw new NotSupportedException();
    public void SetVapidDetails(string subject, string publicKey, string privateKey) => throw new NotSupportedException();
    public HttpRequestMessage GenerateRequestDetails(WebPush.PushSubscription subscription, string? payload = null, Dictionary<string, object>? options = null) => throw new NotSupportedException();
    public void SendNotification(WebPush.PushSubscription subscription, string? payload = null, Dictionary<string, object>? options = null) => throw new NotSupportedException();
    public void SendNotification(WebPush.PushSubscription subscription, string? payload, VapidDetails vapidDetails) => throw new NotSupportedException();
    public void SendNotification(WebPush.PushSubscription subscription, string? payload, string gcmApiKey) => throw new NotSupportedException();
    public Task SendNotificationAsync(WebPush.PushSubscription subscription, string? payload = null, Dictionary<string, object>? options = null, CancellationToken cancellationToken = default) => throw new NotSupportedException();
    public Task SendNotificationAsync(WebPush.PushSubscription subscription, string? payload, string gcmApiKey, CancellationToken cancellationToken = default) => throw new NotSupportedException();
    public void Dispose() { }
}
