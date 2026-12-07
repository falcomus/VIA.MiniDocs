using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed class WorkspaceSearchTokenTests
{
  [Theory]
  [InlineData("  a\uFEFFb\u0085c \"two words\"  ", new[] { "a", "b\u0085c", "two words" })]
  [InlineData("\"a b\" a a", new[] { "a b", "a", "a" })]
  [InlineData("\"\" \"unfinished phrase", new[] { "\"\"", "\"unfinished", "phrase" })]
  public void SearchTokenizationMatchesEcmaScript(string query, string[] expected) =>
      Assert.Equal(expected, WorkspaceSearch.ParseTerms(query));
}

public sealed partial class SessionHostTests
{
  private static async Task<(JsonElement[] Items, string? Next)> SearchPage(MetadataActor actor, string query)
  {
    using var response = await actor.Send(HttpMethod.Get, "/search?" + query);
    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    var body = await response.Content.ReadFromJsonAsync<JsonElement>();
    return (body.GetProperty("items").EnumerateArray().ToArray(), body.GetProperty("nextCursor").GetString());
  }

  private static Guid SearchId(JsonElement item) => item.GetProperty("document").GetProperty("id").GetGuid();

  [Fact]
  public async Task WorkspaceSearchMatchesUnicodePhrasesScoreAndFirstTermPage()
  {
    await using var database = await CreateDatabaseAsync();
    var workspace = Guid.NewGuid();
    var foreignWorkspace = Guid.NewGuid();
    var password = Guid.NewGuid().ToString("N");
    await CreateUserAsync(database, "search-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "search-other", password, activeWorkspace: foreignWorkspace);
    var one = await InsertMetadataDocumentAsync(database, workspace, "Ärger");
    var two = await InsertMetadataDocumentAsync(database, workspace, "Ärger");
    var foreign = await InsertMetadataDocumentAsync(database, foreignWorkspace, "Ärger");
    await database.Database.ExecuteSqlInterpolatedAsync($"UPDATE minidocs.documents SET file_name = 'FÖÖ.pdf' WHERE id = {one}");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var foreignClient = TestClient(host);
    var actor = await MetadataLogin(client, "search-owner", password);
    var other = await MetadataLogin(foreignClient, "search-other", password);
    var current = await MetadataRead(actor, $"/documents/{one}");
    using (var resize = await actor.Send(HttpMethod.Put, $"/documents/{one}/page-count", new { pageCount = 3, source = "viewer" }, current.Etag))
      Assert.Equal(HttpStatusCode.OK, resize.StatusCode);
    var transcript = await MetadataRead(actor, $"/documents/{one}/transcript");
    using var first = await actor.Send(HttpMethod.Put, $"/documents/{one}/transcript/pages/1",
        new { text = "BÄR Bär bär aaa 100%_ İ ΟΣ Straße" }, transcript.Etag);
    Assert.Equal(HttpStatusCode.OK, first.StatusCode);
    using var second = await actor.Send(HttpMethod.Put, $"/documents/{one}/transcript/pages/2",
        new { text = "A\u0308rger ärger" }, first.Headers.ETag!.Tag);
    Assert.Equal(HttpStatusCode.OK, second.StatusCode);

    var search = await SearchPage(actor, "q=" + Uri.EscapeDataString("ÄRGER bär"));
    var result = Assert.Single(search.Items);
    Assert.Equal(one, SearchId(result));
    Assert.Equal("edited", result.GetProperty("document").GetProperty("transcriptStatus").GetString());
    Assert.Equal(15, result.GetProperty("score").GetInt64());
    Assert.Equal(new[] { "arger", "bar" }, result.GetProperty("terms").EnumerateArray().Select(t => t.GetString()));
    Assert.Equal(2, result.GetProperty("hit").GetProperty("page").GetInt32());
    Assert.Equal("arger", result.GetProperty("hit").GetProperty("term").GetString());
    Assert.Null(search.Next);
    foreach (var (term, score) in new[] { ("\"bär bär\"", 1L), ("aa", 1L), ("100%_", 1L), ("İ", 1L), ("ΟΣ", 1L), ("straße", 1L), ("föÖ.pdf", 10L), ("bär bär", 6L) })
    {
      var match = Assert.Single((await SearchPage(actor, "q=" + Uri.EscapeDataString(term))).Items);
      Assert.Equal(one, SearchId(match));
      Assert.Equal(score, match.GetProperty("score").GetInt64());
    }
    Assert.Empty((await SearchPage(actor, "q=strasse")).Items);
    Assert.Empty((await SearchPage(actor, "q=bär&mode=title")).Items);
    var title = (await SearchPage(actor, "q=arger&mode=title")).Items;
    Assert.Equal(new[] { one, two }.Order(), title.Select(SearchId));
    Assert.All(title, item =>
    {
      Assert.Equal(SearchId(item) == one ? "edited" : "missing",
        item.GetProperty("document").GetProperty("transcriptStatus").GetString());
      Assert.Equal(10, item.GetProperty("score").GetInt64());
      Assert.Equal(JsonValueKind.Null, item.GetProperty("hit").ValueKind);
    });
    var empty = (await SearchPage(actor, "q=" + Uri.EscapeDataString("\u0301"))).Items;
    Assert.Equal(2, empty.Length);
    Assert.All(empty, item =>
    {
      Assert.Equal(0, item.GetProperty("score").GetInt64());
      Assert.Empty(item.GetProperty("terms").EnumerateArray());
    });
    Assert.Equal(foreign, SearchId(Assert.Single((await SearchPage(other, "q=arger")).Items)));
    Assert.Empty((await SearchPage(other, "q=bär")).Items);
    using var update = await actor.Send(HttpMethod.Put, $"/documents/{one}/transcript/pages/1",
        new { text = "Updated" }, second.Headers.ETag!.Tag);
    Assert.Equal(HttpStatusCode.OK, update.StatusCode);
    Assert.Empty((await SearchPage(actor, "q=bär")).Items);
  }

  [Fact]
  public async Task WorkspaceSearchFiltersAndCursorsAreTenantBoundAndStable()
  {
    await using var database = await CreateDatabaseAsync();
    var workspace = Guid.NewGuid();
    var foreignWorkspace = Guid.NewGuid();
    var password = Guid.NewGuid().ToString("N");
    await CreateUserAsync(database, "filter-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "filter-other", password, activeWorkspace: foreignWorkspace);
    var a = await InsertMetadataDocumentAsync(database, workspace, "Alpha");
    var b = await InsertMetadataDocumentAsync(database, workspace, "Alpha");
    var c = await InsertMetadataDocumentAsync(database, workspace, "Alpha");
    var outside = await InsertMetadataDocumentAsync(database, workspace, "Alpha");
    var deleted = await InsertMetadataDocumentAsync(database, workspace, "Alpha");
    var foreign = await InsertMetadataDocumentAsync(database, foreignWorkspace, "Alpha");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "filter-owner", password);
    var other = await MetadataLogin(otherClient, "filter-other", password);
    var parent = await MetadataCreate(actor, "/topics", new { name = "Parent" });
    var child = await MetadataCreate(actor, "/topics", new { name = "Child", parentId = parent.Id });
    var firstTag = await MetadataCreate(actor, "/tags", new { name = "One", description = "", color = "#123456" });
    var secondTag = await MetadataCreate(actor, "/tags", new { name = "Two", description = "", color = "#123456" });
    foreach (var (id, topic, date, both) in new[] { (a, parent.Id, "2026-01-01", true), (b, child.Id, "2026-01-02", true), (c, child.Id, "2026-01-02", false) })
    {
      var current = await MetadataRead(actor, $"/documents/{id}");
      using var edit = await actor.Send(HttpMethod.Patch, $"/documents/{id}", new { topicId = topic, documentDate = date }, current.Etag);
      Assert.Equal(HttpStatusCode.OK, edit.StatusCode);
      using var tag = await actor.Send(HttpMethod.Put, $"/documents/{id}/tags/{firstTag.Id}", etag: edit.Headers.ETag!.Tag);
      Assert.Equal(HttpStatusCode.OK, tag.StatusCode);
      if (both)
      {
        using var tag2 = await actor.Send(HttpMethod.Put, $"/documents/{id}/tags/{secondTag.Id}", etag: tag.Headers.ETag!.Tag);
        Assert.Equal(HttpStatusCode.OK, tag2.StatusCode);
      }
    }
    await database.Database.ExecuteSqlInterpolatedAsync($"UPDATE minidocs.documents SET deleted_at = CURRENT_TIMESTAMP WHERE id = {deleted}");
    var filter = $"q=alpha&topicId={parent.Id}&from=2026-01-01&to=2026-01-02&tagIds={firstTag.Id}&tagIds={secondTag.Id}";
    var expected = new[] { a, b }.Order().ToArray();
    var all = await SearchPage(actor, filter);
    Assert.Equal(expected, all.Items.Select(SearchId));
    var first = await SearchPage(actor, filter + "&limit=1");
    Assert.Equal(expected[0], SearchId(Assert.Single(first.Items)));
    Assert.NotNull(first.Next);
    var encoded = Uri.EscapeDataString(first.Next!);
    var second = await SearchPage(actor, filter + "&limit=1&cursor=" + encoded);
    Assert.Equal(expected[1], SearchId(Assert.Single(second.Items)));
    Assert.Null(second.Next);
    // Changing the anchor must not shift the stored score/id boundary.
    var old = await MetadataRead(actor, $"/documents/{expected[0]}");
    using (var changed = await actor.Send(HttpMethod.Patch, $"/documents/{expected[0]}", new { title = "New" }, old.Etag))
      Assert.Equal(HttpStatusCode.OK, changed.StatusCode);
    Assert.Equal(expected[1], SearchId(Assert.Single((await SearchPage(actor, filter + "&limit=1&cursor=" + encoded)).Items)));
    foreach (var invalid in new[] { filter + "&limit=2&cursor=" + encoded,
        filter + "&limit=1&sort=date-asc&cursor=" + encoded,
        filter.Replace("q=alpha", "q=new") + "&limit=1&cursor=" + encoded,
        filter + "&limit=1&cursor=" + Uri.EscapeDataString((first.Next![0] == 'A' ? "B" : "A") + first.Next[1..]) })
    {
      using var rejected = await actor.Send(HttpMethod.Get, "/search?" + invalid);
      await AssertProblem(rejected, HttpStatusCode.BadRequest, "cursor_invalid");
    }
    using (var rejected = await other.Send(HttpMethod.Get, "/search?" + filter + "&limit=1&cursor=" + encoded))
      await AssertProblem(rejected, HttpStatusCode.BadRequest, "cursor_invalid");
    foreach (var invalid in new[] { "mode=other", "sort=other", "q=a&q=b", "q=" + new string('a', 513),
        "topicId=not-a-uuid", "tagIds=not-a-uuid" })
    {
      using var rejected = await actor.Send(HttpMethod.Get, "/search?" + invalid);
      await AssertProblem(rejected, HttpStatusCode.BadRequest, "validation_failed");
    }
    Assert.Empty((await SearchPage(actor, "from=not-a-date")).Items);
    Assert.Empty((await SearchPage(actor, "from=2026-02-01&to=2026-01-01")).Items);
    Assert.Empty((await SearchPage(other, $"topicId={parent.Id}")).Items);
    Assert.Empty((await SearchPage(other, $"tagIds={firstTag.Id}")).Items);
    var ordered = (await SearchPage(actor, "sort=date-asc")).Items.Select(SearchId).ToArray();
    Assert.Equal(outside, ordered[0]);
    Assert.Equal(a, ordered[1]);
    Assert.Equal(new[] { b, c }.Order(), ordered.Skip(2));
    var descending = (await SearchPage(actor, "sort=date-desc")).Items.Select(SearchId).ToArray();
    Assert.Equal(new[] { b, c }.Order(), descending.Take(2));
    Assert.Equal(new[] { a, outside }, descending.Skip(2));
    foreach (var sort in new[] { "title", "date-asc", "date-desc" })
    {
      var path = "sort=" + sort;
      var unpaged = (await SearchPage(actor, path)).Items.Select(SearchId).ToArray();
      var accumulated = new List<Guid>();
      string? next = null;
      do
      {
        var page = await SearchPage(actor, path + "&limit=1" + (next is null ? "" : "&cursor=" + Uri.EscapeDataString(next)));
        accumulated.Add(SearchId(Assert.Single(page.Items)));
        next = page.Next;
        Assert.InRange(accumulated.Count, 1, 4);
      } while (next is not null);
      Assert.Equal(unpaged, accumulated);
    }
    Assert.DoesNotContain(deleted, ordered);
    Assert.DoesNotContain(foreign, ordered);
    Assert.Equal(foreign, SearchId(Assert.Single((await SearchPage(other, "q=alpha")).Items)));
    using var anon = TestClient(host);
    using var denied = await anon.GetAsync("/api/v1/search");
    Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
  }
}
