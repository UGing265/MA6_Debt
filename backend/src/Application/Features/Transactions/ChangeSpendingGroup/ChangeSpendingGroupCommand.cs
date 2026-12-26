using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.Transactions.ChangeSpendingGroup
{
    /// <summary>Sets or clears the spending group of one transaction. Never moves a wallet or partner balance, so a locked month is fine.</summary>
    public class ChangeSpendingGroupCommand : IRequest<TransactionDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public Guid Id { get; set; }
        public Guid? SpendingGroupId { get; set; }
    }
}
