using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.Transactions.SetBalanceAdjustment
{
    /// <summary>Marks a transaction as a balance adjustment (or not). Never moves a wallet or partner balance, so a locked month is fine.</summary>
    public class SetBalanceAdjustmentCommand : IRequest<TransactionDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public Guid Id { get; set; }
        public bool IsBalanceAdjustment { get; set; }
    }
}
