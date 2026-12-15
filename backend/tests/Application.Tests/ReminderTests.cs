using Application.Common.Exceptions;
using Application.Common.Push;
using Application.Features.Push.Subscribe;
using Application.Features.Reminders;
using Application.Features.Users.GetReminderSettings;
using Application.Features.Users.UpdateReminderSettings;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Persistence.Data;
using WebPush;

namespace Application.Tests;

public class ReminderTests
{
    private static readonly VapidDetails Vapid = VapidHelper.GenerateVapidKeys();
    private static readonly TimeSpan Utc7 = TimeSpan.FromHours(7);

    // 2026-12-20 is a Sunday.
    private static readonly DateTimeOffset SundayNoon = new(2026, 12, 20, 12, 0, 0, Utc7);

    private static DateTimeOffset Local(int day, int hour, int minute = 0, int second = 0) =>
        new(2026, 12, day, hour, minute, second, Utc7);

    // ---- log reminder ----

    [Fact]
    public async Task LogReminderIsSentWhenDue()
    {
        using var w = new World(Local(16, 21, 0));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");

        await w.Run();

        Assert.Equal(new[] { "d1" }, w.Client.Received);
        Assert.Equal(new DateOnly(2026, 12, 16), w.Reload(user).LogReminderLastSentOn);
    }

    [Fact]
    public async Task LogReminderWaitsUntilItsTime()
    {
        using var w = new World(Local(16, 20, 59));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");

        await w.Run();

        Assert.Empty(w.Client.Received);
        Assert.Null(w.Reload(user).LogReminderLastSentOn);
    }

    [Fact]
    public async Task DisabledRemindersAreNeverSent()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser(logEnabled: false, debtEnabled: false);
        w.AddDevice(user, "d1");
        w.AddPartner(user, 500m);

        await w.Run();

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task LogReminderIsSentOncePerDayAndAgainOnTheNextDay()
    {
        using var w = new World(Local(16, 21, 0));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");

        await w.Run();
        w.Clock.Now = Local(16, 23, 30);
        await w.Run();
        Assert.Single(w.Client.Received);

        w.Clock.Now = Local(17, 21, 5);
        await w.Run();
        Assert.Equal(2, w.Client.Received.Count);
    }

    [Fact]
    public async Task LogReminderAlreadySentTodayIsSkippedEvenAfterRestart()
    {
        using var w = new World(Local(16, 22, 0));
        var user = w.AddUser(logEnabled: true, logSentOn: new DateOnly(2026, 12, 16));
        w.AddDevice(user, "d1");

        await w.Run(newInstance: true);

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task TransactionTodayStopsTheLogReminder()
    {
        using var w = new World(Local(16, 22, 0));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");
        w.AddTransaction(user, Local(16, 8).UtcDateTime);

        await w.Run();

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task TransactionFromYesterdayDoesNotStopTheLogReminder()
    {
        using var w = new World(Local(16, 22, 0));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");
        w.AddTransaction(user, Local(15, 20).UtcDateTime);

        await w.Run();

        Assert.Single(w.Client.Received);
    }

    [Fact]
    public async Task LogReminderDayBoundaryIsMidnightInUtcPlus7()
    {
        // Last second of yesterday (16:59:59 UTC) does not count, first second of today (17:00:00 UTC) does.
        using var before = new World(Local(16, 22, 0));
        var userBefore = before.AddUser(logEnabled: true);
        before.AddDevice(userBefore, "d1");
        before.AddTransaction(userBefore, Local(15, 23, 59, 59).UtcDateTime);
        await before.Run();
        Assert.Single(before.Client.Received);

        using var after = new World(Local(16, 22, 0));
        var userAfter = after.AddUser(logEnabled: true);
        after.AddDevice(userAfter, "d1");
        after.AddTransaction(userAfter, Local(16, 0, 0, 0).UtcDateTime);
        await after.Run();
        Assert.Empty(after.Client.Received);
    }

    [Fact]
    public async Task OtherUsersTransactionDoesNotStopMyReminder()
    {
        using var w = new World(Local(16, 22, 0));
        var me = w.AddUser(logEnabled: true);
        var other = w.AddUser();
        w.AddDevice(me, "mine");
        w.AddTransaction(other, Local(16, 9).UtcDateTime);

        await w.Run();

        Assert.Equal(new[] { "mine" }, w.Client.Received);
    }

    // ---- debt reminder ----

    [Fact]
    public async Task DebtReminderIsSentWhenDue()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser(debtEnabled: true);
        w.AddDevice(user, "d1");
        w.AddPartner(user, 1000m);

        await w.Run();

        Assert.Single(w.Client.Received);
        Assert.Equal(new DateOnly(2026, 12, 20), w.Reload(user).DebtReminderLastSentOn);
    }

    [Fact]
    public async Task DebtReminderWaitsForItsTime()
    {
        using var w = new World(Local(20, 8, 59));
        var user = w.AddUser(debtEnabled: true);
        w.AddDevice(user, "d1");
        w.AddPartner(user, 1000m);

        await w.Run();

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task DebtReminderIsSkippedOnTheWrongDay()
    {
        using var w = new World(Local(21, 12, 0)); // Monday
        var user = w.AddUser(debtEnabled: true);
        w.AddDevice(user, "d1");
        w.AddPartner(user, 1000m);

        await w.Run();

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task DebtReminderIsSentOncePerDayAndAgainOnTheNextValidDay()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser(debtEnabled: true);
        w.AddDevice(user, "d1");
        w.AddPartner(user, 1000m);

        await w.Run();
        w.Clock.Now = Local(20, 18);
        await w.Run();
        Assert.Single(w.Client.Received);

        w.Clock.Now = Local(27, 9, 0);
        await w.Run();
        Assert.Equal(2, w.Client.Received.Count);
    }

    [Fact]
    public async Task DebtReminderAlreadySentTodayIsSkipped()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser(debtEnabled: true, debtSentOn: new DateOnly(2026, 12, 20));
        w.AddDevice(user, "d1");
        w.AddPartner(user, 1000m);

        await w.Run(newInstance: true);

        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task DebtReminderNeedsAtLeastOneNonZeroActiveBalance()
    {
        using var zero = new World(SundayNoon);
        var userZero = zero.AddUser(debtEnabled: true);
        zero.AddDevice(userZero, "d1");
        zero.AddPartner(userZero, 0m);
        await zero.Run();
        Assert.Empty(zero.Client.Received);

        using var deletedOnly = new World(SundayNoon);
        var userDeleted = deletedOnly.AddUser(debtEnabled: true);
        deletedOnly.AddDevice(userDeleted, "d1");
        deletedOnly.AddPartner(userDeleted, 5000m, deleted: true);
        deletedOnly.AddPartner(userDeleted, 0m);
        await deletedOnly.Run();
        Assert.Empty(deletedOnly.Client.Received);

        using var negative = new World(SundayNoon);
        var userNegative = negative.AddUser(debtEnabled: true);
        negative.AddDevice(userNegative, "d1");
        negative.AddPartner(userNegative, -250m);
        await negative.Run();
        Assert.Single(negative.Client.Received);
    }

    // ---- claiming and failures ----

    [Fact]
    public async Task NoSubscriptionDoesNotClaimTheDay()
    {
        using var w = new World(Local(16, 21, 30));
        var user = w.AddUser(logEnabled: true);

        await w.Run();
        Assert.Null(w.Reload(user).LogReminderLastSentOn);

        w.AddDevice(user, "late");
        w.Clock.Now = Local(16, 22, 0);
        await w.Run();
        Assert.Equal(new[] { "late" }, w.Client.Received);
    }

    [Fact]
    public async Task MissingVapidKeysDoNotClaimTheDay()
    {
        using var w = new World(Local(16, 21, 30), vapid: false);
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");

        await w.Run();

        Assert.Empty(w.Client.Received);
        Assert.Null(w.Reload(user).LogReminderLastSentOn);
    }

    [Fact]
    public async Task OneFailingUserDoesNotBlockTheNext()
    {
        using var w = new World(Local(16, 21, 30));
        var broken = w.AddUser(logEnabled: true);
        var healthy = w.AddUser(logEnabled: true);
        w.AddDevice(broken, "broken");
        w.AddDevice(healthy, "healthy");
        w.FailForUser = broken.Id;

        await w.Run();

        Assert.Equal(new[] { "healthy" }, w.Client.Received);
        Assert.Equal(new DateOnly(2026, 12, 16), w.Reload(healthy).LogReminderLastSentOn);
    }

    [Fact]
    public async Task CancellationStopsTheRun()
    {
        using var w = new World(Local(16, 21, 30));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => w.Run(token: cts.Token));
        Assert.Empty(w.Client.Received);
    }

    [Fact]
    public async Task LostClaimSendsNothing()
    {
        using var w = new World(Local(16, 21, 30));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");
        // A second API instance claims the day right before this instance saves its claim.
        w.RivalClaimBeforeSave = () => w.SetLogSentOn(user, new DateOnly(2026, 12, 16));

        await w.Run();

        Assert.Empty(w.Client.Received);
        Assert.Equal(new DateOnly(2026, 12, 16), w.Reload(user).LogReminderLastSentOn);
    }

    [Fact]
    public async Task TwoInstancesSendOnce()
    {
        using var w = new World(Local(16, 21, 30));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");

        await w.Run(newInstance: true);
        await w.Run(newInstance: true);

        Assert.Single(w.Client.Received);
    }

    [Fact]
    public async Task ChangingSettingsDoesNotAllowASecondSendToday()
    {
        using var w = new World(Local(16, 21, 30));
        var user = w.AddUser(logEnabled: true);
        w.AddDevice(user, "d1");
        await w.Run();

        await new UpdateReminderSettingsCommandHandler(w.Db).Handle(new UpdateReminderSettingsCommand
        {
            UserId = user.Id,
            LogReminderEnabled = true,
            LogReminderTime = "21:15",
            DebtReminderEnabled = false,
            DebtReminderDay = DayOfWeek.Sunday,
            DebtReminderTime = "09:00",
        }, CancellationToken.None);
        w.Clock.Now = Local(16, 22, 0);
        await w.Run();

        Assert.Single(w.Client.Received);
    }

    // ---- payload ----

    [Fact]
    public async Task EachDeviceGetsItsOwnLanguageAndPayloadHasNoPrivateData()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser(debtEnabled: true, logEnabled: true, logTime: new TimeOnly(12, 0));
        w.AddDevice(user, "vi-device", "vi");
        w.AddDevice(user, "en-device", "en");
        w.AddPartner(user, 123456m, name: "Secret Partner");

        await w.Run();

        // Both reminders are due: 2 per device.
        Assert.Equal(4, w.Client.Received.Count);
        var all = w.Client.Sent.ToList();
        var vi = all.Where(s => s.Endpoint == "vi-device").Select(s => s.Payload).ToList();
        var en = all.Where(s => s.Endpoint == "en-device").Select(s => s.Payload).ToList();
        // Payloads are JSON, so accents may be escaped on the wire; compare parsed titles.
        static string Title(string payload) => System.Text.Json.JsonDocument.Parse(payload).RootElement.GetProperty("title").GetString()!;
        Assert.Contains(vi.Select(Title), t => t == "Nhắc công nợ");
        Assert.Contains(vi.Select(Title), t => t == "Nhắc ghi sổ");
        Assert.Contains(en.Select(Title), t => t == "Debt check");
        Assert.Contains(en.Select(Title), t => t == "Log your spending");

        foreach (var payload in all.Select(s => s.Payload))
        {
            Assert.DoesNotContain("Secret", payload);
            Assert.DoesNotContain("123456", payload);
            Assert.DoesNotContain("\u2014", payload);
            Assert.DoesNotContain("\u2013", payload);
        }

        // Distinct type, group and tag per reminder; urls are existing frontend routes.
        var debt = vi.Single(p => p.Contains("reminder.debt"));
        var log = vi.Single(p => p.Contains("reminder.log"));
        Assert.Contains("\"tag\":\"reminder-debt\"", debt);
        Assert.Contains("\"tag\":\"reminder-log\"", log);
        Assert.Contains("\"url\":\"/partners\"", debt);
        Assert.Contains("\"url\":\"/quick-deduct\"", log);
        Assert.Contains("\"group\":\"reminder-debt\"", debt);
        Assert.Contains("\"group\":\"reminder-log\"", log);
    }

    // ---- settings ----

    [Fact]
    public async Task SettingsDefaultsAndRoundTripAreScopedToTheCurrentUser()
    {
        using var w = new World(SundayNoon);
        var me = w.AddUser();
        var other = w.AddUser();

        var defaults = await new GetReminderSettingsQueryHandler(w.Db).Handle(new GetReminderSettingsQuery { UserId = me.Id }, CancellationToken.None);
        Assert.False(defaults.LogReminderEnabled);
        Assert.Equal("21:00", defaults.LogReminderTime);
        Assert.Equal(DayOfWeek.Sunday, defaults.DebtReminderDay);
        Assert.Equal("09:00", defaults.DebtReminderTime);

        await new UpdateReminderSettingsCommandHandler(w.Db).Handle(new UpdateReminderSettingsCommand
        {
            UserId = me.Id,
            LogReminderEnabled = true,
            LogReminderTime = "07:30",
            DebtReminderEnabled = true,
            DebtReminderDay = DayOfWeek.Friday,
            DebtReminderTime = "18:45",
        }, CancellationToken.None);

        var mine = await new GetReminderSettingsQueryHandler(w.Db).Handle(new GetReminderSettingsQuery { UserId = me.Id }, CancellationToken.None);
        Assert.True(mine.LogReminderEnabled);
        Assert.Equal("07:30", mine.LogReminderTime);
        Assert.Equal(DayOfWeek.Friday, mine.DebtReminderDay);
        Assert.Equal("18:45", mine.DebtReminderTime);

        var theirs = await new GetReminderSettingsQueryHandler(w.Db).Handle(new GetReminderSettingsQuery { UserId = other.Id }, CancellationToken.None);
        Assert.False(theirs.LogReminderEnabled);
        Assert.Equal("21:00", theirs.LogReminderTime);

        await Assert.ThrowsAsync<NotFoundException>(() => new GetReminderSettingsQueryHandler(w.Db)
            .Handle(new GetReminderSettingsQuery { UserId = Guid.NewGuid() }, CancellationToken.None));
    }

    [Theory]
    [InlineData("25:00", "09:00", 0, false)]
    [InlineData("21:00", "9:00", 0, false)]
    [InlineData("21:00", "", 0, false)]
    [InlineData("21:60", "09:00", 0, false)]
    [InlineData("21:00", "09:00", 7, false)]
    [InlineData("21:00", "09:00", -1, false)]
    [InlineData("00:00", "23:59", 6, true)]
    public void SettingsValidatorRejectsBadValues(string log, string debt, int day, bool valid)
    {
        var result = new UpdateReminderSettingsValidator().Validate(new UpdateReminderSettingsCommand
        {
            UserId = Guid.NewGuid(),
            LogReminderTime = log,
            DebtReminderTime = debt,
            DebtReminderDay = (DayOfWeek)day,
        });

        Assert.Equal(valid, result.IsValid);
    }

    // ---- subscribe language ----

    [Fact]
    public async Task SubscribeLanguageDefaultsKeepsAndUpdates()
    {
        using var w = new World(SundayNoon);
        var user = w.AddUser();
        var handler = new SubscribePushCommandHandler(w.Db);

        SubscribePushCommand Cmd(string? language) => new()
        {
            UserId = user.Id, Endpoint = "https://push/1", P256dh = "p", Auth = "a", Language = language,
        };

        await handler.Handle(Cmd(null), CancellationToken.None);
        Assert.Equal("vi", w.Language("https://push/1"));

        await handler.Handle(Cmd("en"), CancellationToken.None);
        Assert.Equal("en", w.Language("https://push/1"));

        await handler.Handle(Cmd(null), CancellationToken.None);
        Assert.Equal("en", w.Language("https://push/1"));
    }

    [Theory]
    [InlineData(null, true)]
    [InlineData("vi", true)]
    [InlineData("en", true)]
    [InlineData("fr", false)]
    [InlineData("", false)]
    [InlineData("EN", false)]
    public void SubscribeValidatorOnlyAcceptsViOrEn(string? language, bool valid)
    {
        var result = new SubscribePushValidator().Validate(new SubscribePushCommand
        {
            UserId = Guid.NewGuid(), Endpoint = "https://push/1", P256dh = "p", Auth = "a", Language = language,
        });

        Assert.Equal(valid, result.IsValid);
    }

    // ---- test world ----

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; }
        public override DateTimeOffset GetUtcNow() => Now.ToUniversalTime();
    }

    /// <summary>Behaves like a second API instance claiming the day right before this instance saves.</summary>
    private sealed class RivalContext : ApplicationDbContext
    {
        public Action? BeforeSave { get; set; }

        public RivalContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

        public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            var hook = BeforeSave;
            BeforeSave = null;
            hook?.Invoke();
            return base.SaveChangesAsync(cancellationToken);
        }
    }

    private sealed class FailingPush : Application.Common.Interfaces.IPushNotificationService
    {
        private readonly PushNotificationService _inner;
        private readonly Func<Guid?> _failFor;

        public FailingPush(PushNotificationService inner, Func<Guid?> failFor)
        {
            _inner = inner;
            _failFor = failFor;
        }

        public bool IsConfigured => _inner.IsConfigured;

        public string GetPublicKey() => _inner.GetPublicKey();

        public Task<int> SendToUserAsync(Guid userId, string payload, CancellationToken cancellationToken = default) =>
            SendToUserAsync(userId, _ => payload, cancellationToken);

        public Task<int> SendToUserAsync(Guid userId, Func<string, string> payloadForLanguage, CancellationToken cancellationToken = default) =>
            userId == _failFor() ? throw new InvalidOperationException("boom") : _inner.SendToUserAsync(userId, payloadForLanguage, cancellationToken);

        public Task SendTestNotificationAsync(Guid userId, CancellationToken cancellationToken = default) =>
            _inner.SendTestNotificationAsync(userId, cancellationToken);
    }

    private sealed class World : IDisposable
    {
        private readonly DbContextOptions<ApplicationDbContext> _options =
            new DbContextOptionsBuilder<ApplicationDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options;
        private readonly bool _vapid;

        public RivalContext Db { get; }
        public TestClock Clock { get; } = new();
        public FakePushClient Client { get; } = new();
        public Guid? FailForUser { get; set; }
        public Action? RivalClaimBeforeSave { get; set; }

        public World(DateTimeOffset now, bool vapid = true)
        {
            _vapid = vapid;
            Clock.Now = now;
            Db = new RivalContext(_options);
        }

        public User AddUser(bool logEnabled = false, bool debtEnabled = false, DateOnly? logSentOn = null,
            DateOnly? debtSentOn = null, TimeOnly? logTime = null)
        {
            var user = new User
            {
                Username = "u" + Guid.NewGuid().ToString("N")[..6],
                PasswordHash = "x",
                LogReminderEnabled = logEnabled,
                DebtReminderEnabled = debtEnabled,
                LogReminderLastSentOn = logSentOn,
                DebtReminderLastSentOn = debtSentOn,
            };
            if (logTime.HasValue) user.LogReminderTime = logTime.Value;
            // DebtReminderDay stays Sunday, 09:00; LogReminderTime stays 21:00 unless given.
            Db.Users.Add(user);
            Db.Wallets.Add(new Wallet { UserId = user.Id, Name = "w" });
            Db.SaveChanges();
            return user;
        }

        public void AddDevice(User user, string endpoint, string language = "vi")
        {
            Db.PushSubscriptions.Add(new Domain.Entities.PushSubscription
            {
                UserId = user.Id, Endpoint = endpoint, P256dh = "p", Auth = "a", Language = language,
            });
            Db.SaveChanges();
        }

        public void AddPartner(User user, decimal balance, bool deleted = false, string name = "partner")
        {
            Db.DebtPartners.Add(new DebtPartner { UserId = user.Id, Name = name, Balance = balance, IsDeleted = deleted });
            Db.SaveChanges();
        }

        public void AddTransaction(User user, DateTime createdAtUtc)
        {
            var wallet = Db.Wallets.Single(x => x.UserId == user.Id);
            Db.Transactions.Add(new Transaction
            {
                WalletId = wallet.Id, Amount = -1m, TransactionDate = createdAtUtc, CreatedAt = createdAtUtc,
            });
            Db.SaveChanges();
        }

        public User Reload(User user)
        {
            using var db = new ApplicationDbContext(_options);
            return db.Users.AsNoTracking().Single(x => x.Id == user.Id);
        }

        public string Language(string endpoint)
        {
            using var db = new ApplicationDbContext(_options);
            return db.PushSubscriptions.AsNoTracking().Single(x => x.Endpoint == endpoint).Language;
        }

        public void SetLogSentOn(User user, DateOnly day)
        {
            using var db = new ApplicationDbContext(_options);
            db.Users.Single(x => x.Id == user.Id).LogReminderLastSentOn = day;
            db.SaveChanges();
        }

        /// <summary>newInstance = a fresh context, push service and ReminderService, like a restart or a second API.</summary>
        public Task Run(bool newInstance = false, CancellationToken token = default)
        {
            var db = newInstance ? new RivalContext(_options) : Db;
            db.BeforeSave = RivalClaimBeforeSave;
            var config = new ConfigurationBuilder().AddInMemoryCollection(_vapid
                ? new Dictionary<string, string?> { ["Vapid:PublicKey"] = Vapid.PublicKey, ["Vapid:PrivateKey"] = Vapid.PrivateKey }
                : new Dictionary<string, string?>()).Build();
            var push = new FailingPush(
                new PushNotificationService(db, config, Client, NullLogger<PushNotificationService>.Instance),
                () => FailForUser);
            return new ReminderService(db, push, Clock, NullLogger<ReminderService>.Instance).RunAsync(token);
        }

        public void Dispose() => Db.Dispose();
    }
}
