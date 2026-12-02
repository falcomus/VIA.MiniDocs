using System.Security.Cryptography;
using System.Text.Json;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Security;

internal sealed record SearchHitDto(int Page, string Term);
internal sealed record SearchResultDto(DocumentDto Document, string Etag, long Score, string[] Terms, SearchHitDto? Hit);

internal static partial class WorkspaceMetadataHttp
{
  private static async Task<IResult> SearchDocuments(HttpContext ctx, MiniDocsDbContext db, DocumentCursor cursor, CancellationToken ct)
  {
    var query = ctx.Request.Query;
    if (new[] { "q", "mode", "sort", "topicId", "from", "to" }.Any(key => query[key].Count > 1))
      return BoundedJson.Invalid(ctx);
    var text = query["q"].ToString();
    var mode = query["mode"].Count == 0 ? "full" : query["mode"].ToString();
    var sort = query["sort"].Count == 0 ? "relevance" : query["sort"].ToString();
    if (ContainsNul(text) || CodePointLength(text) > 512 || mode is not ("title" or "full") ||
        sort is not ("relevance" or "title" or "date-asc" or "date-desc")) return BoundedJson.Invalid(ctx);
    Guid? topicId = null;
    if (query["topicId"].Count != 0)
    {
      if (!Guid.TryParse(query["topicId"], out var topic) || topic == Guid.Empty) return BoundedJson.Invalid(ctx);
      topicId = topic;
    }
    var tags = new List<Guid>();
    foreach (var value in query["tagIds"])
    {
      if (!Guid.TryParse(value, out var tag) || tag == Guid.Empty || tags.Count == 100) return BoundedJson.Invalid(ctx);
      tags.Add(tag);
    }
    var tagIds = tags.Distinct().Order().ToArray();
    var rawFrom = query["from"].ToString();
    var rawTo = query["to"].ToString();
    var from = ReadDate(rawFrom);
    var to = ReadDate(rawTo);
    // Bind all criteria, including invalid calendar values, before returning an empty result.
    var criteriaKey = JsonSerializer.SerializeToUtf8Bytes(new { text, mode, sort, topicId, tagIds, rawFrom, rawTo });
    var list = "workspace-search-v1:" + Convert.ToHexString(SHA256.HashData(criteriaKey));
    var workspace = db.AuthorizedWorkspaceId!.Value;
    if (!cursor.TryRead(ctx.Request, workspace, list, sort, out var limit, out var after)) return InvalidCursor(ctx);
    // Unlike the plain document-list endpoint, B0.7 search follows React's empty-result rule.
    if ((rawFrom.Length != 0 && from is null) || (rawTo.Length != 0 && to is null) || from > to)
      return Results.Ok(new Page<SearchResultDto>([], null));

    var criteria = new WorkspaceSearchCriteria(WorkspaceSearch.ParseTerms(text), mode, sort, topicId, tagIds, from, to);
    var position = after is null ? null : new SearchPosition(after.Id, after.Title, after.Date, after.Score);
    var rows = await WorkspaceSearchPersistence.ReadAsync(db, criteria, position, limit, ct);
    string? next = null;
    if (rows.Count > limit)
    {
      var last = rows[limit - 1];
      var document = last.Document.Row;
      next = cursor.Create(workspace, list, limit, sort, document.Id, document.Title, document.DocumentDate, last.Score);
    }
    var items = rows.Take(limit).Select(row =>
    {
      var item = Item(row.Document);
      return new SearchResultDto(item.Document, item.Etag, row.Score, row.Terms,
          row.HitPage is { } page ? new SearchHitDto(page, row.HitTerm!) : null);
    }).ToArray();
    return Results.Ok(new Page<SearchResultDto>(items, next));
  }
}
