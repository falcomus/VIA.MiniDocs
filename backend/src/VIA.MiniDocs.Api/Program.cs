using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using VIA.MiniDocs.Api.Operations;
using VIA.MiniDocs.Api.Security;
using VIA.MiniDocs.Infrastructure.ViaDocs;

var localOperation = args is ["--bootstrap-administrator"] or ["--cleanup-sessions"];
var builder = WebApplication.CreateBuilder(localOperation ? [] : args);
builder.Services.AddProblemDetails();
builder.Services.AddMiniDocsHealth();
builder.Services.AddViaDocs(builder.Configuration);
builder.AddMiniDocsSecurity(localOperation);
if (!localOperation)
    builder.Services.AddTechnicalProvisioning(builder.Configuration, !builder.Environment.IsEnvironment("ContractTests"));
builder.Services.AddExceptionHandler<SafeExceptionHandler>();
builder.Services.AddOpenApi(options =>
{
  options.AddSchemaTransformer((schema, context, _) =>
  {
    if (context.JsonTypeInfo.Type == typeof(ProblemDetails))
    {
      schema.Properties ??= new Dictionary<string, IOpenApiSchema>();
      schema.Properties["code"] = new OpenApiSchema { Type = JsonSchemaType.String };
      schema.Properties["traceId"] = new OpenApiSchema { Type = JsonSchemaType.String };
      schema.Required ??= new HashSet<string>();
      schema.Required.Add("code");
      schema.Required.Add("traceId");
    }
    WorkspaceMetadataSchemas.Configure(schema, context.JsonTypeInfo.Type);
    if (context.JsonTypeInfo.Type == typeof(TranscriptReplaceInput) && schema.Properties is { } properties)
    {
      properties["query"] = new OpenApiSchema { Type = JsonSchemaType.String, MinLength = 1, MaxLength = 4096 };
      properties["replacement"] = new OpenApiSchema { Type = JsonSchemaType.String, MaxLength = 4096 };
      schema.Required = new HashSet<string> { "query", "replacement" };
    }
    WorkspaceFileOpenApi.ConfigureSchema(schema, context.JsonTypeInfo.Type);
    return Task.CompletedTask;
  });
  options.AddOperationTransformer(async (operation, context, token) =>
{
    var body = context.Description.ActionDescriptor.EndpointMetadata.OfType<JsonRequest>().SingleOrDefault()?.Body;
    if (context.Description.RelativePath == "api/v1/session/login") body = typeof(Login);
    if (body is not null)
        operation.RequestBody = new OpenApiRequestBody
        {
            Required = true,
            Content = new Dictionary<string, OpenApiMediaType>
            {
                ["application/json"] = new() { Schema = await context.GetOrCreateSchemaAsync(body, cancellationToken: token) }
            }
        };
    if (context.Description.HttpMethod == "POST" && context.Description.RelativePath == "api/v1/documents/uploads")
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter { Name = "X-Request-ID", In = ParameterLocation.Header,
            Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "uuid" } });
        operation.RequestBody = new OpenApiRequestBody { Required = true,
            Content = new Dictionary<string, OpenApiMediaType> { ["multipart/form-data"] = new()
            { Schema = new OpenApiSchema { Type = JsonSchemaType.Object,
                Required = new HashSet<string> { "metadata", "file" }, Properties = new Dictionary<string, IOpenApiSchema>
                { ["metadata"] = new OpenApiSchema { Type = JsonSchemaType.String, Description = "JSON upload metadata" },
                  ["file"] = new OpenApiSchema { Type = JsonSchemaType.String, Format = "binary" } } } } } };
    }
    if (context.Description.HttpMethod == "GET" &&
        context.Description.RelativePath is "api/v1/admin/users" or "api/v1/admin/invitations" or "api/v1/admin/provisioning")
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter { Name = "cursor", In = ParameterLocation.Query,
            Schema = new OpenApiSchema { Type = JsonSchemaType.String, MaxLength = 2048 } });
        operation.Parameters.Add(new OpenApiParameter { Name = "limit", In = ParameterLocation.Query,
            Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Minimum = "1", Maximum = "100" } });
        if (context.Description.RelativePath == "api/v1/admin/provisioning")
            operation.Parameters.Add(new OpenApiParameter { Name = "workspaceId", In = ParameterLocation.Query,
                Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "uuid" } });
    }
    if (context.Description.HttpMethod == "PATCH" && context.Description.RelativePath == "api/v1/admin/users/{id:guid}")
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter { Name = "If-Match", In = ParameterLocation.Header, Required = true,
            Schema = new OpenApiSchema { Type = JsonSchemaType.String } });
        ((OpenApiResponse)operation.Responses!["200"]).Headers = new Dictionary<string, IOpenApiHeader>
        { ["ETag"] = new OpenApiHeader { Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } } };
    }
    if (context.Description.ActionDescriptor.EndpointMetadata.OfType<ValidateSessionAntiforgery>().Any() &&
        (context.Description.RelativePath is "api/v1/registration" or "api/v1/session/login" or "api/v1/session" ||
         context.Description.RelativePath?.StartsWith("api/v1/admin/", StringComparison.Ordinal) == true ||
         context.Description.ActionDescriptor.EndpointMetadata.OfType<WorkspaceMetadataRoute>().Any()))
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter { Name = SessionHttp.AntiforgeryHeader, In = ParameterLocation.Header,
            Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } });
    }
    if (context.Description.HttpMethod == "POST" && context.Description.RelativePath == "api/v1/admin/invitations")
        ((OpenApiResponse)operation.Responses!["201"]).Headers = new Dictionary<string, IOpenApiHeader>
        { ["Location"] = new OpenApiHeader { Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } } };
    if (context.Description.HttpMethod == "POST" && operation.Responses?.TryGetValue("202", out var accepted) == true)
        ((OpenApiResponse)accepted).Headers = new Dictionary<string, IOpenApiHeader>
        {
            ["Location"] = new OpenApiHeader { Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } },
            ["Retry-After"] = new OpenApiHeader { Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.Integer } }
        };
    if (context.Description.ActionDescriptor.EndpointMetadata.OfType<SessionRoute>().Any() && operation.Responses is not null)
    {
        foreach (var (status, response) in operation.Responses)
        {
            var target = (OpenApiResponse)response;
            target.Headers ??= new Dictionary<string, IOpenApiHeader>();
            target.Headers["Cache-Control"] = new OpenApiHeader { Required = true,
                Schema = new OpenApiSchema { Type = JsonSchemaType.String } };
            if (status == "429")
                target.Headers["Retry-After"] = new OpenApiHeader { Required = true,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.Integer } };
        }
    }
    if (context.Description.ActionDescriptor.EndpointMetadata.OfType<WorkspaceMetadataRoute>().Any())
    {
        var path = context.Description.RelativePath;
        var method = context.Description.HttpMethod;
        if (method is "PATCH" or "PUT" or "DELETE" ||
            method == "POST" && (path is "api/v1/documents/{id:guid}/trash" or "api/v1/trash/{id:guid}/restore" or
                "api/v1/documents/{id:guid}/transcript/replace-all" or "api/v1/pending-transcripts/{id:guid}/assign"))
        {
            operation.Parameters ??= [];
            operation.Parameters.Add(new OpenApiParameter { Name = "If-Match", In = ParameterLocation.Header,
                Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } });
        }
        if (method == "POST" && path == "api/v1/pending-transcripts/{id:guid}/assign")
        {
            operation.Parameters ??= [];
            operation.Parameters.Add(new OpenApiParameter { Name = "X-Transcript-If-Match", In = ParameterLocation.Header,
                Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String } });
        }
        if (method == "GET" && path is "api/v1/tags" or "api/v1/documents" or "api/v1/pending-transcripts" or "api/v1/search")
        {
            operation.Parameters ??= [];
            operation.Parameters.Add(new OpenApiParameter { Name = "cursor", In = ParameterLocation.Query,
                Schema = new OpenApiSchema { Type = JsonSchemaType.String, MaxLength = 2048 } });
            operation.Parameters.Add(new OpenApiParameter { Name = "limit", In = ParameterLocation.Query,
                Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Minimum = "1", Maximum = "100" } });
            if (path is "api/v1/documents" or "api/v1/search")
            {
                if (path == "api/v1/search")
                {
                    operation.Parameters.Add(new OpenApiParameter { Name = "q", In = ParameterLocation.Query,
                        Schema = new OpenApiSchema { Type = JsonSchemaType.String, MaxLength = 512 } });
                    operation.Parameters.Add(new OpenApiParameter { Name = "mode", In = ParameterLocation.Query,
                        Schema = new OpenApiSchema { Type = JsonSchemaType.String, Enum = ["title", "full"] } });
                }
                operation.Parameters.Add(new OpenApiParameter { Name = "sort", In = ParameterLocation.Query,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.String, Enum = path == "api/v1/search" ? ["relevance", "date-desc", "date-asc", "title"] : ["date-desc", "date-asc", "title"] } });
                operation.Parameters.Add(new OpenApiParameter { Name = "topicId", In = ParameterLocation.Query,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "uuid" } });
                operation.Parameters.Add(new OpenApiParameter { Name = "tagIds", In = ParameterLocation.Query,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.Array, Items = new OpenApiSchema
                    { Type = JsonSchemaType.String, Format = "uuid" }, MaxItems = 100 } });
                foreach (var date in new[] { "from", "to" })
                    operation.Parameters.Add(new OpenApiParameter { Name = date, In = ParameterLocation.Query,
                        Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "date" } });
            }
        }
        if (operation.Responses?.TryGetValue("201", out var created) == true)
        {
            ((OpenApiResponse)created).Headers ??= new Dictionary<string, IOpenApiHeader>();
            ((OpenApiResponse)created).Headers!["Location"] = new OpenApiHeader { Required = true,
                Schema = new OpenApiSchema { Type = JsonSchemaType.String } };
        }
        if (operation.Responses is not null && (method == "PATCH" || method == "PUT" ||
            (method is "GET" or "DELETE" && path?.Contains("{id:guid}", StringComparison.Ordinal) == true) ||
            operation.Responses.ContainsKey("201") ||
            (method == "POST" && path is "api/v1/documents/{id:guid}/transcript/replace-all" or "api/v1/pending-transcripts/{id:guid}/assign")))
        {
            if (operation.Responses.TryGetValue("201", out var tagged) || operation.Responses.TryGetValue("200", out tagged))
            {
                ((OpenApiResponse)tagged).Headers ??= new Dictionary<string, IOpenApiHeader>();
                ((OpenApiResponse)tagged).Headers!["ETag"] = new OpenApiHeader { Required = true,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.String } };
            }
        }
        if (method == "DELETE" && path == "api/v1/documents/{id:guid}/transcript/pages/{page:int}" &&
            operation.Responses?.TryGetValue("204", out var removed) == true)
        {
            ((OpenApiResponse)removed).Headers ??= new Dictionary<string, IOpenApiHeader>();
            ((OpenApiResponse)removed).Headers!["ETag"] = new OpenApiHeader { Required = true,
                Schema = new OpenApiSchema { Type = JsonSchemaType.String } };
        }
    }
    WorkspaceFileOpenApi.Configure(operation, context.Description.RelativePath, context.Description.HttpMethod);
    if ((context.Description.RelativePath is "api/v1/operations/{id:guid}" or "api/v1/trash/{id:guid}/operations/{requestId:guid}") &&
        context.Description.HttpMethod == "GET")
    {
        var response = (OpenApiResponse)operation.Responses!["200"];
        response.Content!["application/json"].Schema = new OpenApiSchema
        {
            OneOf = [await context.GetOrCreateSchemaAsync(typeof(LocalFileOperation), cancellationToken: token),
                await context.GetOrCreateSchemaAsync(typeof(CompletedDeleteOperation), cancellationToken: token)]
        };
    }
    if (context.Description.RelativePath == "api/v1/_contract-fixtures/nullable")
        ((OpenApiResponse)operation.Responses!["200"]).Headers = new Dictionary<string, IOpenApiHeader>
        { ["ETag"] = new OpenApiHeader { Schema = new OpenApiSchema { Type = JsonSchemaType.String } } };
    if (context.Description.RelativePath == "api/v1/_contract-fixtures/binary")
    {
        foreach (var code in new[] { "200", "206" })
        {
            operation.Responses![code].Content!["application/pdf"].Schema =
                new OpenApiSchema { Type = JsonSchemaType.String, Format = "binary" };
        }
        foreach (var code in new[] { "206", "416" })
            ((OpenApiResponse)operation.Responses![code]).Headers = new Dictionary<string, IOpenApiHeader>
            { ["Content-Range"] = new OpenApiHeader { Schema = new OpenApiSchema { Type = JsonSchemaType.String } } };
    }
  });
});
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();
if (localOperation)
{
    await using (app)
        Environment.ExitCode = await LocalSecurityOperations.RunAsync(app.Services, args[0]);
    return;
}
app.UseForwardedHeaders();
app.UseExceptionHandler();
if (app.Environment.IsProduction()) app.UseHsts();
// Vite uses hash-based navigation. Only the public release entry point and
// its generated assets are served here; API and unknown paths are never SPA fallbacks.
if (app.Environment.IsProduction() && app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
{
    app.UseWhen(context => context.Request.Path == "/" || context.Request.Path == "/index.html" ||
        context.Request.Path == "/build-info.json" || context.Request.Path.StartsWithSegments("/assets"), frontend =>
    {
        frontend.UseDefaultFiles();
        var contentTypes = new Microsoft.AspNetCore.StaticFiles.FileExtensionContentTypeProvider();
        contentTypes.Mappings[".mjs"] = "text/javascript";
        frontend.UseStaticFiles(new StaticFileOptions
        {
            ContentTypeProvider = contentTypes,
            OnPrepareResponse = context => context.Context.Response.Headers.CacheControl =
                context.Context.Request.Path.StartsWithSegments("/assets")
                    ? "public, max-age=31536000, immutable"
                    : "no-store"
        });
    });
}
app.UseRouting();
app.UseMiddleware<SessionMiddleware>();
app.UseMiniDocsApiDocumentation();
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<SessionAntiforgeryMiddleware>();
app.MapMiniDocsDiscovery();
app.MapMiniDocsHealth();
app.MapMiniDocsSessions();
app.MapD4B();
app.MapD4C();
app.MapD6();
app.MapD5Local();
if (app.Environment.IsEnvironment("ContractTests"))
{
    app.MapOpenApi();
    var fixtures = app.MapGroup("/api/v1/_contract-fixtures");
    fixtures.MapGet("/nullable", (HttpResponse response) =>
    {
        response.Headers.ETag = "\"fixture\"";
        return new ContractFixture(null, FixtureState.Ready);
    }).Produces<ContractFixture>().ProducesProblem(500);
    fixtures.MapPost("/multipart", (IFormFile file) => Results.Ok(new UploadFixture(file.Length)))
        .DisableAntiforgery().Produces<UploadFixture>().ProducesProblem(400);
    fixtures.MapGet("/binary", ([FromHeader(Name = "If-Range")] string? ifRange, [FromHeader(Name = "Range")] string? range) => Results.File(new byte[] { 1, 2, 3 }, "application/pdf", enableRangeProcessing: true))
        .Produces<byte[]>(200, contentType: "application/pdf").Produces<byte[]>(206, contentType: "application/pdf").Produces(416);
    fixtures.MapGet("/error", IResult () => throw new InvalidOperationException("sensitive fixture detail"))
        .ProducesProblem(StatusCodes.Status500InternalServerError);
}
app.Run();

public sealed record UploadFixture(long Length);
public enum FixtureState { Ready, Pending }
public sealed record ContractFixture(string? Note, FixtureState State);
public sealed class SafeExceptionHandler(ILogger<SafeExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        logger.LogError("Unhandled request failure {TraceId}", context.TraceIdentifier);
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await Results.Problem(
            statusCode: 500,
            title: "An unexpected error occurred.",
            extensions: new Dictionary<string, object?>
            {
                ["code"] = "internal_error",
                ["traceId"] = context.TraceIdentifier
            })
            .ExecuteAsync(context);
        return true;
    }
}
public partial class Program;
