using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Application.Common.Security;

public static class RefreshTokenRevocation
{
    /// <summary>
    /// Marks every live refresh token of the user as revoked. The caller saves the changes,
    /// so the new password and the revocation are stored together.
    /// Access tokens already issued stay valid until they expire.
    /// </summary>
    public static async Task RevokeAllRefreshTokensAsync(this IApplicationDbContext db, Guid userId, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var liveTokens = await db.RefreshTokens
            .Where(token => token.UserId == userId && token.RevokedAt == null)
            .ToListAsync(cancellationToken);

        foreach (var token in liveTokens)
        {
            token.RevokedAt = now;
        }
    }
}