using Application.Common.Interfaces;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.SpendingGroups.CreateBigGroup
{
    public class CreateBigGroupCommandHandler : IRequestHandler<CreateBigGroupCommand, BigGroupDto>
    {
        private readonly IApplicationDbContext _context;

        public CreateBigGroupCommandHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<BigGroupDto> Handle(CreateBigGroupCommand request, CancellationToken cancellationToken)
        {
            var name = request.Name.Trim();
            await SpendingGroupRules.RequireFreeNameAsync(_context, request.UserId, name, null, null, true, cancellationToken);

            var last = await _context.SpendingBigGroups
                .Where(b => b.UserId == request.UserId)
                .MaxAsync(b => (int?)b.SortOrder, cancellationToken);

            var big = new SpendingBigGroup
            {
                UserId = request.UserId,
                Name = name,
                Color = request.Color,
                CountsTowardDailyLimit = request.CountsTowardDailyLimit,
                SortOrder = (last ?? -1) + 1,
            };
            _context.SpendingBigGroups.Add(big);
            await _context.SaveChangesAsync(cancellationToken);

            return new BigGroupDto
            {
                Id = big.Id, Name = big.Name, Color = big.Color, CountsTowardDailyLimit = big.CountsTowardDailyLimit,
            };
        }
    }
}
