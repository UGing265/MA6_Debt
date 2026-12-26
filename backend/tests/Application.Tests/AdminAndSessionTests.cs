using System.Text.Json;
using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Security;
using Application.Features.Admin;
using Application.Features.Admin.GetAdminActivity;
using Application.Features.Admin.GetAdminUsers;
using Application.Features.Admin.LockUser;
using Application.Features.Admin.UnlockUser;
using Application.Features.Auth.Login;
using Application.Features.Auth.Refresh;
using Application.Features.Presence.UpdatePresence;
using Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Application.Tests;

public class AdminAndSessionTests
{
    private sealed class FakeTokens : ITokenGenerator
    {
        public string GenerateAccessToken(User user) => "access";
        public string GenerateRefreshToken() => Guid.NewGuid().ToString("N");
        public string HashRefreshToken(string token) => "h:" + token;
        public string GenerateToken(User user) => "t";
    }

    private static LedgerWorld World(out User admin)
    {
        var w = new LedgerWorld();
        admin = new User { Username = "root", PasswordHash = "x", IsAdmin = true };
        w.Db.Users.Add(admin);
        w.Db.SaveChanges();
        return w;
    }

    private static Task Lock(LedgerWorld w, Guid admin, Guid target) =>
        new LockUserCommandHandler(w.Db).Handle(new LockUserCommand { AdminId = admin, TargetId = target }, CancellationToken.None);

    [Fact]
    public async Task Locked_user_cannot_log_in_but_a_wrong_password_does_not_reveal_the_lock()
    {
        using var w = World(out var admin);
        var hasher = new PasswordHasher();
        w.User.PasswordHash = hasher.HashPassword("Pass1234");
        await w.Db.SaveChangesAsync();
        await Lock(w, admin.Id, w.User.Id);
        var handler = new LoginCommandHandler(w.Db, hasher, new FakeTokens(), new ConfigurationBuilder().Build());

        var locked = await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            handler.Handle(new LoginCommand { Username = "u1", Password = "Pass1234" }, CancellationToken.None));
        var wrong = await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            handler.Handle(new LoginCommand { Username = "u1", Password = "nope" }, CancellationToken.None));

        Assert.Equal(UserSessionGuard.LockedMessage, locked.Message);
        Assert.Equal("Invalid username or password", wrong.Message);
    }

    [Fact]
    public async Task Lock_revokes_refresh_tokens_and_refresh_is_refused_even_for_a_surviving_token()
    {
        using var w = World(out var admin);
        w.Db.RefreshTokens.Add(new RefreshToken { UserId = w.User.Id, TokenHash = "h:live", FamilyId = Guid.NewGuid(), ExpiresAt = DateTime.UtcNow.AddDays(7) });
        await w.Db.SaveChangesAsync();
        await Lock(w, admin.Id, w.User.Id);
        Assert.All(w.Db.RefreshTokens.AsNoTracking().Where(t => t.UserId == w.User.Id), t => Assert.NotNull(t.RevokedAt));

        // Even a token that is still usable gets nothing once the user is locked.
        w.Db.RefreshTokens.Add(new RefreshToken { UserId = w.User.Id, TokenHash = "h:survivor", FamilyId = Guid.NewGuid(), ExpiresAt = DateTime.UtcNow.AddDays(7) });
        await w.Db.SaveChangesAsync();
        var res = await new RefreshCommandHandler(w.Db, new FakeTokens(), new ConfigurationBuilder().Build())
            .Handle(new RefreshCommand { RefreshToken = "survivor" }, CancellationToken.None);

        Assert.False(res.IsAuthorized);
    }

    [Fact]
    public async Task Live_access_token_of_a_locked_user_is_refused_and_unlock_restores_it()
    {
        using var w = World(out var admin);
        var now = DateTime.UtcNow;
        Assert.Equal(SessionStatus.Active, (await w.Db.CheckAsync(w.User.Id, "mobile", now, default)).Status);

        await Lock(w, admin.Id, w.User.Id);
        Assert.Equal(SessionStatus.Locked, (await w.Db.CheckAsync(w.User.Id, "mobile", now, default)).Status);

        await new UnlockUserCommandHandler(w.Db).Handle(new UnlockUserCommand { AdminId = admin.Id, TargetId = w.User.Id }, default);
        Assert.Equal(SessionStatus.Active, (await w.Db.CheckAsync(w.User.Id, "mobile", now, default)).Status);
        Assert.Equal(SessionStatus.Missing, (await w.Db.CheckAsync(Guid.NewGuid(), "mobile", now, default)).Status);
    }

    [Fact]
    public async Task Last_seen_is_written_at_most_once_a_minute()
    {
        using var w = World(out _);
        var t0 = DateTime.UtcNow;
        await w.Db.CheckAsync(w.User.Id, "mobile", t0, default);
        await w.Db.CheckAsync(w.User.Id, "desktop", t0.AddSeconds(30), default);
        var user = await w.Db.Users.AsNoTracking().SingleAsync(u => u.Id == w.User.Id);
        Assert.Equal(t0, user.LastSeenAt);
        Assert.Equal("mobile", user.LastSeenDevice);

        await w.Db.CheckAsync(w.User.Id, "desktop", t0.AddSeconds(61), default);
        Assert.Equal("desktop", (await w.Db.Users.AsNoTracking().SingleAsync(u => u.Id == w.User.Id)).LastSeenDevice);
    }

    [Fact]
    public async Task Admin_cannot_be_locked_and_normal_user_is_refused_on_every_admin_endpoint()
    {
        using var w = World(out var admin);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Lock(w, admin.Id, admin.Id));

        await Assert.ThrowsAsync<ForbiddenException>(() => new GetAdminUsersQueryHandler(w.Db).Handle(new GetAdminUsersQuery { UserId = w.User.Id }, default));
        await Assert.ThrowsAsync<ForbiddenException>(() => new GetAdminActivityQueryHandler(w.Db).Handle(new GetAdminActivityQuery { UserId = w.User.Id }, default));
        await Assert.ThrowsAsync<ForbiddenException>(() => Lock(w, w.User.Id, w.Other.Id));
        await Assert.ThrowsAsync<ForbiddenException>(() => new UnlockUserCommandHandler(w.Db).Handle(new UnlockUserCommand { AdminId = w.User.Id, TargetId = w.Other.Id }, default));
    }

    [Fact]
    public async Task Admin_json_has_no_money_fields_and_status_follows_the_rules()
    {
        using var w = World(out var admin);
        w.Wallet.Name = "SecretWalletName";
        w.Partner.Name = "SecretPartnerName";
        w.Db.Transactions.Add(new Transaction { WalletId = w.Wallet.Id, Amount = -123456m, Note = "SecretNote", TransactionDate = DateTime.UtcNow });
        var now = DateTime.UtcNow;
        w.User.LastSeenAt = now;
        w.Other.LastSeenAt = now.AddHours(-1);
        w.Db.RefreshTokens.Add(new RefreshToken { UserId = w.User.Id, TokenHash = "y", FamilyId = Guid.NewGuid(), ExpiresAt = now.AddDays(1) });
        w.Db.RefreshTokens.Add(new RefreshToken { UserId = w.Other.Id, TokenHash = "x", FamilyId = Guid.NewGuid(), ExpiresAt = now.AddDays(1) });
        await w.Db.SaveChangesAsync();
        await new UpdatePresenceCommandHandler(w.Db).Handle(new UpdatePresenceCommand { UserId = w.User.Id, Page = "wallets" }, default);

        var users = await new GetAdminUsersQueryHandler(w.Db).Handle(new GetAdminUsersQuery { UserId = admin.Id }, default);
        var activity = await new GetAdminActivityQueryHandler(w.Db).Handle(new GetAdminActivityQuery { UserId = admin.Id }, default);
        var json = JsonSerializer.Serialize(new { users, activity });

        foreach (var banned in new[] { "123456", "SecretNote", "SecretWalletName", "SecretPartnerName", "balance", "amount", "note" })
        {
            Assert.DoesNotContain(banned, json, StringComparison.OrdinalIgnoreCase);
        }

        Assert.Equal("online", users.Users.Single(u => u.Id == w.User.Id).Status);
        Assert.Equal("wallets", users.Users.Single(u => u.Id == w.User.Id).Page);
        Assert.Contains(activity.Items, i => i.Type == "view" && i.Page == "wallets");
        Assert.NotEqual("locked", users.Users.Single(u => u.Id == w.Other.Id).Status);
    }

    [Fact]
    public async Task No_usable_refresh_token_means_signed_out_even_when_just_seen_and_admins_are_left_out()
    {
        using var w = World(out var admin);
        w.User.LastSeenAt = DateTime.UtcNow;
        admin.LastSeenAt = DateTime.UtcNow;
        await w.Db.SaveChangesAsync();

        var dto = await new GetAdminUsersQueryHandler(w.Db).Handle(new GetAdminUsersQuery { UserId = admin.Id }, default);

        Assert.Equal("signedOut", dto.Users.Single(u => u.Id == w.User.Id).Status);
        Assert.DoesNotContain(dto.Users, u => u.Id == admin.Id);
        Assert.Equal(2, dto.Counts.All);
        Assert.Equal(2, dto.Counts.SignedOut);
    }

    [Fact]
    public async Task Presence_page_is_validated_by_the_mediatr_pipeline()
    {
        using var w = World(out _);
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddApplicationServices();
        services.AddSingleton<IApplicationDbContext>(w.Db);
        using var provider = services.BuildServiceProvider();
        var mediator = provider.GetRequiredService<IMediator>();

        await Assert.ThrowsAsync<ValidationException>(() =>
            mediator.Send(new UpdatePresenceCommand { UserId = w.User.Id, Page = "<x>" }));
        Assert.Null(w.Db.Users.Single(u => u.Id == w.User.Id).LastSeenPage);

        await mediator.Send(new UpdatePresenceCommand { UserId = w.User.Id, Page = "home" });
        Assert.Equal("home", w.Db.Users.Single(u => u.Id == w.User.Id).LastSeenPage);
    }

    [Fact]
    public async Task Search_ignores_case_and_accents_and_lock_is_logged()
    {
        using var w = World(out var admin);
        w.User.Name = "Nguyễn Đức";
        await w.Db.SaveChangesAsync();

        var hit = await new GetAdminUsersQueryHandler(w.Db).Handle(new GetAdminUsersQuery { UserId = admin.Id, Search = "NGUYEN duc" }, default);
        Assert.Equal(w.User.Id, hit.Users.Single().Id);

        await Lock(w, admin.Id, w.User.Id);
        var users = await new GetAdminUsersQueryHandler(w.Db).Handle(new GetAdminUsersQuery { UserId = admin.Id, Status = "locked" }, default);
        Assert.Equal(1, users.Counts.Locked);
        Assert.Equal(w.User.Id, users.Users.Single().Id);
        var log = await new GetAdminActivityQueryHandler(w.Db).Handle(new GetAdminActivityQuery { UserId = admin.Id, Type = "locked" }, default);
        Assert.Single(log.Items);
    }

    [Fact]
    public async Task Presence_writes_a_view_row_on_page_change_only()
    {
        using var w = World(out _);
        var handler = new UpdatePresenceCommandHandler(w.Db);
        await handler.Handle(new UpdatePresenceCommand { UserId = w.User.Id, Page = "home" }, default);
        await handler.Handle(new UpdatePresenceCommand { UserId = w.User.Id, Page = "home" }, default);
        await handler.Handle(new UpdatePresenceCommand { UserId = w.User.Id, Page = "history" }, default);
        Assert.Equal(2, w.Db.ActivityLogs.Count(l => l.Type == ActivityType.View));
    }

    [Fact]
    public async Task Cleanup_deletes_rows_older_than_30_days_only()
    {
        using var w = World(out _);
        var now = DateTime.UtcNow;
        w.Db.ActivityLogs.AddRange(
            new ActivityLog { UserId = w.User.Id, Type = ActivityType.Login, CreatedAt = now.AddDays(-31) },
            new ActivityLog { UserId = w.User.Id, Type = ActivityType.Login, CreatedAt = now.AddDays(-29) });
        await w.Db.SaveChangesAsync();

        var removed = await w.Db.DeleteOldAsync(now, default);

        Assert.Equal(1, removed);
        Assert.Single(w.Db.ActivityLogs);
    }
}
