using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Api.Security;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Operations;

internal static class HealthEndpoints
{
    internal static void AddMiniDocsHealth(this IServiceCollection services) =>
        services.AddSingleton<MiniDocsReadiness>();

    internal static void MapMiniDocsHealth(this WebApplication app)
    {
        app.MapMethods("/health/live", [HttpMethods.Get, HttpMethods.Head], (HttpContext context) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            return HealthResponse(context, "alive", StatusCodes.Status200OK);
        }).ExcludeFromDescription().ShortCircuit();

        app.MapMethods("/health/ready", [HttpMethods.Get, HttpMethods.Head], async (HttpContext context, MiniDocsReadiness readiness) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var ready = await readiness.CheckAsync(context.RequestAborted);
            // External storage is intentionally not part of local readiness.
            // No URL, database information, key material or exception text is returned.
            return HealthResponse(context, ready ? "ready" : "not_ready",
                ready ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable);
        }).ExcludeFromDescription().ShortCircuit();
    }

    private static IResult HealthResponse(HttpContext context, string status, int code)
    {
        if (!HttpMethods.IsHead(context.Request.Method)) return Results.Json(new { status }, statusCode: code);
        context.Response.ContentType = "application/json";
        return Results.StatusCode(code);
    }
}

/// <summary>Read-only, fail-closed local readiness; does not initialize, migrate or repair anything.</summary>
internal sealed class MiniDocsReadiness(IServiceScopeFactory scopes, IHostEnvironment environment, ILogger<MiniDocsReadiness> logger)
{
    private int checking;

    internal async Task<bool> CheckAsync(CancellationToken cancellation)
    {
        if (environment.IsEnvironment("ContractTests") || Interlocked.CompareExchange(ref checking, 1, 0) != 0)
            return false;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        timeout.CancelAfter(TimeSpan.FromSeconds(4));
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<MiniDocsDbContext>();
            db.Database.SetCommandTimeout(2);
            var expected = db.Database.GetMigrations().ToArray();
            var applied = (await db.Database.GetAppliedMigrationsAsync(timeout.Token)).ToArray();
            if (expected.Length == 0 || !expected.SequenceEqual(applied, StringComparer.Ordinal)) return false;
            // A matching migration history alone does not prove that the mapped tables
            // and columns still exist. Read only PostgreSQL catalog metadata.
            var requiredColumns = db.Model.GetRelationalModel().Tables
                .Where(table => table.Schema == "minidocs")
                .SelectMany(table => table.Columns.Select(column => table.Name + "." + column.Name))
                .ToArray();
            var actualColumns = (await db.Database.SqlQueryRaw<string>("""
                SELECT c.relname::text || '.' || a.attname::text AS "Value"
                FROM pg_catalog.pg_class c
                JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
                JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid
                WHERE n.nspname = 'minidocs' AND c.relkind IN ('r', 'p')
                    AND a.attnum > 0 AND NOT a.attisdropped
                """).ToArrayAsync(timeout.Token)).ToHashSet(StringComparer.Ordinal);
            if (requiredColumns.Length == 0 || !requiredColumns.All(actualColumns.Contains)) return false;
            timeout.Token.ThrowIfCancellationRequested();
            var keys = scope.ServiceProvider.GetRequiredService<ConfiguredKeyRing>();
            return keys.IsReady() && !timeout.IsCancellationRequested;
        }
        catch (Exception exception) when (exception is not OperationCanceledException || !cancellation.IsCancellationRequested)
        {
            // Log only a fixed message; provider exceptions may carry connection details.
            logger.LogWarning("MiniDocs local readiness check failed.");
            return false;
        }
        finally { Volatile.Write(ref checking, 0); }
    }
}
