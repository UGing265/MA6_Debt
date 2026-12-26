namespace Application.Features.SpendingGroups
{
    public class SpendingGroupsDto
    {
        public List<BigGroupDto> BigGroups { get; set; } = new();
        public List<Guid> SuggestedGroupIds { get; set; } = new();
        public Guid? LastGroupId { get; set; }
    }

    public class BigGroupDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public int Color { get; set; }
        public bool CountsTowardDailyLimit { get; set; }
        public bool IsArchived { get; set; }
        public List<GroupDto> Groups { get; set; } = new();
    }

    public class GroupDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public bool IsArchived { get; set; }
    }
}
