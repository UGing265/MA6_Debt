using Application.Common.Exceptions;
using Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups.UpdateBigGroup
{
    public class UpdateBigGroupCommandHandler : IRequestHandler<UpdateBigGroupCommand, BigGroupDto>
    {
        private readonly IApplicationDbContext _context;

        public UpdateBigGroupCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<BigGroupDto> Handle(UpdateBigGroupCommand request, CancellationToken cancellationToken)
        {
            var big = await _context.SpendingBigGroups
                .Include(b => b.Groups)
                .FirstOrDefaultAsync(b => b.Id == request.Id && b.UserId == request.UserId, cancellationToken)
                ?? throw new NotFoundException("SpendingBigGroup", request.Id);

            var name = request.Name.Trim();
            await SpendingGroupRules.RequireFreeNameAsync(_context, request.UserId, name, big.Id, null, true, cancellationToken);

            big.Name = name;
            big.Color = request.Color;
            big.CountsTowardDailyLimit = request.CountsTowardDailyLimit;
            big.IsArchived = request.IsArchived;
            await _context.SaveChangesAsync(cancellationToken);

            return new BigGroupDto
            {
                Id = big.Id, Name = big.Name, Color = big.Color, CountsTowardDailyLimit = big.CountsTowardDailyLimit,
                IsArchived = big.IsArchived,
                Groups = big.Groups.OrderBy(g => g.SortOrder)
                    .Select(g => new GroupDto { Id = g.Id, Name = g.Name, Icon = g.Icon, IsArchived = g.IsArchived }).ToList(),
            };
        }
    }
}
