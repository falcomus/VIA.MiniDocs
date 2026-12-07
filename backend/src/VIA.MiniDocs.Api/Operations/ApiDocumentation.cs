using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using VIA.MiniDocs.Api.Security;

namespace VIA.MiniDocs.Api.Operations;

internal static class ApiDocumentation
{
    internal static void UseMiniDocsApiDocumentation(this WebApplication app)
    {
        // The build-time contract fixture remains isolated and unchanged.
        if (app.Environment.IsEnvironment("ContractTests") ||
            !app.Configuration.GetValue<bool>("ApiDocumentation:Enabled")) return;

        app.Use(async (context, next) =>
        {
            if (!context.Request.Path.StartsWithSegments("/swagger") &&
                !context.Request.Path.StartsWithSegments("/openapi"))
            {
                await next(context);
                return;
            }
            context.Response.Headers.CacheControl = "no-store";
            context.Response.OnStarting(() =>
            {
                context.Response.Headers.CacheControl = "no-store";
                return Task.CompletedTask;
            });
            context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            context.Response.Headers["X-Frame-Options"] = "DENY";
            context.Response.Headers["Referrer-Policy"] = "no-referrer";
            if (!context.Request.IsHttps)
            {
                await SessionHttp.Problem(context, 400, "validation_failed", "HTTPS is required.").ExecuteAsync(context);
                return;
            }
            // The gate runs before the standard authentication middleware so plain
            // HTTP requests cannot renew a manually supplied session cookie.
            var authentication = await context.AuthenticateAsync(IdentityConstants.ApplicationScheme);
            if (!authentication.Succeeded || authentication.Principal is null)
            {
                await context.ChallengeAsync(IdentityConstants.ApplicationScheme);
                return;
            }
            context.User = authentication.Principal;
            var authorization = context.RequestServices.GetRequiredService<IAuthorizationService>();
            if (!(await authorization.AuthorizeAsync(context.User, context, WorkspacePolicies.Administrator)).Succeeded)
            {
                await context.ForbidAsync(IdentityConstants.ApplicationScheme);
                return;
            }
            // No write or token entry surface in the documentation browser.
            if (!HttpMethods.IsGet(context.Request.Method) && !HttpMethods.IsHead(context.Request.Method))
            {
                context.Response.StatusCode = StatusCodes.Status405MethodNotAllowed;
                context.Response.Headers.Allow = "GET, HEAD";
                return;
            }
            await next(context);
        });

        app.MapOpenApi().RequireAuthorization(WorkspacePolicies.Administrator);
        app.UseSwaggerUI(options =>
        {
            options.RoutePrefix = "swagger";
            options.SwaggerEndpoint("../openapi/v1.json", "VIA.MiniDocs REST API v1");
            options.DocumentTitle = "VIA.MiniDocs REST API v1";
            options.SupportedSubmitMethods();
            options.ConfigObject.ValidatorUrl = "none";
            options.EnableFilter();
        });
    }
}
