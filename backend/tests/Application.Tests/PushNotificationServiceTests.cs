using System.Net;
using Application.Common.Push;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Persistence.Data;
using WebPush;

namespace Application.Tests;

public class PushNotificationServiceTests
{
    private static readonly Guid UserId = Guid.NewGuid();
    private static readonly Guid OtherUserId = Guid.NewGuid();

    // Generated VAPID keys: tests never use real secrets.
    private static readonly VapidDetails Vapid = VapidHelper.GenerateVapidKeys();

    [Fact]
    public async Task AllDevicesSucceed()
    {
        using var f = new Fixture();
        f.Add(UserId, "a", "b", "c");

        var sent = await f.Service.SendToUserAsync(UserId, "{}");

        Assert.Equal(3, sent);
        Assert.Equal(new[] { "a", "b", "c" }, f.Client.Received.Order());
        Assert.Equal(3, f.Count(UserId));
    }

    [Theory]
    [InlineData(HttpStatusCode.Gone)]
    [InlineData(HttpStatusCode.NotFound)]
    public async Task DeadDeviceBetweenWorkingOnesIsRemovedAndOthersStillReceive(HttpStatusCode dead)
    {
        using var f = new Fixture();
        f.Add(UserId, "first", "dead", "last");
        f.Client.Fail["dead"] = dead;

        var sent = await f.Service.SendToUserAsync(UserId, "{}");

        Assert.Equal(2, sent);
        Assert.Contains("first", f.Client.Received);
        Assert.Contains("last", f.Client.Received);
        Assert.Equal(new[] { "first", "last" }, f.Endpoints(UserId));
    }

    [Fact]
    public async Task TemporaryFailureKeepsSubscriptionAndOthersStillReceive()
    {
        using var f = new Fixture();
        f.Add(UserId, "first", "flaky", "last");
        f.Client.Fail["flaky"] = HttpStatusCode.InternalServerError;

        var sent = await f.Service.SendToUserAsync(UserId, "{}");

        Assert.Equal(2, sent);
        Assert.Equal(new[] { "first", "flaky", "last" }, f.Endpoints(UserId));
    }

    [Fact]
    public async Task TimeoutOnOneDeviceKeepsItAndOthersStillReceive()
    {
        using var f = new Fixture();
        f.Add(UserId, "first", "slow", "last");
        f.Client.Timeout.Add("slow");

        var sent = await f.Service.SendToUserAsync(UserId, "{}", CancellationToken.None);

        Assert.Equal(2, sent);
        Assert.Contains("first", f.Client.Received);
        Assert.Contains("last", f.Client.Received);
        Assert.Equal(new[] { "first", "last", "slow" }, f.Endpoints(UserId));
    }

    [Fact]
    public async Task SendTestThrowsWhenEverySendFails()
    {
        using var f = new Fixture();
        f.Add(UserId, "a", "b");
        f.Client.Fail["a"] = HttpStatusCode.InternalServerError;
        f.Client.Fail["b"] = HttpStatusCode.BadGateway;

        await Assert.ThrowsAsync<InvalidOperationException>(() => f.Service.SendTestNotificationAsync(UserId));
        Assert.Equal(2, f.Count(UserId));
    }

    [Fact]
    public async Task SendTestThrowsWhenNoSubscriptionExists()
    {
        using var f = new Fixture();
        f.Add(OtherUserId, "other");

        Assert.Equal(0, await f.Service.SendToUserAsync(UserId, "{}"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => f.Service.SendTestNotificationAsync(UserId));
        Assert.Empty(f.Client.Received);
    }

    [Fact]
    public async Task SendTestSucceedsWhenAtLeastOneDeviceReceives()
    {
        using var f = new Fixture();
        f.Add(UserId, "ok", "dead");
        f.Client.Fail["dead"] = HttpStatusCode.Gone;

        await f.Service.SendTestNotificationAsync(UserId);

        Assert.Equal(new[] { "ok" }, f.Client.Received);
    }

    [Fact]
    public async Task OtherUsersSubscriptionsAreNeverUsedOrRemoved()
    {
        using var f = new Fixture();
        f.Add(UserId, "mine", "dead");
        f.Add(OtherUserId, "theirs", "their-dead");
        f.Client.Fail["dead"] = HttpStatusCode.Gone;
        f.Client.Fail["their-dead"] = HttpStatusCode.Gone;

        await f.Service.SendToUserAsync(UserId, "{}");

        Assert.DoesNotContain("theirs", f.Client.Received);
        Assert.DoesNotContain("their-dead", f.Client.Received);
        Assert.Equal(new[] { "their-dead", "theirs" }, f.Endpoints(OtherUserId));
    }

    [Fact]
    public async Task CancellationPropagatesAndKeepsSubscription()
    {
        using var f = new Fixture();
        f.Add(UserId, "a", "b");
        using var cts = new CancellationTokenSource();
        f.Client.OnSend = _ => cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => f.Service.SendToUserAsync(UserId, "{}", cts.Token));
        Assert.Equal(2, f.Count(UserId));
    }

    private sealed class Fixture : IDisposable
    {
        private readonly ApplicationDbContext _db = new(
            new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options);

        public FakePushClient Client { get; } = new();
        public PushNotificationService Service { get; }

        public Fixture()
        {
            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Vapid:PublicKey"] = Vapid.PublicKey,
                    ["Vapid:PrivateKey"] = Vapid.PrivateKey,
                })
                .Build();
            Service = new PushNotificationService(_db, config, Client, NullLogger<PushNotificationService>.Instance);
        }

        public void Add(Guid userId, params string[] endpoints)
        {
            foreach (var endpoint in endpoints)
            {
                _db.PushSubscriptions.Add(new Domain.Entities.PushSubscription
                {
                    UserId = userId,
                    Endpoint = endpoint,
                    P256dh = "p",
                    Auth = "a",
                    // Keeps the service's read order equal to insertion order.
                    CreatedAt = DateTime.UtcNow.AddSeconds(_db.PushSubscriptions.Local.Count),
                });
            }
            _db.SaveChanges();
        }

        public int Count(Guid userId) => _db.PushSubscriptions.AsNoTracking().Count(s => s.UserId == userId);

        public string[] Endpoints(Guid userId) =>
            _db.PushSubscriptions.AsNoTracking().Where(s => s.UserId == userId).Select(s => s.Endpoint).ToArray().Order().ToArray();

        public void Dispose() => _db.Dispose();
    }
}
