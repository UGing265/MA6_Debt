using FluentValidation;

namespace Application.Features.SpendingGroups.CreateBigGroup
{
    public class CreateBigGroupValidator : AbstractValidator<CreateBigGroupCommand>
    {
        public CreateBigGroupValidator()
        {
            RuleFor(x => x.Name).ValidName();
            RuleFor(x => x.Color).ValidColor();
        }
    }
}
