using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Features.Reminders;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Users.GetReminderSettings
{
    public class GetReminderSettingsQueryHandler : IRequestHandler<GetReminderSettingsQuery, ReminderSettingsDto>
    {
        private readonly IApplicationDbContext _context;

        public GetReminderSettingsQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<ReminderSettingsDto> Handle(GetReminderSettingsQuery request, CancellationToken cancellationToken)
        {
            var user = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

            if (user == null)
            {
                throw new NotFoundException("User", request.UserId);
            }

            return new ReminderSettingsDto
            {
                LogReminderEnabled = user.LogReminderEnabled,
                LogReminderTime = ReminderTime.Format(user.LogReminderTime),
                DebtReminderEnabled = user.DebtReminderEnabled,
                DebtReminderDay = user.DebtReminderDay,
                DebtReminderTime = ReminderTime.Format(user.DebtReminderTime)
            };
        }
    }
}
