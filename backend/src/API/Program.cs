using API.Auth;
using API.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Persistence;
using Persistence.Data;
using Application;
using Application.Common.Interfaces;
using System.Text;
using Scalar.AspNetCore;

namespace API
{
    public class Program
    {
        public static void Main(string[] args)
        {
            JsonWebTokenHandler.DefaultInboundClaimTypeMap.Clear();
            //DotNetEnv.Env.Load(); if not using docker
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            var configuredOrigins = builder.Configuration["Cors:Origins"];
            var allowedOrigins = configuredOrigins?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                ?? new[] { "http://localhost:3000" };
            var trustedOrigins = allowedOrigins
                .Select(origin => origin.TrimEnd('/'))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);
            var accessTokenCookieName = AuthCookieOptions.GetAccessTokenName(builder.Configuration);

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowReactApp",
                    policy => policy
                        .SetIsOriginAllowed(origin =>
                        {
                            // [DEV ONLY]: Môi trường Dev/Test trên di động cho phép origin rỗng. Khi Production tự động siết chặt (false).
                            if (string.IsNullOrWhiteSpace(origin))
                            {
                                return builder.Environment.IsDevelopment();
                            }

                            var clean = origin.TrimEnd('/');

                            // [GIỮ NGUYÊN - DÙNG CHO CẢ DEV VÀ PRODUCTION]: Kiểm tra domain chuẩn trong appsettings.json
                            var isTrustedDomain = trustedOrigins.Contains(clean);

                            // [DEV ONLY]: Dùng riêng khi test Cloudflare Tunnel (*.trycloudflare.com). Tự động tắt khi Deploy Production.
                            var isTunnelDomain = builder.Environment.IsDevelopment() && clean.EndsWith(".trycloudflare.com", StringComparison.OrdinalIgnoreCase);

                            return isTrustedDomain || isTunnelDomain;
                        })
                        .AllowAnyMethod()
                        .AllowAnyHeader()
                        .AllowCredentials());
            });

            builder.Services.AddControllers();
            builder.Services.AddAuthorization(AuthPolicies.Register);
            // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
            builder.Services.AddOpenApi();

            builder.Services.AddProblemDetails();
            builder.Services.AddExceptionHandler<API.Middleware.GlobalExceptionHandler>();

            builder.Services.AddPersistenceServices(builder.Configuration);

            // Add Application services (MediatR, validators, etc.)
            builder.Services.AddApplicationServices();
            builder.Services.AddHostedService<API.BackgroundServices.ReminderBackgroundService>();

            // Configure JWT Authentication
            var jwtSettings = builder.Configuration.GetSection("Jwt");
            var secret = jwtSettings["Secret"];
            var issuer = jwtSettings["Issuer"];
            var audience = jwtSettings["Audience"];

            if (string.IsNullOrEmpty(secret) || string.IsNullOrEmpty(issuer) || string.IsNullOrEmpty(audience))
            {
                throw new InvalidOperationException("JWT settings are not configured in appsettings.json");
            }

            var key = Encoding.UTF8.GetBytes(secret);

            builder.Services
                .AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
                })
                .AddJwtBearer(options =>
                {
                    options.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuerSigningKey = true,
                        IssuerSigningKey = new SymmetricSecurityKey(key),
                        ValidateIssuer = true,
                        ValidIssuer = issuer,
                        ValidateAudience = true,
                        ValidAudience = audience,
                        ValidateLifetime = true,
                        ClockSkew = TimeSpan.Zero
                    };
                    options.Events = new JwtBearerEvents
                    {
                        OnMessageReceived = context =>
                        {
                            var hasBearerHeader = context.Request.Headers.Authorization
                                .Any(value => value?.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) == true);

                            if (!hasBearerHeader && context.Request.Cookies.TryGetValue(accessTokenCookieName, out var accessToken))
                            {
                                context.Token = accessToken;
                            }

                            return Task.CompletedTask;
                        }
                    };
                });

            var app = builder.Build();

            // Apply pending migrations at startup in every environment, Production included.
            // Back up the Production database before deploying a version that adds migrations.
            using (var scope = app.Services.CreateScope())
            {
                var env = scope.ServiceProvider.GetRequiredService<IHostEnvironment>();
                var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
                var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

                logger.LogInformation("{Environment} environment - applying pending migrations", env.EnvironmentName);
                try
                {
                    dbContext.Database.Migrate();
                    logger.LogInformation("Database migrations applied successfully");
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Failed to apply database migrations");
                    throw;
                }

                if (env.IsDevelopment()
                    && DevelopmentTestAccount.EnsureCreated(dbContext, scope.ServiceProvider.GetRequiredService<IPasswordHasher>()))
                {
                    logger.LogInformation("Created the local test account {Username}", DevelopmentTestAccount.Username);
                }

                if (env.IsDevelopment()
                    && DevelopmentTestAccount.EnsureAdminCreated(dbContext, scope.ServiceProvider.GetRequiredService<IPasswordHasher>()))
                {
                    logger.LogInformation("Created the local admin account {Username}", DevelopmentTestAccount.AdminUsername);
                }

                if (AdminBootstrap.Apply(dbContext, builder.Configuration["Admin:Username"]))
                {
                    logger.LogInformation("Marked the configured account as admin");
                }
            }

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.MapOpenApi();
                app.MapScalarApiReference();
            }

            if (!app.Environment.IsDevelopment())
            {
                app.UseHsts();
            }

            app.UseHttpsRedirection();

            app.UseCors("AllowReactApp");

            app.Use(async (context, next) =>
            {
                if (HttpMethods.IsPost(context.Request.Method)
                    || HttpMethods.IsPut(context.Request.Method)
                    || HttpMethods.IsPatch(context.Request.Method)
                    || HttpMethods.IsDelete(context.Request.Method))
                {
                    var origin = context.Request.Headers.Origin.ToString();
                    var referer = context.Request.Headers.Referer.ToString();

                    if (!IsTrustedRequestOrigin(origin, referer, trustedOrigins, app.Environment.IsDevelopment()))
                    {
                        context.Response.StatusCode = StatusCodes.Status403Forbidden;
                        return;
                    }
                }

                await next();
            });


            app.UseExceptionHandler();

            app.UseAuthentication();
            app.UseMiddleware<ActiveUserMiddleware>();
            app.UseAuthorization();


            app.MapControllers();

            app.Run();
        }

        private static bool IsTrustedRequestOrigin(string origin, string referer, IReadOnlySet<string> trustedOrigins, bool isDevelopment)
        {
            // [DEV ONLY]: Nếu cả Origin và Referer đều trống (do browser di động ẩn), cho qua khi ở Dev.
            // [PRODUCTION]: Khi Deploy Production, yêu cầu request phải có Origin/Referer hợp lệ từ domain chính chủ.
            if (string.IsNullOrWhiteSpace(origin) && string.IsNullOrWhiteSpace(referer))
            {
                return isDevelopment;
            }

            if (!string.IsNullOrWhiteSpace(origin))
            {
                var clean = origin.TrimEnd('/');
                // [GIỮ NGUYÊN FOR PRODUCTION]: trustedOrigins.Contains(clean) kiểm tra theo appsettings.json.
                // [DEV ONLY]: isDevelopment && clean.EndsWith(".trycloudflare.com") dành riêng cho Dev Tunnel.
                return trustedOrigins.Contains(clean) || (isDevelopment && clean.EndsWith(".trycloudflare.com", StringComparison.OrdinalIgnoreCase));
            }

            if (Uri.TryCreate(referer, UriKind.Absolute, out var refererUri))
            {
                var cleanReferer = refererUri.GetLeftPart(UriPartial.Authority).TrimEnd('/');
                return trustedOrigins.Contains(cleanReferer) || (isDevelopment && refererUri.Host.EndsWith(".trycloudflare.com", StringComparison.OrdinalIgnoreCase));
            }

            return isDevelopment;
        }
    }
}
