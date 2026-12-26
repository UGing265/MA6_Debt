using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.Wallets.AdjustBalance
{
    /// <summary>Sets the wallet to the balance the user really has. The server computes the difference.</summary>
    public class AdjustBalanceCommand : IRequest<AdjustBalanceResponse>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public Guid Id { get; set; }
        public decimal ActualBalance { get; set; }
    }

    public class AdjustBalanceResponse
    {
        public decimal PreviousBalance { get; set; }
        public decimal NewBalance { get; set; }
        public decimal Difference { get; set; }
    }
}
