using MediatR;

namespace Application.Features.Users.UpdateReminderSettings
{
    /// <summary>Times are "HH:mm" in UTC+7. LastSentOn values are never accepted from clients.</summary>
    public class UpdateReminderSettingsCommand : IRequest
    {
        public Guid UserId { get; set; }
        public bool LogReminderEnabled { get; set; }
        public string LogReminderTime { get; set; } = string.Empty;
        public bool DebtReminderEnabled { get; set; }
        public DayOfWeek DebtReminderDay { get; set; }
        public string DebtReminderTime { get; set; } = string.Empty;
    }
}
