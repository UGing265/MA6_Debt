using Application.Common.Security;
using Application.Features.Auth.ResetPassword;
using Application.Features.Users.ChangePassword;
using Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Application.Tests;

/// <summary>A new password must end every older session of that user, and only of that user.</summary>
public class PasswordChangeSessionTests
{
    private const string OldPassword = "OldPass1";
    private const string NewPassword = "NewPass1";
    private readonly PasswordHasher _hasher = new();

    [Fact]
    public async Task Reset_revokes_all_sessions_of_that_user_only()
    {
        using var world = CreateWorldWithSessions();
        world.Db.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = world.User.Id, Token = "reset", ExpiresAt = DateTime.UtcNow.AddMinutes(15)
        });
        await world.Db.SaveChangesAsync();

        var result = await new ResetPasswordCommandHandler(world.Db, _hasher)
            .Handle(new ResetPasswordCommand { Token = "reset", NewPassword = NewPassword }, CancellationToken.None);

        Assert.True(result.Success);
        AssertSessions(world, liveForUser: 0);
    }

    [Fact]
    public async Task Change_revokes_all_sessions_of_that_user_only()
    {
        using var world = CreateWorldWithSessions();

        await new ChangePasswordCommandHandler(world.Db, _hasher).Handle(new ChangePasswordCommand
        {
            UserId = world.User.Id, CurrentPassword = OldPassword, NewPassword = NewPassword
        }, CancellationToken.None);

        AssertSessions(world, liveForUser: 0);
    }

    [Fact]
    public async Task Wrong_current_password_keeps_sessions()
    {
        using var world = CreateWorldWithSessions();

        await Assert.ThrowsAsync<ValidationException>(() => new ChangePasswordCommandHandler(world.Db, _hasher).Handle(
            new ChangePasswordCommand { UserId = world.User.Id, CurrentPassword = "Wrong1", NewPassword = NewPassword },
            CancellationToken.None));

        AssertSessions(world, liveForUser: 2);
    }

    private LedgerWorld CreateWorldWithSessions()
    {
        var world = new LedgerWorld();
        world.User.PasswordHash = _hasher.HashPassword(OldPassword);
        world.Db.RefreshTokens.AddRange(
            Session(world.User, "phone"), Session(world.User, "laptop"), Session(world.Other, "other"));
        world.Db.SaveChanges();
        return world;
    }

    private static RefreshToken Session(User user, string hash) => new()
    {
        UserId = user.Id, TokenHash = hash, FamilyId = Guid.NewGuid(), ExpiresAt = DateTime.UtcNow.AddDays(7)
    };

    private static void AssertSessions(LedgerWorld world, int liveForUser)
    {
        var live = world.Db.RefreshTokens.AsNoTracking().Where(token => token.RevokedAt == null).ToList();
        Assert.Equal(liveForUser, live.Count(token => token.UserId == world.User.Id));
        Assert.Equal(1, live.Count(token => token.UserId == world.Other.Id));
    }
}