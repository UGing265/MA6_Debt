using API.Contracts.Presence;
using API.Middleware;
using Application.Common;
using Application.Features.Presence.UpdatePresence;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class PresenceController : ControllerBase
{
    private readonly IMediator _mediator;

    public PresenceController(IMediator mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Heartbeat: the page the user is on. Sent every 60 seconds while the tab is visible and on page change.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Post([FromBody] PresenceRequest request)
    {
        if (!Guid.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user token.");
        }

        await _mediator.Send(new UpdatePresenceCommand
        {
            UserId = userId,
            Device = ClientDevice.FromUserAgent(Request.Headers.UserAgent.ToString()),
            Page = request.Page
        });
        return NoContent();
    }
}
