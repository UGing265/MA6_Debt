using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.SpendingGroups.UpdateSpendingGroup
{
    public class UpdateSpendingGroupCommand : IRequest<GroupDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public Guid BigGroupId { get; set; }
        public bool IsArchived { get; set; }
    }
}
