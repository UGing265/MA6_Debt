using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups.CreateSpendingGroup
{
    public class CreateSpendingGroupCommandHandler : IRequestHandler<CreateSpendingGroupCommand, GroupDto>
    {
        private readonly IApplicationDbContext _context;

        public CreateSpendingGroupCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<GroupDto> Handle(CreateSpendingGroupCommand request, CancellationToken cancellationToken)
        {
            var big = await _context.SpendingBigGroups
                .AsNoTracking()
                .FirstOrDefaultAsync(b => b.Id == request.BigGroupId && b.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("SpendingBigGroup", request.BigGroupId);

            if (big.IsArchived)
            {
                throw new InvalidOperationException("This big group is archived.");
            }

            var name = request.Name.Trim();
            await SpendingGroupRules.RequireFreeNameAsync(_context, request.UserId, name, null, null, false, cancellationToken);

            var last = await _context.SpendingGroups
                .Where(g => g.UserId == request.UserId && g.BigGroupId == big.Id)
                .MaxAsync(g => (int?)g.SortOrder, cancellationToken);

            var group = new SpendingGroup
            {
                UserId = request.UserId, BigGroupId = big.Id, Name = name, Icon = request.Icon, SortOrder = (last ?? -1) + 1,
            };
            _context.SpendingGroups.Add(group);
            await _context.SaveChangesAsync(cancellationToken);

            return new GroupDto { Id = group.Id, Name = group.Name, Icon = group.Icon };
        }
    }
}
