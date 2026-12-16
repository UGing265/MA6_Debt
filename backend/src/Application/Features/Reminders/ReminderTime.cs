using System.Globalization;

namespace Application.Features.Reminders
{
    /// <summary>The "HH:mm" wire format of reminder times.</summary>
    public static class ReminderTime
    {
        public static bool TryParse(string? value, out TimeOnly time) =>
            TimeOnly.TryParseExact(value, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out time);

        public static string Format(TimeOnly time) => time.ToString("HH:mm", CultureInfo.InvariantCulture);
    }
}
