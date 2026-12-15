using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Features.Reminders;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Users.UpdateReminderSettings
{
    public class UpdateReminderSettingsCommandHandler : IRequestHandler<UpdateReminderSettingsCommand>
    {
        private readonly IApplicationDbContext _context;

        public UpdateReminderSettingsCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task Handle(UpdateReminderSettingsCommand request, CancellationToken cancellationToken)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

            if (user == null)
            {
                throw new NotFoundException("User", request.UserId);
            }

            ReminderTime.TryParse(request.LogReminderTime, out var logTime);
            ReminderTime.TryParse(request.DebtReminderTime, out var debtTime);

            // LastSentOn is intentionally untouched: changing a setting must not allow a second send on the same day.
            user.LogReminderEnabled = request.LogReminderEnabled;
            user.LogReminderTime = logTime;
            user.DebtReminderEnabled = request.DebtReminderEnabled;
            user.DebtReminderDay = request.DebtReminderDay;
            user.DebtReminderTime = debtTime;

            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
