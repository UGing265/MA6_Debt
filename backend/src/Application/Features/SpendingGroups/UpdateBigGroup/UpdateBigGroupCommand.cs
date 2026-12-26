using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.SpendingGroups.UpdateBigGroup
{
    public class UpdateBigGroupCommand : IRequest<BigGroupDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        [JsonIgnore]
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public int Color { get; set; }
        public bool CountsTowardDailyLimit { get; set; } = true;
        public bool IsArchived { get; set; }
    }
}
