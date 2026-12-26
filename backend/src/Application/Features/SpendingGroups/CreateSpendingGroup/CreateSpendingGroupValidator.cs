using FluentValidation;

namespace Application.Features.SpendingGroups.CreateSpendingGroup
{
    public class CreateSpendingGroupValidator : AbstractValidator<CreateSpendingGroupCommand>
    {
        public CreateSpendingGroupValidator()
        {
            RuleFor(x => x.Name).ValidName();
            RuleFor(x => x.Icon).ValidIcon();
            RuleFor(x => x.BigGroupId).NotEmpty();
        }
    }
}
