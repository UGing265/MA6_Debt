using System.Text.Json;

namespace Application.Features.Reminders
{
    /// <summary>
    /// Reminder payloads. Text never contains partner names or amounts.
    /// Urls are routes of the frontend app.
    /// </summary>
    internal static class ReminderTexts
    {
        public static string Log(string language) => Build(
            type: "reminder.log",
            group: "reminder-log",
            tag: "reminder-log",
            url: "/quick-deduct",
            title: language == "en" ? "Log your spending" : "Nhắc ghi sổ",
            body: language == "en"
                ? "You have not logged anything today. Add a transaction so nothing slips."
                : "Hôm nay bạn chưa ghi giao dịch nào. Ghi nhanh để không bỏ sót nhé.");

        public static string Debt(string language) => Build(
            type: "reminder.debt",
            group: "reminder-debt",
            tag: "reminder-debt",
            url: "/partners",
            title: language == "en" ? "Debt check" : "Nhắc công nợ",
            body: language == "en"
                ? "You still have open balances. Open the app to review them."
                : "Bạn còn công nợ chưa tất toán. Mở ứng dụng để kiểm tra nhé.");

        private static string Build(string type, string group, string tag, string url, string title, string body) =>
            JsonSerializer.Serialize(new { type, group, title, body, tag, url });
    }
}
