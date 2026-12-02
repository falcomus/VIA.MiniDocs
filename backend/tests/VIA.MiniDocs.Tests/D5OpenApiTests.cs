using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed class D5OpenApiTests
{
  [Fact]
  public async Task FileRoutesExposeStreamingAndMultipartContracts()
  {
    using var host = new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("ContractTests"));
    using var client = host.CreateClient();
    var schema = await client.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
    var paths = schema.GetProperty("paths");
    var upload = paths.GetProperty("/api/v1/documents/uploads").GetProperty("post");
    Assert.Contains(upload.GetProperty("parameters").EnumerateArray(), p => p.GetProperty("name").GetString() == "X-Request-ID" && p.GetProperty("required").GetBoolean());
    var multipart = upload.GetProperty("requestBody").GetProperty("content").GetProperty("multipart/form-data").GetProperty("schema");
    Assert.Equal("binary", multipart.GetProperty("properties").GetProperty("file").GetProperty("format").GetString());
    Assert.Contains(multipart.GetProperty("required").EnumerateArray(), item => item.GetString() == "metadata");
    Assert.True(upload.GetProperty("responses").GetProperty("202").GetProperty("headers").TryGetProperty("Location", out _));
    var unavailable = upload.GetProperty("responses").GetProperty("503").GetProperty("description").GetString()!;
    Assert.Contains("upload_capacity_unavailable", unavailable, StringComparison.Ordinal);
    Assert.Contains("upload_prerequisite_unavailable", unavailable, StringComparison.Ordinal);
    Assert.Contains("dependency_unavailable does not prove non-dispatch", unavailable, StringComparison.Ordinal);
    var file = paths.GetProperty("/api/v1/documents/{id}/content");
    foreach (var method in new[] { "get", "head" })
    {
      var response = file.GetProperty(method);
      Assert.Contains(response.GetProperty("parameters").EnumerateArray(), p => p.GetProperty("name").GetString() == "Range");
      Assert.True(response.GetProperty("responses").GetProperty("206").GetProperty("headers").TryGetProperty("Content-Range", out _));
      Assert.True(response.GetProperty("responses").TryGetProperty("304", out _));
      Assert.True(response.GetProperty("responses").TryGetProperty("416", out _));
    }
    Assert.True(file.GetProperty("get").GetProperty("responses").GetProperty("200").GetProperty("content").TryGetProperty("application/pdf", out _));
    var preview = paths.GetProperty("/api/v1/documents/{id}/preview").GetProperty("get").GetProperty("responses");
    Assert.True(preview.GetProperty("200").GetProperty("content").TryGetProperty("image/png", out _));
    Assert.True(preview.GetProperty("202").GetProperty("headers").TryGetProperty("Retry-After", out _));
  }

  [Fact]
  public async Task FileStatusContractExposesBothResponsesAndActualHeaders()
  {
    using var host = new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("ContractTests"));
    using var client = host.CreateClient();
    var schema = await client.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
    var paths = schema.GetProperty("paths");
    var status = paths.GetProperty("/api/v1/operations/{id}").GetProperty("get")
        .GetProperty("responses").GetProperty("200");
    Assert.False(status.GetProperty("headers").TryGetProperty("ETag", out _));
    var variants = OperationVariants(schema);
    Assert.Equal(2, variants.Length);
    var active = Assert.Single(variants, v => v.GetProperty("properties").TryGetProperty("updatedAt", out _));
    var receipt = Assert.Single(variants, v => v.GetProperty("properties").TryGetProperty("completedAt", out _));
    Assert.Contains(active.GetProperty("required").EnumerateArray(), v => v.GetString() == "updatedAt");
    Assert.Contains(receipt.GetProperty("required").EnumerateArray(), v => v.GetString() == "completedAt");
    Assert.Contains(active.GetProperty("properties").GetProperty("state").GetProperty("enum").EnumerateArray(),
        v => v.GetString() == "delete_unknown");
    Assert.Equal("completed", Assert.Single(receipt.GetProperty("properties").GetProperty("state")
        .GetProperty("enum").EnumerateArray()).GetString());
    var discovery = paths.GetProperty("/api/v1/upload-requests/recovery").GetProperty("get")
        .GetProperty("responses").GetProperty("200");
    var candidate = Resolve(schema, discovery.GetProperty("content").GetProperty("application/json").GetProperty("schema"));
    Assert.Contains(candidate.GetProperty("required").EnumerateArray(), v => v.GetString() == "requestId");
    Assert.True(candidate.GetProperty("properties").TryGetProperty("requestId", out _));
    var trash = paths.GetProperty("/api/v1/trash").GetProperty("get").GetProperty("parameters");
    var trashStatus = paths.GetProperty("/api/v1/trash/{id}/delete-status").GetProperty("get")
        .GetProperty("responses");
    Assert.True(trashStatus.TryGetProperty("404", out _));
    var trashStatusSchema = Resolve(schema, trashStatus.GetProperty("200").GetProperty("content")
        .GetProperty("application/json").GetProperty("schema"));
    Assert.Contains(trashStatusSchema.GetProperty("required").EnumerateArray(), v => v.GetString() == "state");
    Assert.Contains(trashStatusSchema.GetProperty("required").EnumerateArray(), v => v.GetString() == "operationId");
    Assert.Contains(trashStatusSchema.GetProperty("properties").GetProperty("state").GetProperty("enum").EnumerateArray(),
        v => v.ValueKind == JsonValueKind.Null);
    foreach (var name in new[] { "cursor", "limit" })
      Assert.Contains(trash.EnumerateArray(), p => p.GetProperty("name").GetString() == name &&
          p.GetProperty("in").GetString() == "query");
    foreach (var (path, method, code) in new[] {
        ("/api/v1/documents/{id}/trash", "post", "200"),
        ("/api/v1/trash/{id}/restore", "post", "200"),
        ("/api/v1/documents/{id}/page-count", "put", "200"),
        ("/api/v1/documents/uploads", "post", "201") })
      Assert.True(paths.GetProperty(path).GetProperty(method).GetProperty("responses").GetProperty(code)
          .GetProperty("headers").GetProperty("ETag").GetProperty("required").GetBoolean());
    var deleteMethod = paths.GetProperty("/api/v1/trash/{id}").GetProperty("delete");
    Assert.Contains(deleteMethod.GetProperty("parameters").EnumerateArray(), p =>
        p.GetProperty("name").GetString() == "X-Request-ID" && p.GetProperty("required").GetBoolean());
    var correlated = paths.GetProperty("/api/v1/trash/{id}/operations/{requestId}").GetProperty("get")
        .GetProperty("responses").GetProperty("200");
    Assert.Equal(2, correlated.GetProperty("content").GetProperty("application/json").GetProperty("schema")
        .GetProperty("oneOf").GetArrayLength());
    var delete = deleteMethod.GetProperty("responses").GetProperty("202");
    Assert.True(delete.GetProperty("headers").TryGetProperty("Location", out _));
    Assert.True(delete.GetProperty("headers").TryGetProperty("Retry-After", out _));
  }

  // Deliberately limited validation of the closed status DTOs, not a general JSON Schema implementation.
  internal static async Task AssertOperationStatusMatchesContractAsync(JsonElement body)
  {
    using var host = new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("ContractTests"));
    using var client = host.CreateClient();
    var schema = await client.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
    Assert.Single(OperationVariants(schema), variant => MatchesStatus(variant, body));
  }

  private static JsonElement[] OperationVariants(JsonElement document)
  {
    var variants = document.GetProperty("paths").GetProperty("/api/v1/operations/{id}").GetProperty("get")
        .GetProperty("responses").GetProperty("200").GetProperty("content").GetProperty("application/json")
        .GetProperty("schema");
    variants = Resolve(document, variants);
    return variants.GetProperty("oneOf").EnumerateArray().Select(v => Resolve(document, v)).ToArray();
  }

  private static JsonElement Resolve(JsonElement document, JsonElement schema)
  {
    if (!schema.TryGetProperty("$ref", out var reference)) return schema;
    const string prefix = "#/components/schemas/";
    var path = reference.GetString()!;
    Assert.StartsWith(prefix, path, StringComparison.Ordinal);
    return document.GetProperty("components").GetProperty("schemas").GetProperty(path[prefix.Length..]);
  }

  private static bool MatchesStatus(JsonElement schema, JsonElement body)
  {
    var properties = schema.GetProperty("properties");
    if (body.ValueKind != JsonValueKind.Object ||
        schema.GetProperty("required").EnumerateArray().Any(v => !body.TryGetProperty(v.GetString()!, out _)))
      return false;
    foreach (var property in body.EnumerateObject())
    {
      if (!properties.TryGetProperty(property.Name, out var field) || property.Value.ValueKind != JsonValueKind.String)
        return false;
      if (field.TryGetProperty("enum", out var values) &&
          !values.EnumerateArray().Any(v => v.GetString() == property.Value.GetString())) return false;
      if (field.TryGetProperty("format", out var format))
      {
        if (format.GetString() == "uuid" && !property.Value.TryGetGuid(out _)) return false;
        if (format.GetString() == "date-time" && !property.Value.TryGetDateTimeOffset(out _)) return false;
      }
    }
    return true;
  }
}
