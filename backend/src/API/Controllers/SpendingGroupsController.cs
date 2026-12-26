using API.Auth;
using API.Middleware;
using Application.Features.SpendingGroups;
using Application.Features.SpendingGroups.CreateBigGroup;
using Application.Features.SpendingGroups.CreateSpendingGroup;
using Application.Features.SpendingGroups.GetSpendingGroups;
using Application.Features.SpendingGroups.UpdateBigGroup;
using Application.Features.SpendingGroups.UpdateSpendingGroup;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Authorize(Policy = AuthPolicies.Member)]
[Route("api/[controller]")]
public class SpendingGroupsController : ControllerBase
{
    private readonly IMediator _mediator;

    public SpendingGroupsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Big groups with their groups, the most used groups of the last 60 days (filled with defaults) and the last group used.
    /// The default groups are created on the first read.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(SpendingGroupsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SpendingGroupsDto>> GetAll()
    {
        return Ok(await _mediator.Send(new GetSpendingGroupsQuery { UserId = GetCurrentUserId() }));
    }

    [HttpPost("big")]
    [ProducesResponseType(typeof(BigGroupDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<BigGroupDto>> CreateBig([FromBody] CreateBigGroupCommand command)
    {
        command.UserId = GetCurrentUserId();
        var result = await _mediator.Send(command);
        return Created($"api/spendinggroups/big/{result.Id}", result);
    }

    [HttpPut("big/{id:guid}")]
    [ProducesResponseType(typeof(BigGroupDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<BigGroupDto>> UpdateBig(Guid id, [FromBody] UpdateBigGroupCommand command)
    {
        command.Id = id;
        command.UserId = GetCurrentUserId();
        return Ok(await _mediator.Send(command));
    }

    [HttpPost]
    [ProducesResponseType(typeof(GroupDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<GroupDto>> Create([FromBody] CreateSpendingGroupCommand command)
    {
        command.UserId = GetCurrentUserId();
        var result = await _mediator.Send(command);
        return Created($"api/spendinggroups/{result.Id}", result);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(GroupDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<GroupDto>> Update(Guid id, [FromBody] UpdateSpendingGroupCommand command)
    {
        command.Id = id;
        command.UserId = GetCurrentUserId();
        return Ok(await _mediator.Send(command));
    }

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
