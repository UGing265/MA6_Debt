using Application.Common.Behaviors;
using Application.Common.Interfaces;
using Application.Common.Push;
using Application.Common.Security;
using Application.Features.Auth.Login;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;


namespace Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddScoped<IPasswordHasher, PasswordHasher>();
        services.AddScoped<ITokenGenerator, TokenGenerator>();
        services.AddScoped<IEmailService, Application.Common.Email.GmailEmailService>();
        services.AddSingleton<WebPush.IWebPushClient, WebPush.WebPushClient>();
        services.AddScoped<IPushNotificationService, PushNotificationService>();
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<Application.Features.Reminders.ReminderService>();

        services.AddMediatR(cfg => {
            cfg.RegisterServicesFromAssembly(typeof(DependencyInjection).Assembly);
            cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
        });
        services.AddValidatorsFromAssemblyContaining<LoginValidator>();

        return services;
    }
}
