using FluentValidation;

namespace Application.Features.SpendingGroups.UpdateSpendingGroup
{
    public class UpdateSpendingGroupValidator : AbstractValidator<UpdateSpendingGroupCommand>
    {
        public UpdateSpendingGroupValidator()
        {
            RuleFor(x => x.Name).ValidName();
            RuleFor(x => x.Icon).ValidIcon();
            RuleFor(x => x.BigGroupId).NotEmpty();
        }
    }
}
