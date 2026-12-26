using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.SpendingGroups.CreateSpendingGroup
{
    public class CreateSpendingGroupCommand : IRequest<GroupDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public Guid BigGroupId { get; set; }
    }
}
