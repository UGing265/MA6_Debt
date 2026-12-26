using MediatR;

namespace Application.Features.Transactions.GetSpendingByGroup
{
    public class GetSpendingByGroupQuery : IRequest<SpendingByGroupDto>
    {
        public Guid UserId { get; set; }

        /// <summary>YYYY-MM in UTC+7. Empty means the current month.</summary>
        public string? Month { get; set; }
    }

    public class SpendingByGroupDto
    {
        public decimal Total { get; set; }
        public decimal AdjustmentTotal { get; set; }
        public decimal UngroupedTotal { get; set; }
        public List<BigGroupTotalDto> BigGroups { get; set; } = new();
    }

    public class BigGroupTotalDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public int Color { get; set; }
        public decimal Total { get; set; }
        public List<GroupTotalDto> Groups { get; set; } = new();
    }

    public class GroupTotalDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public decimal Total { get; set; }
    }
}
