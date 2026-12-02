using System.Globalization;
using Microsoft.Net.Http.Headers;
using VIA.MiniDocs.Application;

namespace VIA.MiniDocs.Api.Security;

internal static partial class WorkspaceMetadataHttp
{
  private static async Task<IResult> GetFileContent(Guid id, HttpContext ctx,
      WorkspaceFileReads reads, CancellationToken ct)
  {
    var access = await reads.FindAsync(id, ct);
    if (access is null) return Missing(ctx);
    var head = HttpMethods.IsHead(ctx.Request.Method);
    var condition = ctx.Request.Headers.IfNoneMatch;
    if (condition.Count > 0)
    {
      var probe = await reads.ReadAsync(access, true, null, null, ct);
      if (probe is ViaDocsResult<ViaDocsOriginal>.Failure probeFailure)
        return FileFailure(ctx, probeFailure.Error);
      await using var original = ((ViaDocsResult<ViaDocsOriginal>.Success)probe).Value;
      if (original is not ViaDocsOriginal.Full full) return FileUnavailable(ctx);
      var currentTag = full.Headers.Validator.EntityTag;
      if (EntityTagMatches(condition.ToString(), currentTag))
        return new FileBodyResult(null, 304, full.Headers, null);
    }
    var range = ParseFileRange(ctx.Request.Headers.Range.ToString());
    var conditionalRange = ctx.Request.Headers.TryGetValue(HeaderNames.IfRange, out var ifRange)
        ? ifRange.ToString() : null;
    if (range is not null && conditionalRange is not null)
    {
      var probe = await reads.ReadAsync(access, true, null, null, ct);
      if (probe is ViaDocsResult<ViaDocsOriginal>.Failure probeFailure) return FileFailure(ctx, probeFailure.Error);
      await using var original = ((ViaDocsResult<ViaDocsOriginal>.Success)probe).Value;
      if (original is not ViaDocsOriginal.Full full) return FileUnavailable(ctx);
      if (!IfRangeMatches(conditionalRange, full.Headers)) range = null;
    }
    var result = await reads.ReadAsync(access, head, range, null, ct);
    if (result is ViaDocsResult<ViaDocsOriginal>.Failure failure) return FileFailure(ctx, failure.Error);
    var file = ((ViaDocsResult<ViaDocsOriginal>.Success)result).Value;
    // HEAD is only a precheck: the actual ranged response must still match the requested representation.
    // A 416 has no validator in the D3 result, so it cannot establish that match either.
    if (range is not null && conditionalRange is not null && file is not ViaDocsOriginal.Full &&
        (file is not ViaDocsOriginal.Partial partialResponse || !IfRangeMatches(conditionalRange, partialResponse.Headers)))
    {
      await file.DisposeAsync();
      result = await reads.ReadAsync(access, head, null, null, ct);
      if (result is ViaDocsResult<ViaDocsOriginal>.Failure retryFailure) return FileFailure(ctx, retryFailure.Error);
      file = ((ViaDocsResult<ViaDocsOriginal>.Success)result).Value;
      if (file is not ViaDocsOriginal.Full)
      {
        await file.DisposeAsync();
        return FileUnavailable(ctx);
      }
    }
    return file switch
    {
      ViaDocsOriginal.Full full => new FileBodyResult(file, 200, full.Headers, null),
      ViaDocsOriginal.Partial partial => new FileBodyResult(file, 206, partial.Headers, partial.Range),
      ViaDocsOriginal.RangeUnsatisfiable invalid => new FileRangeFailure(file, invalid.Total),
      _ => new FileRangeFailure(file, null)
    };
  }

  private static bool IfRangeMatches(string condition, ViaDocsContentHeaders headers)
  {
    // D3 forwards Last-Modified, but does not establish that it is a strong date validator.
    // RFC 9110 requires strong comparison for If-Range. Prefer a full response in that case.
    return Microsoft.Net.Http.Headers.EntityTagHeaderValue.TryParse(condition, out var supplied) &&
        !supplied.IsWeak && supplied.Tag.Value != "*" &&
        Microsoft.Net.Http.Headers.EntityTagHeaderValue.TryParse(headers.Validator.EntityTag, out var current) &&
        !current.IsWeak && current.Tag.Value != "*" &&
        string.Equals(supplied.Tag.Value, current.Tag.Value, StringComparison.Ordinal);
  }

  private static async Task<IResult> GetFilePreview(Guid id, HttpContext ctx,
      WorkspaceFileReads reads, CancellationToken ct)
  {
    var sizeText = ctx.Request.Query["size"];
    var size = 256;
    if (sizeText.Count > 1 || sizeText.Count == 1 &&
        (!int.TryParse(sizeText[0], NumberStyles.None, CultureInfo.InvariantCulture, out size) ||
         size is < 1 or > 4096)) return BoundedJson.Invalid(ctx);
    var access = await reads.FindAsync(id, ct);
    if (access is null) return Missing(ctx);
    var metadata = await reads.MetadataAsync(access, ct);
    if (metadata is ViaDocsResult<ViaDocsFileMetadata>.Failure metadataFailure)
      return FileFailure(ctx, metadataFailure.Error);
    var state = ((ViaDocsResult<ViaDocsFileMetadata>.Success)metadata).Value.PreviewState;
    if (state is ViaDocsPreviewState.Failed or ViaDocsPreviewState.Unsupported)
      return FileUnavailable(ctx);
    var result = await reads.PreviewAsync(access, size, null, ct);
    if (result is ViaDocsResult<ViaDocsPreview>.Failure failure) return FileFailure(ctx, failure.Error);
    var preview = ((ViaDocsResult<ViaDocsPreview>.Success)result).Value;
    return preview is ViaDocsPreview.Rendered image
        ? new FilePreviewResult(preview, image.Headers, image.Body)
        : new FilePreviewPending(preview, ctx.Request.Path + ctx.Request.QueryString);
  }

  private static ViaDocsByteRange? ParseFileRange(string value)
  {
    if (string.IsNullOrEmpty(value)) return null;
    if (!System.Net.Http.Headers.RangeHeaderValue.TryParse(value, out var parsed) || parsed.Unit != "bytes" ||
        parsed.Ranges.Count != 1) return new ViaDocsByteRange.Open(long.MaxValue);
    var range = parsed.Ranges.Single();
    return (range.From, range.To) switch
    {
      (long first, long last) when first <= last => new ViaDocsByteRange.Closed(first, last),
      (long first, null) => new ViaDocsByteRange.Open(first),
      (null, long length) when length > 0 => new ViaDocsByteRange.Suffix(length),
      _ => new ViaDocsByteRange.Open(long.MaxValue)
    };
  }

  private static bool EntityTagMatches(string condition, string current)
  {
    if (!Microsoft.Net.Http.Headers.EntityTagHeaderValue.TryParseList(
        new[] { condition }, out var values)) return false;
    return values.Any(value => value.Tag.ToString() == "*" ||
        string.Equals(value.Tag.ToString(), current, StringComparison.Ordinal));
  }

  private static IResult FileFailure(HttpContext ctx, ViaDocsFailure failure) =>
      failure.Kind == ViaDocsFailureKind.NotVisible ? Missing(ctx) : FileUnavailable(ctx);

  private static IResult FileUnavailable(HttpContext ctx) =>
      SessionHttp.Problem(ctx, 503, "dependency_unavailable", "The file service is unavailable.");

  private static void FileHeaders(HttpContext ctx, ViaDocsContentHeaders headers)
  {
    ctx.Response.ContentType = headers.Media == ViaDocsFileMedia.Pdf ? "application/pdf" : "image/png";
    if (headers.Length is { } length) ctx.Response.ContentLength = length;
    ctx.Response.Headers.ETag = headers.Validator.EntityTag;
    if (headers.LastModified is { } modified)
      ctx.Response.Headers.LastModified = modified.ToUniversalTime().ToString("R", CultureInfo.InvariantCulture);
  }

  private static async Task CopyFileBody(HttpContext ctx, IViaDocsBody? body)
  {
    if (body is null || HttpMethods.IsHead(ctx.Request.Method)) return;
    var buffer = new byte[64 * 1024];
    int count;
    while ((count = await body.ReadAsync(buffer, ctx.RequestAborted)) > 0)
      await ctx.Response.Body.WriteAsync(buffer.AsMemory(0, count), ctx.RequestAborted);
  }

  private sealed record FileBodyResult(ViaDocsOriginal? Owner, int Status, ViaDocsContentHeaders Headers,
      ViaDocsContentRange? Range) : IResult
  {
    public async Task ExecuteAsync(HttpContext context)
    {
      await using var owner = Owner;
      context.Response.StatusCode = Status;
      FileHeaders(context, Headers);
      context.Response.Headers.AcceptRanges = "bytes";
      if (Status == 304) context.Response.ContentLength = null;
      if (Range is { } range)
        context.Response.Headers.ContentRange = FormattableString.Invariant($"bytes {range.First}-{range.Last}/{range.Total}");
      await CopyFileBody(context, Owner switch
      {
        ViaDocsOriginal.Full full => full.Body,
        ViaDocsOriginal.Partial partial => partial.Body,
        _ => null
      });
    }
  }

  private sealed record FileRangeFailure(ViaDocsOriginal Owner, long? Total) : IResult
  {
    public async Task ExecuteAsync(HttpContext context)
    {
      await using var owner = Owner;
      if (Total is null)
      {
        await FileUnavailable(context).ExecuteAsync(context);
        return;
      }
      context.Response.StatusCode = 416;
      context.Response.Headers.ContentRange = FormattableString.Invariant($"bytes */{Total}");
    }
  }

  private sealed record FilePreviewResult(ViaDocsPreview Owner, ViaDocsContentHeaders Headers, IViaDocsBody Body) : IResult
  {
    public async Task ExecuteAsync(HttpContext context)
    {
      await using var owner = Owner;
      FileHeaders(context, Headers);
      await CopyFileBody(context, Body);
    }
  }

  private sealed record FilePreviewPending(ViaDocsPreview Owner, string Location) : IResult
  {
    public async Task ExecuteAsync(HttpContext context)
    {
      await using var owner = Owner;
      context.Response.Headers.Location = Location;
      context.Response.Headers.RetryAfter = "3";
      await Results.Json(new PreviewPending("pending"), statusCode: 202).ExecuteAsync(context);
    }
  }
}
