using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Security;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Admin.UnlockUser
{
    public class UnlockUserCommandHandler : IRequestHandler<UnlockUserCommand>
    {
        private readonly IApplicationDbContext _context;

        public UnlockUserCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task Handle(UnlockUserCommand request, CancellationToken cancellationToken)
        {
            await AdminAccess.EnsureAdminAsync(_context, request.AdminId, cancellationToken);

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.TargetId, cancellationToken)
                ?? throw new NotFoundException("User", request.TargetId);

            if (user.LockedAt is null)
            {
                return;
            }

            user.LockedAt = null;
            _context.LogActivity(user.Id, ActivityType.Unlocked, request.Device);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
