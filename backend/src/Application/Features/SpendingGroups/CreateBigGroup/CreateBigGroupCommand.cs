using System.Text.Json.Serialization;
using MediatR;

namespace Application.Features.SpendingGroups.CreateBigGroup
{
    public class CreateBigGroupCommand : IRequest<BigGroupDto>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int Color { get; set; }
        public bool CountsTowardDailyLimit { get; set; } = true;
    }
}
