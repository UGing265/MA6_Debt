using Application.Features.Reminders;
using FluentValidation;

namespace Application.Features.Users.UpdateReminderSettings
{
    public class UpdateReminderSettingsValidator : AbstractValidator<UpdateReminderSettingsCommand>
    {
        public UpdateReminderSettingsValidator()
        {
            RuleFor(x => x.UserId).NotEmpty();

            RuleFor(x => x.LogReminderTime)
                .Must(value => ReminderTime.TryParse(value, out _))
                .WithMessage("LogReminderTime must be a time in HH:mm format");

            RuleFor(x => x.DebtReminderTime)
                .Must(value => ReminderTime.TryParse(value, out _))
                .WithMessage("DebtReminderTime must be a time in HH:mm format");

            RuleFor(x => x.DebtReminderDay)
                .IsInEnum().WithMessage("DebtReminderDay must be a weekday from 0 (Sunday) to 6 (Saturday)");
        }
    }
}
