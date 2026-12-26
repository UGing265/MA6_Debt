using API.Auth;
using API.Middleware;
using Application.Common;
using Application.Features.Admin.GetAdminActivity;
using Application.Features.Admin.GetAdminUsers;
using Application.Features.Admin.LockUser;
using Application.Features.Admin.UnlockUser;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers;

/// <summary>Who uses the app and when. Never returns money, notes, wallet names or partner names.</summary>
[ApiController]
[Authorize(Policy = AuthPolicies.Admin)]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminController(IMediator mediator)
    {
        _mediator = mediator;
    }

    /// <param name="search">Name or email. Ignores case and Vietnamese accents.</param>
    /// <param name="status">online, today, idle, signedOut or locked. Empty means all.</param>
    [HttpGet("users")]
    [ProducesResponseType(typeof(AdminUsersDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<AdminUsersDto>> GetUsers([FromQuery] string? search, [FromQuery] string? status)
    {
        return Ok(await _mediator.Send(new GetAdminUsersQuery { UserId = GetCurrentUserId(), Search = search, Status = status }));
    }

    /// <param name="search">User name or email. Ignores case and Vietnamese accents.</param>
    /// <param name="type">login, logout, write, view, locked or unlocked.</param>
    /// <param name="userId">Only this user.</param>
    /// <param name="before">Cursor: only rows older than this time.</param>
    /// <param name="take">Page size, 1 to 100. Default 50.</param>
    [HttpGet("activity")]
    [ProducesResponseType(typeof(AdminActivityDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<AdminActivityDto>> GetActivity(
        [FromQuery] string? search, [FromQuery] string? type, [FromQuery] Guid? userId,
        [FromQuery] DateTime? before, [FromQuery] int take = 50)
    {
        return Ok(await _mediator.Send(new GetAdminActivityQuery
        {
            UserId = GetCurrentUserId(), Search = search, Type = type, FilterUserId = userId, Before = before, Take = take
        }));
    }

    /// <summary>Locks the account: revokes every refresh token, blocks login and refresh, refuses live access tokens, stops reminders. An admin cannot be locked.</summary>
    [HttpPost("users/{id:guid}/lock")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Lock(Guid id)
    {
        await _mediator.Send(new LockUserCommand { AdminId = GetCurrentUserId(), TargetId = id, Device = Device() });
        return NoContent();
    }

    [HttpPost("users/{id:guid}/unlock")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Unlock(Guid id)
    {
        await _mediator.Send(new UnlockUserCommand { AdminId = GetCurrentUserId(), TargetId = id, Device = Device() });
        return NoContent();
    }

    private string Device() => ClientDevice.FromUserAgent(Request.Headers.UserAgent.ToString());

    private Guid GetCurrentUserId()
    {
        var value = User.FindFirstValue(JwtRegisteredClaimNames.Sub);
        if (!Guid.TryParse(value, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user token.");
        }

        return userId;
    }
}
