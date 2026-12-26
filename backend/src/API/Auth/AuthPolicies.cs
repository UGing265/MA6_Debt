using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;

namespace API.Auth;

/// <summary>
/// Admin accounts run the admin area and own no money data. Both policies read the flag that
/// <see cref="Middleware.ActiveUserMiddleware"/> just loaded from the database for this request.
/// </summary>
public static class AuthPolicies
{
    public const string Admin = "Admin";
    public const string Member = "Member";

    public static void Register(AuthorizationOptions options)
    {
        options.AddPolicy(Admin, p => p.RequireAuthenticatedUser().RequireAssertion(c => IsAdmin(c) == true));
        options.AddPolicy(Member, p => p.RequireAuthenticatedUser().RequireAssertion(c => IsAdmin(c) == false));
    }

    private static bool? IsAdmin(AuthorizationHandlerContext context) =>
        (context.Resource as HttpContext)?.Items[ActiveUserKeys.IsAdmin] as bool?;
}

public static class ActiveUserKeys
{
    public const string IsAdmin = "ma6.isAdmin";
}
