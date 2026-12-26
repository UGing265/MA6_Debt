using FluentValidation;

namespace Application.Features.Presence.UpdatePresence
{
    public class UpdatePresenceValidator : AbstractValidator<UpdatePresenceCommand>
    {
        public UpdatePresenceValidator()
        {
            RuleFor(x => x.Page).Must(p => UpdatePresenceCommand.Pages.Contains(p)).WithMessage("Unknown page");
        }
    }
}
