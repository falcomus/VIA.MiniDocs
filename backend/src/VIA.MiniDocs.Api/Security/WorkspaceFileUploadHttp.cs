using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Security;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record UploadMetadata([property: JsonRequired] string Title, [property: JsonRequired] string Kind,
    DateOnly? DocumentDate, [property: JsonRequired] Guid TopicId);

internal static partial class WorkspaceMetadataHttp
{
  private static readonly SemaphoreSlim UploadSlots = new(2, 2);
  private static readonly JsonSerializerOptions UploadJson = new(JsonSerializerOptions.Web)
  {
    AllowDuplicateProperties = false, PropertyNameCaseInsensitive = false
  };

  private static async Task<IResult> UploadDocument(HttpContext ctx, WorkspaceFileUploads uploads,
      MiniDocsDbContext db, CancellationToken ct)
  {
    if (!await UploadSlots.WaitAsync(0, ct))
      return SessionHttp.Problem(ctx, 503, "upload_capacity_unavailable", "Upload capacity is temporarily unavailable.");
    try { return await ReadUploadAsync(ctx, uploads, db, ct); }
    catch (PdfTooLargeException) { return TooLarge(ctx); }
    catch (InvalidDataException) { return BoundedJson.Invalid(ctx); }
    catch (JsonException) { return BoundedJson.Invalid(ctx); }
    finally { UploadSlots.Release(); }
  }

  private static async Task<IResult> ReadUploadAsync(HttpContext ctx, WorkspaceFileUploads uploads,
      MiniDocsDbContext db, CancellationToken ct)
  {
    if (ctx.Request.ContentLength > 26L * 1024 * 1024)
      return SessionHttp.Problem(ctx, 413, "payload_too_large", "The request is too large.");
    if (ctx.Request.Headers["X-Request-ID"].Count != 1 ||
        !Guid.TryParse(ctx.Request.Headers["X-Request-ID"].ToString(), out var request) || request == Guid.Empty)
      return BoundedJson.Invalid(ctx);
    if (!MediaTypeHeaderValue.TryParse(ctx.Request.ContentType, out var media) ||
        !string.Equals(media.MediaType.Value, "multipart/form-data", StringComparison.OrdinalIgnoreCase))
      return SessionHttp.Problem(ctx, 415, "unsupported_media_type", "A multipart request is required.");
    var boundary = HeaderUtilities.RemoveQuotes(media.Boundary).Value;
    if (string.IsNullOrEmpty(boundary) || boundary.Length > 128 || boundary.Any(c => c < 33 || c > 126))
      return BoundedJson.Invalid(ctx);
    var reader = new MultipartReader(boundary, ctx.Request.Body) { HeadersCountLimit = 16, HeadersLengthLimit = 16384 };
    var section = await reader.ReadNextSectionAsync(ct);
    if (!IsPart(section, "metadata", false)) return BoundedJson.Invalid(ctx);
    var buffer = new byte[16385];
    var length = await section!.Body.ReadAtLeastAsync(buffer, buffer.Length, false, ct);
    if (length > 16384) return SessionHttp.Problem(ctx, 413, "payload_too_large", "The metadata is too large.");
    var metadata = JsonSerializer.Deserialize<UploadMetadata>(buffer.AsSpan(0, length), UploadJson);
    var title = metadata?.Title?.Trim(MetadataWhitespace);
    if (metadata is null || title is null || CodePointLength(title) is < 1 or > 255 || ContainsNul(title) ||
        metadata.TopicId == Guid.Empty || metadata.Kind is not ("meeting" or "note")) return BoundedJson.Invalid(ctx);
    section = await reader.ReadNextSectionAsync(ct);
    if (!IsPart(section, "file", true) || !MediaTypeHeaderValue.TryParse(section?.ContentType, out var fileType) ||
        !string.Equals(fileType.MediaType.Value, "application/pdf", StringComparison.OrdinalIgnoreCase))
      return SessionHttp.Problem(ctx, 415, "unsupported_media_type", "A PDF file is required.");
    var disposition = ContentDispositionHeaderValue.Parse(section!.ContentDisposition);
    var filename = HeaderUtilities.RemoveQuotes(disposition.FileNameStar.HasValue ? disposition.FileNameStar : disposition.FileName).Value;
    filename = filename?.Replace('\\', '/').Split('/').Last();
    if (string.IsNullOrWhiteSpace(filename) || filename is "." or ".." || filename.Length > 255 ||
        filename.Contains(':') || filename.Any(char.IsControl)) return BoundedJson.Invalid(ctx);
    using var pdf = await MeasuredPdfStream.OpenAsync(section.Body, ct);
    if (pdf is null) return SessionHttp.Problem(ctx, 415, "unsupported_media_type", "A PDF file is required.");
    var input = new FileUploadInput(request, metadata.TopicId, title,
        metadata.Kind == "meeting" ? DocumentKind.Meeting : DocumentKind.Note, metadata.DocumentDate, filename);
    var result = await uploads.UploadAsync(input, new MultipartPdfUpload(pdf, reader), ct);
    switch (result.Outcome)
    {
      case FileUploadOutcome.Conflict: return SessionHttp.Problem(ctx, 409, "request_content_conflict", "The request differs from the existing upload.");
      case FileUploadOutcome.Retired: return SessionHttp.Problem(ctx, 409, "request_retired", "The request is retired.");
      case FileUploadOutcome.Uncertain: return SessionHttp.Problem(ctx, 409, "operation_uncertain", "An upload requires clarification.");
      case FileUploadOutcome.StateConflict: return SessionHttp.Problem(ctx, 409, "state_conflict", "The resource cannot be changed in its current state.");
      case FileUploadOutcome.PrerequisiteUnavailable:
        return SessionHttp.Problem(ctx, 503, "upload_prerequisite_unavailable", "An upload prerequisite is temporarily unavailable.");
      case FileUploadOutcome.Unavailable: return FileUnavailable(ctx);
      case FileUploadOutcome.Invalid: return BoundedJson.Invalid(ctx);
      case FileUploadOutcome.TooLarge: return TooLarge(ctx);
      case FileUploadOutcome.Completed:
        var doc = await WorkspaceDocumentWriteStore.WithTags(db,
            WorkspaceDocumentWriteStore.Visible(db).Where(d => d.Id == result.DocumentId)).SingleOrDefaultAsync(ct);
        if (doc is null) goto default;
        ctx.Response.Headers.Location = $"/api/v1/documents/{doc.Row.Id}";
        ctx.Response.Headers.ETag = Etag(doc.Row.Version);
        return Results.Json(Item(doc), statusCode: 201);
      default:
        var operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(o => o.Id == result.OperationId, ct);
        if (operation is null) return FileUnavailable(ctx);
        ctx.Response.Headers.Location = $"/api/v1/upload-requests/{request}";
        ctx.Response.Headers.RetryAfter = "2";
        return Results.Json(new UploadRequestStatus(request, ToLocalOperation(operation), operation.DocumentId,
            OperationState(operation.State)), statusCode: 202);
    }
  }

  private static IResult TooLarge(HttpContext ctx) =>
      SessionHttp.Problem(ctx, 413, "payload_too_large", "The request is too large.");

  private static bool IsPart(MultipartSection? section, string name, bool file) => section is not null &&
      ContentDispositionHeaderValue.TryParse(section.ContentDisposition, out var disposition) &&
      disposition.DispositionType.Equals("form-data", StringComparison.OrdinalIgnoreCase) &&
      HeaderUtilities.RemoveQuotes(disposition.Name).Value == name &&
      (disposition.FileName.HasValue || disposition.FileNameStar.HasValue) == file;

  private sealed class MultipartPdfUpload(MeasuredPdfStream stream, MultipartReader reader) : IMeasuredPdfUpload
  {
    public Stream Content => stream;
    public long BytesRead => stream.BytesRead;
    public byte[]? CompletedDigest => stream.CompletedDigest;
    public bool TooLarge => stream.TooLarge;
    public async Task<bool> EndOfRequestAsync(CancellationToken cancellationToken) =>
        await reader.ReadNextSectionAsync(cancellationToken) is null;
  }
}
