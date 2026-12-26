using API.Auth;
using Application.Common;
using Application.Common.Interfaces;
using Application.Common.Security;
using Domain.Entities;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Middleware;

/// <summary>
/// Runs after authentication. Refuses a locked user with 401 even when the access token is still valid,
/// keeps last seen fresh (at most one write a minute) and logs one "write" feed row per successful change.
/// </summary>
public class ActiveUserMiddleware
{
    private static readonly string[] SilentPrefixes = { "/api/auth", "/api/presence", "/api/admin" };

    private readonly RequestDelegate _next;

    public ActiveUserMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IApplicationDbContext db)
    {
        if (!Guid.TryParse(context.User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId))
        {
            await _next(context);
            return;
        }

        var device = ClientDevice.FromUserAgent(context.Request.Headers.UserAgent.ToString());
        var (status, isAdmin) = await db.CheckAsync(userId, device, DateTime.UtcNow, context.RequestAborted);
        if (status != SessionStatus.Active)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new ValidationErrorResponse
            {
                Type = "https://tools.ietf.org/html/rfc7231#section-3.1",
                Title = "Unauthorized",
                Status = StatusCodes.Status401Unauthorized,
                Errors = new Dictionary<string, string[]>
                {
                    { "Unauthorized", new[] { status == SessionStatus.Locked ? UserSessionGuard.LockedMessage : "Invalid user token." } }
                }
            }, context.RequestAborted);
            return;
        }

        context.Items[ActiveUserKeys.IsAdmin] = isAdmin;
        await _next(context);

        if (IsLoggedWrite(context))
        {
            db.LogActivity(userId, ActivityType.Write, device);
            await db.SaveChangesAsync(context.RequestAborted);
        }
    }

    private static bool IsLoggedWrite(HttpContext context) =>
        (HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method)
            || HttpMethods.IsPatch(context.Request.Method) || HttpMethods.IsDelete(context.Request.Method))
        && context.Response.StatusCode is >= 200 and < 300
        && !SilentPrefixes.Any(p => context.Request.Path.StartsWithSegments(p, StringComparison.OrdinalIgnoreCase));
}
