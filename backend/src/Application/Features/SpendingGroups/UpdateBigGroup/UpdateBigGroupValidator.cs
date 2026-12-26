using FluentValidation;

namespace Application.Features.SpendingGroups.UpdateBigGroup
{
    public class UpdateBigGroupValidator : AbstractValidator<UpdateBigGroupCommand>
    {
        public UpdateBigGroupValidator()
        {
            RuleFor(x => x.Name).ValidName();
            RuleFor(x => x.Color).ValidColor();
        }
    }
}
