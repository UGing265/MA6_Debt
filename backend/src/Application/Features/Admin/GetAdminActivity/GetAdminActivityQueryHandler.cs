using Application.Common.Interfaces;
using Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Admin.GetAdminActivity
{
    public class GetAdminActivityQueryHandler : IRequestHandler<GetAdminActivityQuery, AdminActivityDto>
    {
        private const int MaxTake = 100;

        private readonly IApplicationDbContext _context;

        public GetAdminActivityQueryHandler(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<AdminActivityDto> Handle(GetAdminActivityQuery request, CancellationToken cancellationToken)
        {
            await AdminAccess.EnsureAdminAsync(_context, request.UserId, cancellationToken);

            var take = Math.Clamp(request.Take, 1, MaxTake);
            var query = _context.ActivityLogs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.Type))
            {
                if (!Enum.TryParse<ActivityType>(request.Type, true, out var type))
                {
                    throw new InvalidOperationException("Unknown activity type.");
                }

                query = query.Where(l => l.Type == type);
            }

            if (request.FilterUserId.HasValue)
            {
                query = query.Where(l => l.UserId == request.FilterUserId.Value);
            }

            if (request.Before.HasValue)
            {
                var before = request.Before.Value.ToUniversalTime();
                query = query.Where(l => l.CreatedAt < before);
            }

            var users = await _context.Users.AsNoTracking()
                .Select(u => new { u.Id, u.Name, u.Username, u.Email })
                .ToListAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var ids = users
                    .Where(u => AdminAccess.Matches(request.Search, u.Name, u.Email, u.Username))
                    .Select(u => u.Id)
                    .ToList();
                query = query.Where(l => ids.Contains(l.UserId));
            }

            var rows = await query
                .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
                .Take(take + 1)
                .ToListAsync(cancellationToken);

            var names = users.ToDictionary(u => u.Id, u => string.IsNullOrWhiteSpace(u.Name) ? u.Username : u.Name!);
            return new AdminActivityDto
            {
                HasMore = rows.Count > take,
                Items = rows.Take(take).Select(l => new AdminActivityItemDto
                {
                    Id = l.Id,
                    UserId = l.UserId,
                    UserName = names.GetValueOrDefault(l.UserId, string.Empty),
                    Type = l.Type.ToString().ToLowerInvariant(),
                    Page = l.Page,
                    Device = l.Device,
                    CreatedAt = l.CreatedAt,
                }).ToList(),
            };
        }
    }
}
