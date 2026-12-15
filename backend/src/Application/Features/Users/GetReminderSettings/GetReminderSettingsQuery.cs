using MediatR;

namespace Application.Features.Users.GetReminderSettings
{
    public class GetReminderSettingsQuery : IRequest<ReminderSettingsDto>
    {
        public Guid UserId { get; set; }
    }

    /// <summary>Reminder settings of the current user. Times are "HH:mm" in UTC+7; day is 0 (Sunday) to 6.</summary>
    public class ReminderSettingsDto
    {
        public bool LogReminderEnabled { get; set; }
        public string LogReminderTime { get; set; } = string.Empty;
        public bool DebtReminderEnabled { get; set; }
        public DayOfWeek DebtReminderDay { get; set; }
        public string DebtReminderTime { get; set; } = string.Empty;
    }
}
