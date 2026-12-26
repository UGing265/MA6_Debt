using MediatR;

namespace Application.Features.SpendingGroups.GetSpendingGroups
{
    public class GetSpendingGroupsQuery : IRequest<SpendingGroupsDto>
    {
        public Guid UserId { get; set; }
    }
}
