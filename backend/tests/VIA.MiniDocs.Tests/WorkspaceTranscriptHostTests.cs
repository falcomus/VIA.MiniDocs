using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using VIA.MiniDocs.Api.Security;
using VIA.MiniDocs.Infrastructure;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
  [Fact]
  public async Task TranscriptPageWritesRequireAggregateVersionAndRespectWorkspace()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var otherWorkspace = Guid.NewGuid();
    await CreateUserAsync(database, "transcript-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "transcript-other", password, activeWorkspace: otherWorkspace);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Document");
    var foreign = await InsertMetadataDocumentAsync(database, otherWorkspace, "Foreign");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    var anon = await GetAntiforgeryAsync(client);
    var session = Cookie(await LoginAsync(client, "transcript-owner", password, anon.Cookie, anon.Token), SessionName);
    var csrf = await GetAntiforgeryAsync(client, session);
    async Task<HttpResponseMessage> Request(HttpMethod method, Guid id, object? body = null, string? etag = null)
    {
      using var request = new HttpRequestMessage(method, $"/api/v1/documents/{id}/transcript" +
          (method == HttpMethod.Put || method == HttpMethod.Delete ? "/pages/1" : ""));
      AddCookies(request, session, csrf.Cookie);
      if (method != HttpMethod.Get) request.Headers.Add(Header, csrf.Token);
      if (body is not null) request.Content = JsonContent.Create(body);
      if (etag is not null) request.Headers.TryAddWithoutValidation("If-Match", etag);
      return await client.SendAsync(request);
    }
    async Task<JsonElement> Metadata(Guid id)
    {
      using var request = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/documents/{id}");
      AddCookies(request, session, csrf.Cookie);
      using var response = await client.SendAsync(request);
      Assert.Equal(HttpStatusCode.OK, response.StatusCode);
      return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("document");
    }
    Assert.Equal("missing", (await Metadata(document)).GetProperty("transcriptStatus").GetString());
    using var initial = await Request(HttpMethod.Get, document);
    Assert.Equal(HttpStatusCode.OK, initial.StatusCode);
    var original = initial.Headers.ETag!.Tag;
    Assert.False((await initial.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("present").GetBoolean());
    using var missing = await Request(HttpMethod.Put, document, new { text = "Text" });
    Assert.Equal((HttpStatusCode)428, missing.StatusCode);
    using var write = await Request(HttpMethod.Put, document, new { text = "Text" }, original);
    Assert.Equal(HttpStatusCode.OK, write.StatusCode);
    Assert.NotEqual(original, write.Headers.ETag!.Tag);
    var summary = await Metadata(document);
    Assert.Equal("edited", summary.GetProperty("transcriptStatus").GetString());
    Assert.False(summary.TryGetProperty("pages", out _));
    using (var listRequest = new HttpRequestMessage(HttpMethod.Get, "/api/v1/documents"))
    {
      AddCookies(listRequest, session, csrf.Cookie);
      using var list = await client.SendAsync(listRequest);
      Assert.Equal(HttpStatusCode.OK, list.StatusCode);
      var items = (await list.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("items");
      var own = Assert.Single(items.EnumerateArray());
      Assert.Equal(document, own.GetProperty("document").GetProperty("id").GetGuid());
      Assert.Equal("edited", own.GetProperty("document").GetProperty("transcriptStatus").GetString());
    }
    using var same = await Request(HttpMethod.Put, document, new { text = "Text" }, write.Headers.ETag.Tag);
    Assert.Equal(HttpStatusCode.OK, same.StatusCode);
    Assert.Equal(write.Headers.ETag.Tag, same.Headers.ETag!.Tag);
    using var invalid = await Request(HttpMethod.Put, document, new { text = "a\0b" }, write.Headers.ETag.Tag);
    Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    using var stale = await Request(HttpMethod.Put, document, new { text = "Other" }, original);
    Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    using var crossTenant = await Request(HttpMethod.Get, foreign);
    Assert.Equal(HttpStatusCode.NotFound, crossTenant.StatusCode);
    using var foreignWrite = await Request(HttpMethod.Put, foreign, new { text = "Private" }, original);
    Assert.Equal(HttpStatusCode.NotFound, foreignWrite.StatusCode);
    using var unchanged = await Request(HttpMethod.Get, document);
    Assert.Equal("Text", (await unchanged.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("pages")[0].GetProperty("text").GetString());
    using var remove = await Request(HttpMethod.Delete, document, etag: write.Headers.ETag.Tag);
    Assert.Equal(HttpStatusCode.NoContent, remove.StatusCode);
    using var afterRemove = await Request(HttpMethod.Get, document);
    Assert.Empty((await afterRemove.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("pages").EnumerateArray());
    Assert.NotEqual(write.Headers.ETag.Tag, afterRemove.Headers.ETag!.Tag);
    // Deleting one or the last page does not delete the transcript aggregate under the existing API.
    Assert.Equal("edited", (await Metadata(document)).GetProperty("transcriptStatus").GetString());
  }

  [Fact]
  public async Task ReplaceAllIsAtomicVersionedLiteralAndWorkspaceScoped()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var foreignWorkspace = Guid.NewGuid();
    await CreateUserAsync(database, "replace-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "replace-other", password, activeWorkspace: foreignWorkspace);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Own document");
    var foreign = await InsertMetadataDocumentAsync(database, foreignWorkspace, "Foreign document");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "replace-owner", password);
    var other = await MetadataLogin(otherClient, "replace-other", password);
    var docPath = $"/documents/{document}";
    var path = docPath + "/transcript";
    var initialDocument = await MetadataRead(actor, docPath);
    using (var resize = await actor.Send(HttpMethod.Put, docPath + "/page-count",
        new { pageCount = 3, source = "viewer" }, initialDocument.Etag))
      Assert.Equal(HttpStatusCode.OK, resize.StatusCode);
    var initial = await MetadataRead(actor, path);
    using (var absent = await actor.Send(HttpMethod.Post, path + "/replace-all",
        new { query = "missing", replacement = "new" }, initial.Etag))
    {
      Assert.Equal(HttpStatusCode.OK, absent.StatusCode);
      Assert.Equal(initial.Etag, absent.Headers.ETag!.Tag);
      var body = await absent.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal(0, body.GetProperty("replacements").GetInt32());
      Assert.False(body.GetProperty("transcript").GetProperty("present").GetBoolean());
    }
    using var first = await actor.Send(HttpMethod.Put, path + "/pages/1", new { text = "a.a A.A ä.ä" }, initial.Etag);
    Assert.Equal(HttpStatusCode.OK, first.StatusCode);
    using var second = await actor.Send(HttpMethod.Put, path + "/pages/2", new { text = "A.a a.a" }, first.Headers.ETag!.Tag);
    Assert.Equal(HttpStatusCode.OK, second.StatusCode);
    var version = second.Headers.ETag!.Tag;
    var command = new { query = "a.a", replacement = "$&" };
    using (var noMatch = await actor.Send(HttpMethod.Post, path + "/replace-all", command))
      Assert.Equal((HttpStatusCode)428, noMatch.StatusCode);
    using (var noCsrf = await actor.Send(HttpMethod.Post, path + "/replace-all", command, version, csrf: false))
      await AssertProblem(noCsrf, HttpStatusCode.Forbidden, "antiforgery_invalid");
    using (var denied = await other.Send(HttpMethod.Post, path + "/replace-all", command, version))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var foreignWrite = await actor.Send(HttpMethod.Post, $"/documents/{foreign}/transcript/replace-all", command, version))
      Assert.Equal(HttpStatusCode.NotFound, foreignWrite.StatusCode);
    using (var invalid = await actor.Send(HttpMethod.Post, path + "/replace-all", new { query = "", replacement = "x" }, version))
      Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    using (var tooLong = await actor.Send(HttpMethod.Post, path + "/replace-all",
        new { query = "x", replacement = new string('a', 4097) }, version))
      Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
    using (var stale = await actor.Send(HttpMethod.Post, path + "/replace-all", command, initial.Etag))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);

    using var replaced = await actor.Send(HttpMethod.Post, path + "/replace-all", command, version);
    Assert.Equal(HttpStatusCode.OK, replaced.StatusCode);
    var replacedTag = replaced.Headers.ETag!.Tag;
    Assert.Equal($"\"{Convert.ToInt64(version.Trim('"'), 16) + 1:x16}\"", replacedTag);
    var result = await replaced.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal(4, result.GetProperty("replacements").GetInt32());
    var transcript = result.GetProperty("transcript");
    Assert.True(transcript.GetProperty("edited").GetBoolean());
    Assert.Equal("$& $& ä.ä", transcript.GetProperty("pages")[0].GetProperty("text").GetString());
    Assert.Equal("$& $&", transcript.GetProperty("pages")[1].GetProperty("text").GetString());
    var read = await MetadataRead(actor, path);
    Assert.Equal(replacedTag, read.Etag);
    Assert.Equal(transcript.GetRawText(), read.Body.GetRawText());
    Assert.Equal("edited", (await MetadataRead(actor, docPath)).Body.GetProperty("document").GetProperty("transcriptStatus").GetString());
    using (var unchanged = await actor.Send(HttpMethod.Post, path + "/replace-all",
        new { query = "$&", replacement = "$&" }, replacedTag))
    {
      Assert.Equal(HttpStatusCode.OK, unchanged.StatusCode);
      Assert.Equal(replacedTag, unchanged.Headers.ETag!.Tag);
      Assert.Equal(4, (await unchanged.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("replacements").GetInt32());
    }

    // Both operations use the same aggregate version. Inserting a page must not be lost by replace-all.
    var race = await Task.WhenAll(
        actor.Send(HttpMethod.Post, path + "/replace-all", new { query = "$&", replacement = "x" }, replacedTag),
        actor.Send(HttpMethod.Put, path + "/pages/3", new { text = "$&" }, replacedTag));
    using var replaceRace = race[0];
    using var insertRace = race[1];
    Assert.Single(race, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(race, response => response.StatusCode == HttpStatusCode.PreconditionFailed);
    var afterRace = await MetadataRead(actor, path);
    Assert.Equal((replaceRace.StatusCode == HttpStatusCode.OK ? replaceRace : insertRace).Headers.ETag!.Tag, afterRace.Etag);
    var pages = afterRace.Body.GetProperty("pages");
    if (insertRace.StatusCode == HttpStatusCode.OK)
    {
      Assert.Equal(3, pages.GetArrayLength());
      Assert.Equal("$&", pages[2].GetProperty("text").GetString());
      Assert.Equal("$& $& ä.ä", pages[0].GetProperty("text").GetString());
    }
    else
    {
      Assert.Equal(2, pages.GetArrayLength());
      Assert.Equal("x x ä.ä", pages[0].GetProperty("text").GetString());
      Assert.Equal("x x", pages[1].GetProperty("text").GetString());
    }

    using var small = await actor.Send(HttpMethod.Put, path + "/pages/1", new { text = "z" }, afterRace.Etag);
    Assert.Equal(HttpStatusCode.OK, small.StatusCode);
    using var large = await actor.Send(HttpMethod.Put, path + "/pages/2", new { text = new string('z', 300) }, small.Headers.ETag!.Tag);
    Assert.Equal(HttpStatusCode.OK, large.StatusCode);
    var beforeOverflow = await MetadataRead(actor, path);
    using (var overflow = await actor.Send(HttpMethod.Post, path + "/replace-all",
        new { query = "z", replacement = new string('a', 4096) }, beforeOverflow.Etag))
      Assert.Equal(HttpStatusCode.Conflict, overflow.StatusCode);
    var afterOverflow = await MetadataRead(actor, path);
    Assert.Equal(beforeOverflow.Etag, afterOverflow.Etag);
    Assert.Equal(beforeOverflow.Body.GetRawText(), afterOverflow.Body.GetRawText());
  }
}

public sealed class TranscriptLiteralReplacementTests
{
  [Theory]
  [InlineData("aaa", "aa", "x", "xa", 1)]
  [InlineData("a.a A.A", "a.a", "$&", "$& $&", 2)]
  [InlineData("é É e e\u0301", "é", "x", "x x e e\u0301", 2)]
  [InlineData("S s ſ", "s", "x", "x x ſ", 2)]
  [InlineData("K k K", "k", "x", "x x K", 2)]
  [InlineData("Σ σ ς", "σ", "x", "x x x", 3)]
  [InlineData("\u1f80 \u1f88", "\u1f80", "x", "x \u1f88", 1)]
  [InlineData("𐐀 𐐨", "𐐨", "x", "𐐀 x", 1)]
  [InlineData("Text", "Text", "Text", "Text", 1)]
  [InlineData("abc", "x", "y", "abc", 0)]
  public void MatchesLegacyFrontendLiteralReplacement(string text, string query, string replacement,
      string expected, int count)
  {
    var result = WorkspaceMetadataHttp.ReplaceTranscriptLiteral(text, query, replacement);
    Assert.Equal(expected, result.Text);
    Assert.Equal(count, result.Replacements);
  }

  [Fact]
  public void RejectsUtf8ExpansionBeforeExceedingPageLimit()
  {
    const int limit = 1024 * 1024;
    var boundary = WorkspaceMetadataHttp.ReplaceTranscriptLiteral(new string('a', limit / 4), "a", "😀");
    Assert.NotNull(boundary.Text);
    Assert.Equal(limit, System.Text.Encoding.UTF8.GetByteCount(boundary.Text!));
    var oversized = WorkspaceMetadataHttp.ReplaceTranscriptLiteral(new string('a', limit / 4 + 1), "a", "😀");
    Assert.Null(oversized.Text);
  }
}
