using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Security;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Presence.UpdatePresence
{
    public class UpdatePresenceCommandHandler : IRequestHandler<UpdatePresenceCommand, Unit>
    {
        private readonly IApplicationDbContext _context;

        public UpdatePresenceCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Unit> Handle(UpdatePresenceCommand request, CancellationToken cancellationToken)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken)
                ?? throw new NotFoundException("User", request.UserId);

            // A view row is written on a page change only, never on a heartbeat.
            if (user.LastSeenPage != request.Page)
            {
                _context.LogActivity(user.Id, ActivityType.View, request.Device, request.Page);
            }

            user.LastSeenAt = DateTime.UtcNow;
            user.LastSeenPage = request.Page;
            user.LastSeenDevice = request.Device;
            await _context.SaveLastSeenAsync(cancellationToken);
            return Unit.Value;
        }
    }
}
