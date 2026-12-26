using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Application.Common.Security;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Admin.LockUser
{
    public class LockUserCommandHandler : IRequestHandler<LockUserCommand>
    {
        private readonly IApplicationDbContext _context;

        public LockUserCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task Handle(LockUserCommand request, CancellationToken cancellationToken)
        {
            await AdminAccess.EnsureAdminAsync(_context, request.AdminId, cancellationToken);

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.TargetId, cancellationToken)
                ?? throw new NotFoundException("User", request.TargetId);

            if (user.IsAdmin)
            {
                throw new InvalidOperationException("An admin account cannot be locked.");
            }

            if (user.LockedAt is not null)
            {
                return;
            }

            user.LockedAt = DateTime.UtcNow;
            await _context.RevokeAllRefreshTokensAsync(user.Id, cancellationToken);
            _context.LogActivity(user.Id, ActivityType.Locked, request.Device);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
