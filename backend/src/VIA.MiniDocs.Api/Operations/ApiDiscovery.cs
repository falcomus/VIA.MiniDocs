namespace VIA.MiniDocs.Api.Operations;

internal static class ApiDiscovery
{
    internal static void MapMiniDocsDiscovery(this WebApplication app)
    {
        app.MapMethods("/api/v1", [HttpMethods.Get, HttpMethods.Head], (HttpContext context) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (HttpMethods.IsHead(context.Request.Method))
            {
                context.Response.ContentType = "application/json";
                return Results.StatusCode(StatusCodes.Status200OK);
            }
            return Results.Json(new { product = "VIA.MiniDocs", apiVersion = "v1" });
        })
        // Discovery is an operational route, not a workspace-client contract.
        .ExcludeFromDescription().ShortCircuit();
    }
}
