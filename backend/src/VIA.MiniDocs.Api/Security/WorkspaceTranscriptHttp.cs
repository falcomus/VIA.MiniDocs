using System.Data;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Security;

internal sealed record TranscriptPageDto(int Page, string Text);
internal sealed record TranscriptDto(bool Present, bool Edited, IReadOnlyList<TranscriptPageDto> Pages);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record TranscriptPageInput([property: JsonRequired] string Text);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record TranscriptReplaceInput([property: JsonRequired] string Query,
    [property: JsonRequired] string Replacement);
internal sealed record TranscriptReplaceResult(TranscriptDto Transcript, int Replacements);

internal static partial class WorkspaceMetadataHttp
{
  private const int TranscriptPageBytes = 1024 * 1024;
  private const int TranscriptReplaceTextLength = 4096;

  private static async Task<IResult> GetTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
    var result = await ReadTranscript(id, ctx, db, ct);
    await transaction.CommitAsync(ct);
    return result;
  }

  private static async Task<IResult> ReadTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var workspace = db.AuthorizedWorkspaceId!.Value;
    var document = await WorkspaceDocumentWriteStore.Visible(db).AsNoTracking()
        .SingleOrDefaultAsync(d => d.WorkspaceId == workspace && d.Id == id, ct);
    if (document is null) return Missing(ctx);
    var pages = await db.TranscriptPages.AsNoTracking()
        .Where(p => p.WorkspaceId == workspace && p.DocumentId == id)
        .OrderBy(p => p.PageNo).Select(p => new TranscriptPageDto(p.PageNo, p.Text)).ToListAsync(ct);
    return WithTag(new TranscriptDto(document.TranscriptPresent, document.TranscriptEdited, pages), document.TranscriptRevision);
  }

  private static async Task<IResult> PutTranscriptPage(Guid id, int page, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    // A JSON character can occupy six bytes when escaped; enforce the actual UTF-8 text limit separately.
    var (input, error) = await BoundedJson.ReadAsync<TranscriptPageInput>(ctx, 6 * TranscriptPageBytes + 1024, ct);
    if (error is not null) return error;
    if (page < 1 || input!.Text is null || ContainsNul(input.Text) || Encoding.UTF8.GetByteCount(input.Text) > TranscriptPageBytes)
      return BoundedJson.Invalid(ctx);
    return await Write(ctx, db, async (workspace, token) =>
    {
      var document = await WorkspaceDocumentWriteStore.Visible(db).AsNoTracking()
          .SingleOrDefaultAsync(d => d.WorkspaceId == workspace && d.Id == id, token);
      if (document is null) return Missing(ctx);
      if (match != Etag(document.TranscriptRevision))
        return SessionHttp.Problem(ctx, 412, "version_mismatch", "The resource version changed.");
      if (page > (document.PageCount ?? 1)) return Conflict(ctx);
      var rows = await db.TranscriptPages.AsNoTracking().Where(p => p.WorkspaceId == workspace && p.DocumentId == id)
          .OrderBy(p => p.PageNo).ToListAsync(token);
      var existing = rows.SingleOrDefault(p => p.PageNo == page);
      if ((existing?.Text ?? "") == input.Text) return await ReadTranscript(id, ctx, db, token);
      var replacement = rows.Where(p => p.PageNo != page)
          .Select(p => new TranscriptPageValue(p.PageNo, p.Text, p.Edited)).ToList();
      replacement.Add(new TranscriptPageValue(page, input.Text, true));
      if (!await TranscriptPersistence.TryReplaceAsync(db, workspace, id, document.TranscriptRevision, true, true, replacement, token))
        return Conflict(ctx);
      return await ReadTranscript(id, ctx, db, token);
    }, ct);
  }

  private static async Task<IResult> DeleteTranscriptPage(Guid id, int page, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    if (page < 1) return BoundedJson.Invalid(ctx);
    return await Write(ctx, db, async (workspace, token) =>
    {
      var document = await WorkspaceDocumentWriteStore.Visible(db).AsNoTracking()
          .SingleOrDefaultAsync(d => d.WorkspaceId == workspace && d.Id == id, token);
      if (document is null) return Missing(ctx);
      if (match != Etag(document.TranscriptRevision))
        return SessionHttp.Problem(ctx, 412, "version_mismatch", "The resource version changed.");
      var rows = await db.TranscriptPages.AsNoTracking().Where(p => p.WorkspaceId == workspace && p.DocumentId == id)
          .OrderBy(p => p.PageNo).ToListAsync(token);
      if (rows.All(p => p.PageNo != page)) return Missing(ctx);
      var replacement = rows.Where(p => p.PageNo != page)
          .Select(p => new TranscriptPageValue(p.PageNo, p.Text, p.Edited)).ToArray();
      if (!await TranscriptPersistence.TryReplaceAsync(db, workspace, id, document.TranscriptRevision,
          document.TranscriptPresent, document.TranscriptEdited, replacement, token)) return Conflict(ctx);
      return new TaggedResult(Results.NoContent(), Etag(document.TranscriptRevision + 1));
    }, ct);
  }

  private static async Task<IResult> ReplaceAllTranscript(Guid id, HttpContext ctx, MiniDocsDbContext db, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    // Two strings, each with up to 4096 Unicode code points; an escaped supplementary character needs 12 bytes.
    var (input, error) = await BoundedJson.ReadAsync<TranscriptReplaceInput>(ctx, 24 * TranscriptReplaceTextLength + 1024, ct);
    if (error is not null) return error;
    if (input is null || input.Query is null || input.Replacement is null ||
        CodePointLength(input.Query) is < 1 or > TranscriptReplaceTextLength ||
        CodePointLength(input.Replacement) > TranscriptReplaceTextLength ||
        ContainsNul(input.Query) || ContainsNul(input.Replacement)) return BoundedJson.Invalid(ctx);

    return await Write(ctx, db, async (workspace, token) =>
    {
      var document = await WorkspaceDocumentWriteStore.Visible(db).AsNoTracking()
          .SingleOrDefaultAsync(d => d.WorkspaceId == workspace && d.Id == id, token);
      if (document is null) return Missing(ctx);
      if (match != Etag(document.TranscriptRevision))
        return SessionHttp.Problem(ctx, 412, "version_mismatch", "The resource version changed.");
      // Write owns the workspace lock before reading any pages. The versioned command also locks the document.
      var rows = await db.TranscriptPages.AsNoTracking().Where(p => p.WorkspaceId == workspace && p.DocumentId == id)
          .OrderBy(p => p.PageNo).ToListAsync(token);
      var foldedQuery = FoldTranscriptLiteral(input.Query);
      var replacement = new List<TranscriptPageValue>(rows.Count);
      var count = 0;
      var changed = false;
      foreach (var row in rows)
      {
        token.ThrowIfCancellationRequested();
        var (text, occurrences) = ReplaceFoldedTranscriptLiteral(row.Text, foldedQuery, input.Replacement);
        if (text is null || occurrences > int.MaxValue - count) return Conflict(ctx);
        count += occurrences;
        var pageChanged = !string.Equals(text, row.Text, StringComparison.Ordinal);
        changed |= pageChanged;
        replacement.Add(new TranscriptPageValue(row.PageNo, text, row.Edited || pageChanged));
      }

      if (changed && !await TranscriptPersistence.TryReplaceAsync(db, workspace, id, document.TranscriptRevision,
          true, true, replacement, token)) return Conflict(ctx);
      // The command increments the aggregate exactly once if any page changes; a no-op retains both flags and revision.
      var transcript = new TranscriptDto(document.TranscriptPresent || changed, document.TranscriptEdited || changed,
          replacement.Select(p => new TranscriptPageDto(p.PageNo, p.Text)).ToArray());
      return WithTag(new TranscriptReplaceResult(transcript, count), document.TranscriptRevision + (changed ? 1 : 0));
    }, ct);
  }

  // KU/React uses a literal ECMAScript RegExp with gi (not u). Match UTF-16 code units with legacy
  // uppercase canonicalization, without accent normalization or mapping a non-ASCII unit to ASCII.
  private static string FoldTranscriptLiteral(string value) => string.Create(value.Length, value, static (target, source) =>
  {
    for (var i = 0; i < source.Length; i++)
    {
      var unit = source[i];
      // The full Unicode uppercase mapping expands these Greek forms; legacy RegExp preserves the original unit.
      if (unit is >= '\u1f80' and <= '\u1faf' or '\u1fb3' or '\u1fc3' or '\u1ff3')
      {
        target[i] = unit;
        continue;
      }
      var upper = char.ToUpperInvariant(unit);
      target[i] = unit > '\u007f' && upper <= '\u007f' ? unit : upper;
    }
  });

  internal static (string? Text, int Replacements) ReplaceTranscriptLiteral(string text, string query, string replacement) =>
      ReplaceFoldedTranscriptLiteral(text, FoldTranscriptLiteral(query), replacement);

  private static (string? Text, int Replacements) ReplaceFoldedTranscriptLiteral(string text, string foldedQuery, string replacement)
  {
    if (foldedQuery.Length == 0) return (text, 0);
    var folded = FoldTranscriptLiteral(text);
    var match = folded.IndexOf(foldedQuery, StringComparison.Ordinal);
    if (match < 0) return (text, 0);
    var builder = new StringBuilder(text.Length);
    var replacementBytes = Encoding.UTF8.GetByteCount(replacement);
    var bytes = 0;
    var start = 0;
    var count = 0;
    while (match >= 0)
    {
      var prefix = text.AsSpan(start, match - start);
      // Bound the output before appending, including expansion by long replacement strings.
      var nextBytes = (long)bytes + Encoding.UTF8.GetByteCount(prefix) + replacementBytes;
      if (nextBytes > TranscriptPageBytes) return (null, 0);
      bytes = (int)nextBytes;
      builder.Append(prefix).Append(replacement);
      count++;
      start = match + foldedQuery.Length;
      match = folded.IndexOf(foldedQuery, start, StringComparison.Ordinal);
    }
    var suffix = text.AsSpan(start);
    if ((long)bytes + Encoding.UTF8.GetByteCount(suffix) > TranscriptPageBytes) return (null, 0);
    builder.Append(suffix);
    return (builder.ToString(), count);
  }
}
