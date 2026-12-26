using API.Contracts.Transactions;
using API.Middleware;
using Application.Common;
using Application.Features.Transactions;
using Application.Features.Transactions.CashAdjustment;
using Application.Features.Transactions.ChangeSpendingGroup;
using Application.Features.Transactions.GetSpendingByGroup;
using Application.Features.Transactions.SetBalanceAdjustment;
using Application.Features.Transactions.DeleteTransaction;
using Application.Features.Transactions.GetDailySpendingLimit;
using Application.Features.Transactions.GetMonthlyStats;
using Application.Features.Transactions.GetSpendingStats;
using Application.Features.Transactions.GetTransactionById;
using Application.Features.Transactions.GetTransactions;
using Application.Features.Transactions.QuickDeduct;
using Application.Features.Transactions.UpdateTransaction;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers
{
    /// <summary>
    /// Controller for transaction operations implementing US-03 Quick Deduct and US-04 Debt Notification.
    /// </summary>
    [ApiController]
    [Authorize(Policy = API.Auth.AuthPolicies.Member)]
    [Route("api/[controller]")]
    public class TransactionsController : ControllerBase
    {
        private readonly IMediator _mediator;

        public TransactionsController(IMediator mediator)
        {
            _mediator = mediator;
        }

        /// <summary>
        /// US-03: Create a quick deduct transaction with hybrid debt-tagging.
        /// Returns transaction details and US-04 debt notification.
        /// </summary>
        [HttpPost("quick-deduct")]
        [ProducesResponseType(typeof(QuickDeductResponse), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<QuickDeductResponse>> QuickDeduct([FromBody] QuickDeductRequest request)
        {
            var command = new QuickDeductCommand
            {
                UserId = GetCurrentUserId(),
                WalletId = request.WalletId,
                PartnerId = request.PartnerId,
                PayerMode = request.PayerMode,
                Total = request.Total,
                DebtAmount = request.DebtAmount,
                IsRepayment = request.IsRepayment,
                Note = request.Note,
                TransactionDate = request.TransactionDate,
                SpendingGroupId = request.SpendingGroupId
            };

            var result = await _mediator.Send(command);
            return CreatedAtAction(nameof(GetById), new { id = result.Transaction.Id }, result);
        }

        /// <summary>
        /// Create a cash adjustment transaction (add/subtract wallet balance).
        /// Personal-only flow: no partner, no debt, note required.
        /// </summary>
        [HttpPost("adjustment")]
        [ProducesResponseType(typeof(TransactionDto), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<TransactionDto>> CashAdjustment([FromBody] CashAdjustmentRequest request)
        {
            var command = new CreateCashAdjustmentCommand
            {
                UserId = GetCurrentUserId(),
                WalletId = request.WalletId,
                Direction = request.Direction,
                Amount = request.Amount,
                Note = request.Note,
                TransactionDate = request.TransactionDate,
                SpendingGroupId = request.SpendingGroupId
            };

            var result = await _mediator.Send(command);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }

        /// <summary>
        /// Get all transactions for the current user, optionally filtered by wallet, partner, and keyword search.
        /// Supports pagination.
        /// </summary>
        /// <param name="walletId">Optional wallet identifier. When provided, returns only transactions in that wallet.</param>
        /// <param name="partnerId">Optional partner identifier. When provided, returns only transactions involving this partner.</param>
        /// <param name="search">Optional keyword filter (case-insensitive) applied to transaction note and debt partner name.</param>
        /// <param name="page">Page number (1-based). Default is 1.</param>
        /// <param name="pageSize">Number of items per page. Default is 10, max is 100.</param>
        [HttpGet]
        [ProducesResponseType(typeof(PagedResult<TransactionDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<PagedResult<TransactionDto>>> GetAll(
            [FromQuery] Guid? walletId,
            [FromQuery] Guid? partnerId,
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var result = await _mediator.Send(new GetTransactionsQuery
            {
                UserId = GetCurrentUserId(),
                WalletId = walletId,
                PartnerId = partnerId,
                SearchTerm = search,
                Page = page,
                PageSize = pageSize
            });

            return Ok(result);
        }

        [HttpPut("{id:guid}")]
        [ProducesResponseType(typeof(TransactionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<TransactionDto>> Update(Guid id, [FromBody] UpdateTransactionRequest request)
        {
            var command = new UpdateTransactionCommand
            {
                Id = id,
                UserId = GetCurrentUserId(),
                PartnerId = request.PartnerId,
                PayerMode = request.PayerMode,
                Total = request.Total,
                DebtAmount = request.DebtAmount,
                Note = request.Note,
                TransactionDate = request.TransactionDate
            };

            var result = await _mediator.Send(command);
            return Ok(result);
        }

        /// <summary>
        /// Set or clear the spending group of a transaction. Allowed in a locked month: no balance changes.
        /// </summary>
        [HttpPut("{id:guid}/spending-group")]
        [ProducesResponseType(typeof(TransactionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<TransactionDto>> ChangeSpendingGroup(Guid id, [FromBody] ChangeSpendingGroupRequest request)
        {
            var result = await _mediator.Send(new ChangeSpendingGroupCommand
            {
                Id = id,
                UserId = GetCurrentUserId(),
                SpendingGroupId = request.SpendingGroupId
            });

            return Ok(result);
        }

        /// <summary>
        /// Mark a transaction as a balance adjustment, or clear the mark. Rejected for rows with a partner and for transfers.
        /// </summary>
        [HttpPut("{id:guid}/balance-adjustment")]
        [ProducesResponseType(typeof(TransactionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<TransactionDto>> SetBalanceAdjustment(Guid id, [FromBody] SetBalanceAdjustmentRequest request)
        {
            var result = await _mediator.Send(new SetBalanceAdjustmentCommand
            {
                Id = id,
                UserId = GetCurrentUserId(),
                IsBalanceAdjustment = request.IsBalanceAdjustment
            });

            return Ok(result);
        }

        [HttpDelete("{id:guid}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> Delete(Guid id)
        {
            await _mediator.Send(new DeleteTransactionCommand
            {
                UserId = GetCurrentUserId(),
                Id = id
            });

            return NoContent();
        }

        /// <summary>
        /// Get a specific transaction by ID.
        /// </summary>
        [HttpGet("{id:guid}")]
        [ProducesResponseType(typeof(TransactionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<TransactionDto>> GetById(Guid id)
        {
            var result = await _mediator.Send(new GetTransactionByIdQuery
            {
                Id = id,
                UserId = GetCurrentUserId()
            });

            return Ok(result);
        }

        /// <summary>
        /// Get monthly statistics for dashboard chart.
        /// </summary>
        [HttpGet("monthly-stats")]
        [ProducesResponseType(typeof(List<MonthlyStatsDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<List<MonthlyStatsDto>>> GetMonthlyStats([FromQuery] int months = 6)
        {
            var result = await _mediator.Send(new GetMonthlyStatsQuery
            {
                UserId = GetCurrentUserId(),
                Months = Math.Min(Math.Max(months, 1), 24)  // Clamp between 1-24 (this year and last year)
            });

            return Ok(result);
        }

        /// <summary>
        /// Get spending statistics for dashboard chart.
        /// </summary>
        [HttpGet("spending-stats")]
        [ProducesResponseType(typeof(List<SpendingStatsDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<List<SpendingStatsDto>>> GetSpendingStats(
            [FromQuery] string period = "day",
            [FromQuery] int limit = 30)
        {
            var result = await _mediator.Send(new GetSpendingStatsQuery
            {
                UserId = GetCurrentUserId(),
                Period = period,
                // Same caps as the chart's range picker: 90 days, 24 months, 12 quarters.
                Limit = Math.Clamp(limit, 1, period switch { "month" => 24, "quarter" => 12, _ => 90 })
            });

            return Ok(result);
        }

        /// <summary>
        /// Spending of one month (UTC+7) split by big group and group.
        /// </summary>
        /// <param name="month">Month as YYYY-MM. Defaults to the current month.</param>
        [HttpGet("spending-stats/by-group")]
        [ProducesResponseType(typeof(SpendingByGroupDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<SpendingByGroupDto>> GetSpendingByGroup([FromQuery] string? month)
        {
            var result = await _mediator.Send(new GetSpendingByGroupQuery
            {
                UserId = GetCurrentUserId(),
                Month = month
            });

            return Ok(result);
        }

        [HttpGet("daily-spending-limit")]
        [ProducesResponseType(typeof(DailySpendingLimitDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(typeof(ValidationErrorResponse), StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<DailySpendingLimitDto>> GetDailySpendingLimit()
        {
            var result = await _mediator.Send(new GetDailySpendingLimitQuery
            {
                UserId = GetCurrentUserId()
            });

            return Ok(result);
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
}
