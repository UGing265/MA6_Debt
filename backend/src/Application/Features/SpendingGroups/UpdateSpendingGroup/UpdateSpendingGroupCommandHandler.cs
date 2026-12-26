using Application.Common.Exceptions;
using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups.UpdateSpendingGroup
{
    public class UpdateSpendingGroupCommandHandler : IRequestHandler<UpdateSpendingGroupCommand, GroupDto>
    {
        private readonly IApplicationDbContext _context;

        public UpdateSpendingGroupCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<GroupDto> Handle(UpdateSpendingGroupCommand request, CancellationToken cancellationToken)
        {
            var group = await _context.SpendingGroups
                .FirstOrDefaultAsync(g => g.Id == request.Id && g.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("SpendingGroup", request.Id);

            var big = await _context.SpendingBigGroups
                .AsNoTracking()
                .FirstOrDefaultAsync(b => b.Id == request.BigGroupId && b.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("SpendingBigGroup", request.BigGroupId);

            // Staying in an archived big group is fine (rename, archive). Moving into one is not.
            if (big.IsArchived && big.Id != group.BigGroupId)
            {
                throw new InvalidOperationException("This big group is archived.");
            }

            var name = request.Name.Trim();
            await SpendingGroupRules.RequireFreeNameAsync(_context, request.UserId, name, null, group.Id, false, cancellationToken);

            group.Name = name;
            group.Icon = request.Icon;
            group.BigGroupId = big.Id;
            group.IsArchived = request.IsArchived;
            await _context.SaveChangesAsync(cancellationToken);

            return new GroupDto { Id = group.Id, Name = group.Name, Icon = group.Icon, IsArchived = group.IsArchived };
        }
    }
}
