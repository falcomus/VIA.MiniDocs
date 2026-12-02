using Microsoft.OpenApi;

namespace VIA.MiniDocs.Api.Security;

internal static class WorkspaceFileOpenApi
{
  internal static void Configure(OpenApiOperation operation, string? path, string? method)
  {
    if (path == "api/v1/documents/uploads" && method == "POST")
      ((OpenApiResponse)operation.Responses!["503"]).Description =
          "upload_capacity_unavailable or upload_prerequisite_unavailable: this invocation did not reserve or dispatch an upload. " +
          "Check the request ID for any existing operation before releasing local correlation. " +
          "dependency_unavailable does not prove non-dispatch.";
    if (path == "api/v1/upload-requests/recovery" && method == "GET")
      ((OpenApiResponse)operation.Responses!["200"]).Description =
          "One unresolved upload request ID in the authorized workspace, or null. Read-only discovery; use the request status route to recover.";
    if (path == "api/v1/trash/{id:guid}/delete-status" && method == "GET")
    {
      var response = (OpenApiResponse)operation.Responses!["200"];
      response.Headers?.Remove("ETag");
      response.Description = "Read-only delete status for a trashed document. Missing or expired authority is unknown. A 404 is not a deletion confirmation.";
    }
    if ((path is "api/v1/operations/{id:guid}" or "api/v1/trash/{id:guid}/operations/{requestId:guid}") && method == "GET")
      ((OpenApiResponse)operation.Responses!["200"]).Headers?.Remove("ETag");
    if (path == "api/v1/trash" && method == "GET")
    {
      operation.Parameters ??= [];
      operation.Parameters.Add(new OpenApiParameter { Name = "cursor", In = ParameterLocation.Query,
          Schema = new OpenApiSchema { Type = JsonSchemaType.String, MinLength = 1, MaxLength = 2048 } });
      operation.Parameters.Add(new OpenApiParameter { Name = "limit", In = ParameterLocation.Query,
          Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Minimum = "1", Maximum = "100" } });
    }
    if (method == "POST" && path is "api/v1/documents/{id:guid}/trash" or "api/v1/trash/{id:guid}/restore")
      AddHeader((OpenApiResponse)operation.Responses!["200"], "ETag", true);
    if (path == "api/v1/documents/{id:guid}/content" && method is "GET" or "HEAD")
    {
      operation.Parameters ??= [];
      foreach (var name in new[] { "Range", "If-Range", "If-None-Match" })
        operation.Parameters.Add(new OpenApiParameter { Name = name, In = ParameterLocation.Header,
            Schema = new OpenApiSchema { Type = JsonSchemaType.String } });
      foreach (var code in new[] { "200", "206", "304" })
      {
        var response = (OpenApiResponse)operation.Responses![code];
        AddHeader(response, "ETag", true);
        AddHeader(response, "Last-Modified", false);
        AddHeader(response, "Accept-Ranges", true);
        if (code == "206") AddHeader(response, "Content-Range", true);
        if (method == "GET" && code != "304") Binary(response, "application/pdf");
      }
      AddHeader((OpenApiResponse)operation.Responses!["416"], "Content-Range", true);
    }
    if (path == "api/v1/documents/{id:guid}/preview" && method == "GET")
    {
      operation.Parameters ??= [];
      operation.Parameters.Add(new OpenApiParameter { Name = "size", In = ParameterLocation.Query,
          Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Minimum = "1", Maximum = "4096" } });
      var ok = (OpenApiResponse)operation.Responses!["200"];
      Binary(ok, "image/png");
      AddHeader(ok, "ETag", true);
      AddHeader(ok, "Last-Modified", false);
      var pending = (OpenApiResponse)operation.Responses!["202"];
      AddHeader(pending, "Location", true);
      AddHeader(pending, "Retry-After", true);
    }
    if (path == "api/v1/trash/{id:guid}/operations/{requestId:guid}" && method == "GET")
      ((OpenApiResponse)operation.Responses!["200"]).Description =
          "Delete status or receipt for the authorized workspace, document and client request ID. " +
          "A 404 does not prove that the delete was never sent. Do not retry an uncertain delete.";
    if (path == "api/v1/trash/{id:guid}" && method == "DELETE")
    {
      operation.Parameters ??= [];
      operation.Parameters.Add(new OpenApiParameter { Name = "X-Request-ID", In = ParameterLocation.Header,
          Required = true, Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "uuid" },
          Description = "Fresh non-empty UUID, generated and retained by the client before DELETE. " +
              "Use GET /api/v1/trash/{id}/operations/{requestId} when the response is lost." });
      var pending = (OpenApiResponse)operation.Responses!["202"];
      AddHeader(pending, "Location", true);
      AddHeader(pending, "Retry-After", true);
    }
  }

  internal static void ConfigureSchema(OpenApiSchema schema, Type dto)
  {
    if (schema.Properties is not { } properties) return;
    if (dto == typeof(TrashDeleteStatus))
    {
      properties["state"] = new OpenApiSchema { Type = JsonSchemaType.String | JsonSchemaType.Null,
          Enum = ["delete_in_flight", "delete_unknown", null!] };
      properties["operationId"] = new OpenApiSchema { Type = JsonSchemaType.String | JsonSchemaType.Null, Format = "uuid" };
      schema.Required = new HashSet<string> { "state", "operationId" };
    }
    else if (dto == typeof(LocalFileOperation))
    {
      properties["kind"] = new OpenApiSchema { Type = JsonSchemaType.String, Enum = ["upload", "delete"] };
      properties["state"] = new OpenApiSchema { Type = JsonSchemaType.String,
          Enum = ["prepared", "in_flight", "remote_known", "unknown", "delete_in_flight", "delete_unknown", "completed", "failed"] };
      schema.Required = new HashSet<string> { "id", "kind", "state", "updatedAt" };
    }
    else if (dto == typeof(CompletedDeleteOperation))
    {
      properties["kind"] = new OpenApiSchema { Type = JsonSchemaType.String, Enum = ["delete"] };
      properties["state"] = new OpenApiSchema { Type = JsonSchemaType.String, Enum = ["completed"] };
      schema.Required = new HashSet<string> { "id", "kind", "state", "completedAt" };
    }
    else if (dto == typeof(UploadRecoveryCandidate))
    {
      schema.Required = new HashSet<string> { "requestId" };
    }
    else if (dto == typeof(UploadRequestStatus))
    {
      properties["state"] = new OpenApiSchema { Type = JsonSchemaType.String,
          Enum = ["prepared", "in_flight", "remote_known", "unknown", "completed", "failed", "retired"] };
      schema.Required = new HashSet<string> { "requestId", "operation", "documentId", "state" };
    }
    else if (dto == typeof(PreviewPending))
    {
      properties["state"] = new OpenApiSchema { Type = JsonSchemaType.String, Enum = ["pending"] };
      schema.Required = new HashSet<string> { "state" };
    }
  }

  private static void AddHeader(OpenApiResponse response, string name, bool required)
  {
    response.Headers ??= new Dictionary<string, IOpenApiHeader>();
    response.Headers[name] = new OpenApiHeader { Required = required,
        Schema = new OpenApiSchema { Type = name == "Retry-After" ? JsonSchemaType.Integer : JsonSchemaType.String } };
  }

  private static void Binary(OpenApiResponse response, string media) =>
      response.Content = new Dictionary<string, OpenApiMediaType> { [media] = new()
      { Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "binary" } } };
}
