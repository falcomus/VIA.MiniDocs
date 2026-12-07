using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Security;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PendingMeta(string? Date, string? Topic, string? Title, string? Tags);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PendingImportPage([property: JsonRequired] int Page, [property: JsonRequired] string Text);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PendingImport([property: JsonRequired] string FileName, string? SourceName,
    [property: JsonRequired] PendingMeta Meta, [property: JsonRequired] PendingImportPage[] Pages);
internal sealed record PendingTranscriptDto(Guid Id, string FileName, string? SourceName, PendingMeta Meta,
    string Status, DateTime ImportedAt, Guid[] CandidateDocumentIds, string Etag);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PendingAssignInput([property: JsonRequired] Guid DocumentId, [property: JsonRequired] string ConflictAction);
internal sealed record PendingAssignmentResult(PendingTranscriptDto Pending, DocumentItem Document, string TranscriptEtag,
    PendingMeta SourceMeta, string? SourceName, string[] Warnings);

internal static partial class WorkspaceMetadataHttp
{
  private const int PendingImportBytes = 10 * 1024 * 1024;
  private const int PendingMaxPages = 10_000;
  // JSON escaping can expand an ASCII control character to six bytes.
  private const int PendingJsonBytes = 6 * PendingImportBytes + 1024 * 1024;
  private static readonly SemaphoreSlim PendingImportSlots = new(2, 2);
  private sealed record PendingSnapshot(PendingTranscript Row, Guid[] Candidates);

  private static IQueryable<PendingTranscript> OwnPending(MiniDocsDbContext db, Guid workspace) =>
      db.PendingTranscripts.AsNoTracking().Where(p => p.WorkspaceId == workspace);

  private static IQueryable<PendingSnapshot> PendingWithCandidates(MiniDocsDbContext db,
      IQueryable<PendingTranscript> rows)
  {
    var documents = WorkspaceDocumentWriteStore.Visible(db);
    // Candidate discovery never resolves a same-name ambiguity. Only confirmed document identities are candidates.
    return rows.Select(p => new PendingSnapshot(p, documents.Where(d => d.WorkspaceId == p.WorkspaceId &&
        p.Status == PendingTranscriptStatus.Pending && d.ViaFileId != null && d.FileName != null &&
        EF.Functions.Collate(MiniDocsDbContext.NormalizeFileName(d.FileName!), "de-x-icu").ToLower() ==
        EF.Functions.Collate(MiniDocsDbContext.NormalizeFileName(p.FileName), "de-x-icu").ToLower())
        .OrderBy(d => d.Id).Select(d => d.Id).ToArray()));
  }

  private static PendingTranscriptDto PendingDto(PendingSnapshot snapshot)
  {
    var row = snapshot.Row;
    return new(row.Id, row.FileName, row.SourceName, new(row.MetaDate, row.MetaTopic, row.MetaTitle, row.MetaTags),
        row.Status switch
        {
          PendingTranscriptStatus.Pending => "pending",
          PendingTranscriptStatus.Matched => "matched",
          PendingTranscriptStatus.Discarded => "discarded",
          _ => throw new InvalidOperationException("Unexpected pending transcript state.")
        }, row.ImportedAt, snapshot.Candidates, Etag(row.Version));
  }

  private static async Task<IResult> GetPendingTranscripts(HttpContext ctx, MiniDocsDbContext db,
      AdministratorCursor cursor, CancellationToken ct)
  {
    const string list = "workspace-pending-transcripts";
    var workspace = db.AuthorizedWorkspaceId!.Value;
    if (!cursor.TryRead(ctx.Request, workspace, list, out var limit, out var after)) return InvalidCursor(ctx);
    var query = OwnPending(db, workspace).Where(p => p.Status == PendingTranscriptStatus.Pending);
    if (after is { } id) query = query.Where(p => p.Id.CompareTo(id) > 0);
    var items = new List<PendingTranscriptDto>();
    long payloadBytes = 0;
    var more = false;
    // Source metadata is preserved without truncation. Limit accumulated response data rather than
    // buffering up to 100 maximum-size imports in memory. The cursor continues at the last returned row.
    await foreach (var row in PendingWithCandidates(db, query.OrderBy(p => p.Id).Take(limit + 1))
        .AsAsyncEnumerable().WithCancellation(ct))
    {
      var item = PendingDto(row);
      string?[] fields = [item.FileName, item.SourceName, item.Meta.Date, item.Meta.Topic, item.Meta.Title, item.Meta.Tags];
      var bytes = fields.Sum(s => (long)(s is null ? 0 : Encoding.UTF8.GetByteCount(s)))
          + 40L * item.CandidateDocumentIds.Length + 512;
      if (items.Count == limit || items.Count > 0 && payloadBytes + bytes > 16L * 1024 * 1024)
      {
        more = true;
        break;
      }
      items.Add(item);
      payloadBytes += bytes;
    }
    return Results.Ok(new Page<PendingTranscriptDto>(items,
        more ? cursor.Create(workspace, list, limit, items[^1].Id) : null));
  }

  private static async Task<IResult> GetPendingTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var workspace = db.AuthorizedWorkspaceId!.Value;
    var row = await PendingWithCandidates(db, OwnPending(db, workspace).Where(p => p.Id == id)).SingleOrDefaultAsync(ct);
    return row is null ? Missing(ctx) : WithTag(PendingDto(row), row.Row.Version);
  }

  private static async Task<IResult> CreatePendingTranscript(HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    if (!await PendingImportSlots.WaitAsync(0, ct))
      return SessionHttp.Problem(ctx, 503, "import_capacity_unavailable", "Import capacity is temporarily unavailable.");
    try
    {
      var feature = ctx.Features.Get<IHttpMaxRequestBodySizeFeature>();
      if (feature is { IsReadOnly: false }) feature.MaxRequestBodySize = PendingJsonBytes;
      if (ctx.Request.ContentLength > PendingJsonBytes) return PendingTooLarge(ctx);
      var maximum = ctx.Request.ContentLength is long length && length >= 0
          ? (int)length : PendingJsonBytes;
      var (input, error) = await BoundedJson.ReadAsync<PendingImport>(ctx, maximum, ct);
      if (error is not null) return error;
      if (input is null || input.FileName is null || CodePointLength(input.FileName) is < 1 or > 255 ||
          !input.FileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase) || input.Meta is null ||
          input.Pages is not { Length: >= 1 and <= PendingMaxPages } ||
          input.Pages.Any(p => p is null || p.Page < 1 || p.Text is null || ContainsNul(p.Text)) ||
          input.Pages.Select(p => p.Page).Distinct().Count() != input.Pages.Length) return BoundedJson.Invalid(ctx);
      string?[] metadata = [input.FileName, input.SourceName, input.Meta.Date, input.Meta.Topic, input.Meta.Title, input.Meta.Tags];
      if (metadata.Any(ContainsNul)) return BoundedJson.Invalid(ctx);
      long total = metadata.Sum(s => (long)(s is null ? 0 : Encoding.UTF8.GetByteCount(s)));
      foreach (var page in input.Pages)
      {
        var bytes = Encoding.UTF8.GetByteCount(page.Text);
        if (bytes > TranscriptPageBytes) return PendingTooLarge(ctx);
        total += bytes;
        if (total > PendingImportBytes) return PendingTooLarge(ctx);
      }
      var id = Guid.NewGuid();
      return await Write(ctx, db, async (workspace, token) =>
      {
        if (!await TranscriptPersistence.TryCreatePendingAsync(db, workspace, id, input.FileName, input.SourceName,
            input.Meta.Date, input.Meta.Topic, input.Meta.Title, input.Meta.Tags,
            input.Pages.Select(p => p.Page).ToArray(), input.Pages.Select(p => p.Text).ToArray(), token)) return Conflict(ctx);
        var snapshot = await PendingWithCandidates(db, OwnPending(db, workspace).Where(p => p.Id == id)).SingleAsync(token);
        return WithTag(PendingDto(snapshot), snapshot.Row.Version, $"/api/v1/pending-transcripts/{id:D}");
      }, ct);
    }
    catch (BadHttpRequestException error) when (error.StatusCode == StatusCodes.Status413PayloadTooLarge)
    {
      return PendingTooLarge(ctx);
    }
    finally { PendingImportSlots.Release(); }
  }

  private static IResult PendingTooLarge(HttpContext ctx) =>
      SessionHttp.Problem(ctx, 413, "payload_too_large", "The request is too large.");

  private static async Task<IResult> DiscardPendingTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var (match, error) = ReadMatch(ctx);
    if (error is not null) return error;
    return await Write(ctx, db, async (workspace, token) =>
    {
      var row = await OwnPending(db, workspace).SingleOrDefaultAsync(p => p.Id == id, token);
      if (row is null) return Missing(ctx);
      if (match != Etag(row.Version)) return SessionHttp.Problem(ctx, 412, "version_mismatch", "The resource version changed.");
      if (row.Status != PendingTranscriptStatus.Pending ||
          !await TranscriptPersistence.TryDiscardPendingAsync(db, workspace, id, row.Version, token)) return Conflict(ctx);
      return Results.NoContent();
    }, ct);
  }

  private static async Task<IResult> AssignPendingTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var (pendingMatch, pendingError) = ReadMatch(ctx);
    if (pendingError is not null) return pendingError;
    var (transcriptMatch, transcriptError) = ReadMatch(ctx, "X-Transcript-If-Match");
    if (transcriptError is not null) return transcriptError;
    var (input, error) = await BoundedJson.ReadAsync<PendingAssignInput>(ctx, ct);
    if (error is not null) return error;
    if (input is null || input.DocumentId == Guid.Empty || input.ConflictAction is not ("replace" or "cancel" or "only_unique"))
      return BoundedJson.Invalid(ctx);

    return await Write(ctx, db, async (workspace, token) =>
    {
      var pending = await PendingWithCandidates(db, OwnPending(db, workspace).Where(p => p.Id == id)).SingleOrDefaultAsync(token);
      var document = await WorkspaceDocumentWriteStore.Visible(db)
          .SingleOrDefaultAsync(d => d.WorkspaceId == workspace && d.Id == input.DocumentId, token);
      if (pending is null || document is null) return Missing(ctx);
      if (pendingMatch != Etag(pending.Row.Version) || transcriptMatch != Etag(document.TranscriptRevision))
        return SessionHttp.Problem(ctx, 412, "version_mismatch", "The resource version changed.");
      if (pending.Row.Status != PendingTranscriptStatus.Pending || !pending.Candidates.Contains(document.Id) ||
          (input.ConflictAction == "only_unique" && pending.Candidates.Length != 1) ||
          (document.TranscriptPresent && input.ConflictAction != "replace")) return Conflict(ctx);
      // Several waiting transcriptions for the same name are also ambiguous.
      if (input.ConflictAction == "only_unique" && await OwnPending(db, workspace).AnyAsync(p =>
          p.Id != id && p.Status == PendingTranscriptStatus.Pending &&
          EF.Functions.Collate(MiniDocsDbContext.NormalizeFileName(p.FileName), "de-x-icu").ToLower() ==
          EF.Functions.Collate(MiniDocsDbContext.NormalizeFileName(pending.Row.FileName), "de-x-icu").ToLower(), token))
        return Conflict(ctx);
      if (await db.PendingTranscriptPages.AsNoTracking().AnyAsync(p => p.WorkspaceId == workspace && p.PendingId == id &&
          p.PageNo > (document.PageCount ?? 1), token)) return Conflict(ctx);

      var source = new PendingMeta(pending.Row.MetaDate, pending.Row.MetaTopic, pending.Row.MetaTitle, pending.Row.MetaTags);
      var warnings = new List<string>();
      // KU applies tags, a missing date and a default title. It does not move an existing PDF to an imported topic.
      // Report unused source metadata explicitly and preserve the original values in the assignment response.
      if (!string.IsNullOrEmpty(source.Topic)) warnings.Add("topic_not_applied");
      var date = document.DocumentDate is null ? ReadDate(source.Date) : null;
      if (!string.IsNullOrEmpty(source.Date) && date is null) warnings.Add("date_not_applied");
      var title = source.Title?.Trim(MetadataWhitespace);
      var defaultTitle = document.FileName is { } fileName && fileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase)
          ? fileName[..^4].Trim(MetadataWhitespace) : null;
      if (!string.Equals(document.Title, defaultTitle, StringComparison.Ordinal))
      {
        if (!string.IsNullOrEmpty(title)) warnings.Add("title_not_applied");
        title = null;
      }
      if (title is { Length: 0 }) title = null;
      if ((title is not null && CodePointLength(title) > 255) || !TryReadImportTags(source.Tags, out var tags))
        return SessionHttp.Problem(ctx, 409, "pending_metadata_invalid", "Import metadata cannot be applied; the pending import was retained.");

      // All commands share the workspace lock and transaction owned by Write. Rejection rolls back metadata,
      // tag creation, assignment and source cleanup together. Never call a second transaction-owning HTTP service here.
      if ((title is not null || date is not null) && !await WorkspaceMetadataPersistence.WriteDocumentAsync(
          db, workspace, document.Id, document.Version, title, null, date, date is not null, token)) return Conflict(ctx);
      var tagCount = tags.Count == 0 ? 0 : await db.Tags.LongCountAsync(token);
      foreach (var name in tags)
      {
        var existing = await db.Tags.AsNoTracking().SingleOrDefaultAsync(t => t.WorkspaceId == workspace &&
            t.NameKey == EF.Functions.Collate(name, "de-x-icu").ToLower(), token);
        var tagId = existing?.Id ?? Guid.NewGuid();
        if (existing is null)
        {
          if (!await WorkspaceMetadataPersistence.WriteTagAsync(db, workspace, tagId, null, name,
              "Beim Transkript-Import angelegt", ImportTagColors[(int)(tagCount % ImportTagColors.Length)], token)) return Conflict(ctx);
          tagCount++;
        }
        var version = await db.Documents.AsNoTracking().Where(d => d.WorkspaceId == workspace && d.Id == document.Id)
            .Select(d => d.Version).SingleAsync(token);
        if (!await DocumentPersistence.TrySetTagAsync(db, workspace, document.Id, version, tagId, true, token)) return Conflict(ctx);
      }
      if (!await TranscriptPersistence.TryAssignPendingAsync(db, workspace, document.Id, document.TranscriptRevision,
          id, pending.Row.Version, input.ConflictAction == "replace", token)) return Conflict(ctx);
      var saved = await WorkspaceDocumentWriteStore.WithTags(db, WorkspaceDocumentWriteStore.Visible(db)
          .Where(d => d.WorkspaceId == workspace && d.Id == document.Id)).SingleAsync(token);
      var matched = await PendingWithCandidates(db, OwnPending(db, workspace).Where(p => p.Id == id)).SingleAsync(token);
      return WithTag(new PendingAssignmentResult(PendingDto(matched), Item(saved), Etag(saved.Row.TranscriptRevision),
          source, pending.Row.SourceName, warnings.ToArray()), matched.Row.Version);
    }, ct);
  }

  // Same ordered default palette as frontend/src/features/documents/tags.ts. Existing colors are not changed.
  private static readonly string[] ImportTagColors =
      ["#2e7d4f", "#b7791f", "#c0392b", "#2b6cb0", "#2c7a7b", "#6b46c1", "#d53f8c", "#4a5568", "#9c4221", "#2f855a", "#225b79", "#b54708"];

  private static bool TryReadImportTags(string? source, out List<string> tags)
  {
    tags = [];
    if (string.IsNullOrEmpty(source)) return true;
    var seen = new HashSet<string>(StringComparer.Ordinal);
    // Bound the number of local writes under the workspace lock. A rejected import remains available for correction.
    var rest = source.AsSpan();
    while (!rest.IsEmpty)
    {
      var separator = rest.IndexOfAny(',', ';');
      var name = (separator < 0 ? rest : rest[..separator]).Trim(MetadataWhitespace).ToString();
      rest = separator < 0 ? ReadOnlySpan<char>.Empty : rest[(separator + 1)..];
      if (name.Length == 0 || !seen.Add(name)) continue;
      if (CodePointLength(name) > 100 || tags.Count == 100) return false;
      tags.Add(name);
    }
    return true;
  }
}
