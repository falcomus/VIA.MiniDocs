using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
  [Fact]
  public async Task PendingImportPersistsMetadataAndPagesAndDiscardIsScopedAndVersioned()
  {
    await using var database = await CreateDatabaseAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var foreign = Guid.NewGuid();
    await CreateUserAsync(database, "pending-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "pending-other", password, activeWorkspace: foreign);
    var first = await InsertMetadataDocumentAsync(database, workspace, "First");
    var second = await InsertMetadataDocumentAsync(database, workspace, "Second");
    var other = await InsertMetadataDocumentAsync(database, foreign, "Other");
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.documents SET file_name = 'Example.PDF' WHERE id IN ({first}, {second}, {other})
        """);
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "pending-owner", password);
    var outsider = await MetadataLogin(otherClient, "pending-other", password);
    const string collection = "/pending-transcripts";
    var input = new { fileName = "example.pdf", sourceName = "import.md",
        meta = new { date = "2026-11-30", topic = "Forschung", title = "Ein Titel", tags = "A, B" },
        pages = new[] { new { page = 2, text = "Zweite Seite" }, new { page = 1, text = "Ärger" } } };
    using (var csrf = await actor.Send(HttpMethod.Post, collection, input, csrf: false))
      await AssertProblem(csrf, HttpStatusCode.Forbidden, "antiforgery_invalid");
    using var created = await actor.Send(HttpMethod.Post, collection, input);
    Assert.Equal(HttpStatusCode.Created, created.StatusCode);
    var body = await created.Content.ReadFromJsonAsync<JsonElement>();
    var id = body.GetProperty("id").GetGuid();
    var path = $"{collection}/{id:D}";
    var etag = created.Headers.ETag!.Tag;
    Assert.Equal($"/api/v1{path}", created.Headers.Location!.OriginalString);
    Assert.Equal(etag, body.GetProperty("etag").GetString());
    Assert.Equal("pending", body.GetProperty("status").GetString());
    Assert.Equal("Ein Titel", body.GetProperty("meta").GetProperty("title").GetString());
    Assert.Equal(new[] { first, second }.Order(), body.GetProperty("candidateDocumentIds").EnumerateArray().Select(e => e.GetGuid()).Order());
    Assert.Equal("import.md", body.GetProperty("sourceName").GetString());
    var read = await MetadataRead(actor, path);
    Assert.Equal(etag, read.Etag);
    var head = await database.PendingTranscripts.ObserveAllWorkspaces().AsNoTracking().SingleAsync(p => p.Id == id);
    Assert.Equal("2026-11-30", head.MetaDate);
    Assert.Equal("Forschung", head.MetaTopic);
    Assert.Equal("A, B", head.MetaTags);
    Assert.Equal(new[] { "Ärger", "Zweite Seite" }, await database.PendingTranscriptPages.ObserveAllWorkspaces().AsNoTracking()
        .Where(p => p.PendingId == id).OrderBy(p => p.PageNo).Select(p => p.Text).ToArrayAsync());
    Assert.Empty(await database.TranscriptPages.ObserveAllWorkspaces().ToListAsync());
    using (var denied = await outsider.Send(HttpMethod.Get, path)) Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var denied = await outsider.Send(HttpMethod.Delete, path, etag: etag)) Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var absent = await actor.Send(HttpMethod.Delete, path)) Assert.Equal((HttpStatusCode)428, absent.StatusCode);
    using (var stale = await actor.Send(HttpMethod.Delete, path, etag: "\"0000000000000002\""))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    using (var duplicate = await actor.Send(HttpMethod.Post, collection, new { input.fileName, input.meta,
        pages = new[] { new { page = 1, text = "x" }, new { page = 1, text = "y" } } }))
      Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
    using (var invalid = await actor.Send(HttpMethod.Post, collection, new { input.fileName, input.meta,
        pages = new[] { new { page = 1, text = "a\0b" } } })) Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    using (var large = await actor.Send(HttpMethod.Post, collection, new { input.fileName, input.meta,
        pages = new[] { new { page = 1, text = new string('x', 1024 * 1024 + 1) } } }))
      Assert.Equal(HttpStatusCode.RequestEntityTooLarge, large.StatusCode);
    using (var totalTooLarge = await actor.Send(HttpMethod.Post, collection, new { input.fileName, input.meta,
        pages = Enumerable.Range(1, 10).Select(page => new { page, text = new string('x', 1024 * 1024) }).ToArray() }))
      Assert.Equal(HttpStatusCode.RequestEntityTooLarge, totalTooLarge.StatusCode);
    Assert.Single(await database.PendingTranscripts.ObserveAllWorkspaces().AsNoTracking().ToListAsync());
    using var next = await actor.Send(HttpMethod.Post, collection, input);
    Assert.Equal(HttpStatusCode.Created, next.StatusCode);
    using var list = await actor.Send(HttpMethod.Get, collection + "?limit=1");
    Assert.Equal(HttpStatusCode.OK, list.StatusCode);
    var listBody = await list.Content.ReadFromJsonAsync<JsonElement>();
    var cursor = listBody.GetProperty("nextCursor").GetString();
    Assert.False(string.IsNullOrEmpty(cursor));
    Assert.Single(listBody.GetProperty("items").EnumerateArray());
    using var wrongCursor = await outsider.Send(HttpMethod.Get, collection + "?limit=1&cursor=" + Uri.EscapeDataString(cursor!));
    Assert.Equal(HttpStatusCode.BadRequest, wrongCursor.StatusCode);
    using var remaining = await actor.Send(HttpMethod.Get, collection + "?limit=1&cursor=" + Uri.EscapeDataString(cursor!));
    Assert.Equal(HttpStatusCode.OK, remaining.StatusCode);
    Assert.Single((await remaining.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("items").EnumerateArray());
    using var removed = await actor.Send(HttpMethod.Delete, path, etag: etag);
    Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
    var terminal = await MetadataRead(actor, path);
    Assert.Equal("discarded", terminal.Body.GetProperty("status").GetString());
    Assert.NotEqual(etag, terminal.Etag);
    Assert.Empty(terminal.Body.GetProperty("candidateDocumentIds").EnumerateArray());
    head = await database.PendingTranscripts.ObserveAllWorkspaces().AsNoTracking().SingleAsync(p => p.Id == id);
    Assert.Equal(PendingTranscriptStatus.Discarded, head.Status);
    Assert.Null(head.SourceName);
    Assert.Null(head.MetaDate);
    Assert.Null(head.MetaTopic);
    Assert.Null(head.MetaTitle);
    Assert.Null(head.MetaTags);
    Assert.False(await database.PendingTranscriptPages.ObserveAllWorkspaces().AnyAsync(p => p.PendingId == id));
    using var listed = await actor.Send(HttpMethod.Get, collection);
    Assert.Equal(HttpStatusCode.OK, listed.StatusCode);
    Assert.Single((await listed.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("items").EnumerateArray());
    using var repeat = await actor.Send(HttpMethod.Delete, path, etag: terminal.Etag);
    Assert.Equal(HttpStatusCode.Conflict, repeat.StatusCode);
  }

  private static async Task<HttpResponseMessage> AssignPending(MetadataActor actor, Guid pending, Guid document,
      string? pendingEtag, string? transcriptEtag, string action = "replace", bool csrf = true)
  {
    using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/pending-transcripts/{pending:D}/assign");
    AddCookies(request, actor.Session, actor.CsrfCookie);
    if (csrf) request.Headers.Add(Header, actor.Token);
    if (pendingEtag is not null) request.Headers.TryAddWithoutValidation("If-Match", pendingEtag);
    if (transcriptEtag is not null) request.Headers.TryAddWithoutValidation("X-Transcript-If-Match", transcriptEtag);
    request.Content = JsonContent.Create(new { documentId = document, conflictAction = action });
    return await actor.Client.SendAsync(request);
  }

  [Fact]
  public async Task PendingAssignmentCyclesTwelveTagColorsWithoutChangingExistingColors()
  {
    await using var database = await CreateDatabaseAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "palette-owner", password, activeWorkspace: workspace);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Palette");
    await database.Database.ExecuteSqlInterpolatedAsync($"UPDATE minidocs.documents SET file_name = 'Palette.pdf' WHERE id = {document}");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "palette-owner", password);
    await MetadataCreate(actor, "/tags", new { name = "Existing", description = "existing", color = "#123456" });
    string[] palette = ["#2e7d4f", "#b7791f", "#c0392b", "#2b6cb0", "#2c7a7b", "#6b46c1",
        "#d53f8c", "#4a5568", "#9c4221", "#2f855a", "#225b79", "#b54708"];
    var names = Enumerable.Range(0, 13).Select(i => $"Import {i}").ToArray();
    var created = await MetadataCreate(actor, "/pending-transcripts", new {
        fileName = "Palette.pdf", sourceName = "palette.md",
        meta = new { tags = string.Join("; ", names.Prepend("Existing")) },
        pages = new[] { new { page = 1, text = "Text" } }
    });
    var transcript = await MetadataRead(actor, $"/documents/{document:D}/transcript");
    using var assigned = await AssignPending(actor, created.Id, document, created.Etag, transcript.Etag, "only_unique");
    Assert.Equal(HttpStatusCode.OK, assigned.StatusCode);
    var tags = await database.Tags.ObserveAllWorkspaces().AsNoTracking()
        .Where(t => t.WorkspaceId == workspace).ToDictionaryAsync(t => t.Name, t => t.Color);
    Assert.Equal(14, tags.Count);
    Assert.Equal("#123456", tags["Existing"]);
    for (var i = 0; i < names.Length; i++) Assert.Equal(palette[(i + 1) % palette.Length], tags[names[i]]);
  }

  [Fact]
  public async Task PendingAssignmentRequiresBothVersionsAndAppliesMetadataAtomically()
  {
    await using var database = await CreateDatabaseAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var foreign = Guid.NewGuid();
    await CreateUserAsync(database, "assign-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "assign-other", password, activeWorkspace: foreign);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Example");
    var second = await InsertMetadataDocumentAsync(database, workspace, "Custom title");
    var other = await InsertMetadataDocumentAsync(database, foreign, "Example");
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.documents SET file_name = 'Example.PDF' WHERE id IN ({document}, {second}, {other})
        """);
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var outsiderClient = TestClient(host);
    var actor = await MetadataLogin(client, "assign-owner", password);
    var outsider = await MetadataLogin(outsiderClient, "assign-other", password);
    var existingTag = await MetadataCreate(actor, "/tags", new { name = "A", description = "existing", color = "#123456" });
    var input = new { fileName = "example.pdf", sourceName = "import.md",
        meta = new { date = "2026-11-30", topic = "Forschung", title = "New title", tags = "a; B; b" },
        pages = new[] { new { page = 1, text = "Ärger" } } };
    var created = await MetadataCreate(actor, "/pending-transcripts", input);
    var original = await MetadataRead(actor, $"/documents/{document:D}/transcript");
    var secondOriginal = await MetadataRead(actor, $"/documents/{second:D}/transcript");
    using (var missing = await AssignPending(actor, created.Id, document, null, original.Etag))
      Assert.Equal((HttpStatusCode)428, missing.StatusCode);
    using (var missing = await AssignPending(actor, created.Id, document, created.Etag, null))
      Assert.Equal((HttpStatusCode)428, missing.StatusCode);
    using (var weak = await AssignPending(actor, created.Id, document, created.Etag, "W/" + original.Etag))
      Assert.Equal(HttpStatusCode.BadRequest, weak.StatusCode);
    using (var stale = await AssignPending(actor, created.Id, document, created.Etag, "\"stale\""))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    using (var stale = await AssignPending(actor, created.Id, document, "\"stale\"", original.Etag))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    using (var denied = await AssignPending(outsider, created.Id, other, created.Etag, original.Etag))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var denied = await AssignPending(actor, created.Id, other, created.Etag, original.Etag))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var denied = await AssignPending(actor, created.Id, document, created.Etag, original.Etag, csrf: false))
      Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
    Assert.Empty(await database.TranscriptPages.ObserveAllWorkspaces().AsNoTracking().ToListAsync());

    using (var ambiguous = await AssignPending(actor, created.Id, document, created.Etag, original.Etag, "only_unique"))
      Assert.Equal(HttpStatusCode.Conflict, ambiguous.StatusCode);
    Assert.Empty(await database.TranscriptPages.ObserveAllWorkspaces().AsNoTracking().ToListAsync());

    // Explicit choice resolves two same-name candidates. Only one concurrent claim can consume the pending payload.
    var race = await Task.WhenAll(
        AssignPending(actor, created.Id, document, created.Etag, original.Etag),
        AssignPending(actor, created.Id, second, created.Etag, secondOriginal.Etag));
    using var first = race[0];
    using var competing = race[1];
    var winner = Assert.Single(race, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(race, response => response.StatusCode == HttpStatusCode.PreconditionFailed);
    var assignedId = ReferenceEquals(winner, first) ? document : second;
    var untouchedId = assignedId == document ? second : document;
    var result = await winner.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal("matched", result.GetProperty("pending").GetProperty("status").GetString());
    Assert.Equal(winner.Headers.ETag!.Tag, result.GetProperty("pending").GetProperty("etag").GetString());
    Assert.Equal("Forschung", result.GetProperty("sourceMeta").GetProperty("topic").GetString());
    Assert.Contains("topic_not_applied", result.GetProperty("warnings").EnumerateArray().Select(e => e.GetString()));
    Assert.Equal("import.md", result.GetProperty("sourceName").GetString());
    var saved = await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == assignedId);
    Assert.Equal(assignedId == document ? "New title" : "Custom title", saved.Title);
    Assert.Equal(new DateOnly(2026, 11, 30), saved.DocumentDate);
    Assert.True(saved.TranscriptPresent);
    Assert.False(saved.TranscriptEdited);
    Assert.Equal(1L, saved.TranscriptRevision);
    var metadata = await MetadataRead(actor, $"/documents/{assignedId:D}");
    Assert.Equal("available", metadata.Body.GetProperty("document").GetProperty("transcriptStatus").GetString());
    var read = await MetadataRead(actor, $"/documents/{assignedId:D}/transcript");
    Assert.Equal(result.GetProperty("transcriptEtag").GetString(), read.Etag);
    Assert.Equal("Ärger", read.Body.GetProperty("pages")[0].GetProperty("text").GetString());
    var links = await database.DocumentTags.ObserveAllWorkspaces().AsNoTracking().Where(t => t.DocumentId == assignedId).ToListAsync();
    Assert.Equal(2, links.Count);
    Assert.Contains(links, t => t.TagId == existingTag.Id);
    Assert.Equal(2, await database.Tags.ObserveAllWorkspaces().CountAsync(t => t.WorkspaceId == workspace));
    Assert.Empty(await database.DocumentTags.ObserveAllWorkspaces().Where(t => t.DocumentId == untouchedId).ToListAsync());
    Assert.False((await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == untouchedId)).TranscriptPresent);
    Assert.False((await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == other)).TranscriptPresent);
    var head = await database.PendingTranscripts.ObserveAllWorkspaces().AsNoTracking().SingleAsync(p => p.Id == created.Id);
    Assert.Equal(PendingTranscriptStatus.Matched, head.Status);
    Assert.Null(head.MetaTitle);
    Assert.Null(head.MetaTags);
    Assert.Empty(await database.PendingTranscriptPages.ObserveAllWorkspaces().AsNoTracking().ToListAsync());

    var newer = await MetadataCreate(actor, "/pending-transcripts", input);
    using (var cancel = await AssignPending(actor, newer.Id, assignedId, newer.Etag, read.Etag, "cancel"))
      Assert.Equal(HttpStatusCode.Conflict, cancel.StatusCode);
    Assert.Equal("pending", (await MetadataRead(actor, $"/pending-transcripts/{newer.Id:D}")).Body.GetProperty("status").GetString());
    // The other same-name document can be explicitly selected without replacing a transcript.
    var untouched = await MetadataRead(actor, $"/documents/{untouchedId:D}/transcript");
    using var assignedSecond = await AssignPending(actor, newer.Id, untouchedId, newer.Etag, untouched.Etag, "cancel");
    Assert.Equal(HttpStatusCode.OK, assignedSecond.StatusCode);
    var secondSaved = await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == untouchedId);
    Assert.Equal(untouchedId == document ? "New title" : "Custom title", secondSaved.Title);
    Assert.Equal(new DateOnly(2026, 11, 30), secondSaved.DocumentDate);
    Assert.Equal(2, await database.Tags.ObserveAllWorkspaces().CountAsync(t => t.WorkspaceId == workspace));

  }

  [Fact]
  public async Task AutomaticPendingAssignmentRechecksCanonicalCollisionAfterWorkspaceLock()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var foreign = Guid.NewGuid();
    await CreateUserAsync(database, "canonical-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "canonical-other", password, activeWorkspace: foreign);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Ärger");
    var foreignDocument = await InsertMetadataDocumentAsync(database, foreign, "Ärger");
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.documents SET file_name = 'Ärger.PDF' WHERE id IN ({document}, {foreignDocument})
        """);
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "canonical-owner", password);
    var outsider = await MetadataLogin(otherClient, "canonical-other", password);
    var input = new { fileName = "a\u0308RGER.pdf", meta = new { title = "Importtitel" },
        pages = new[] { new { page = 1, text = "Original" } } };
    var foreignPending = await MetadataCreate(outsider, "/pending-transcripts", input);
    var pending = await MetadataCreate(actor, "/pending-transcripts", input);
    var pendingPath = $"/pending-transcripts/{pending.Id:D}";
    var docPath = $"/documents/{document:D}";
    var candidates = (await MetadataRead(actor, pendingPath)).Body.GetProperty("candidateDocumentIds");
    Assert.Equal(document, Assert.Single(candidates.EnumerateArray()).GetGuid());
    var originalDocument = await MetadataRead(actor, docPath);
    var originalTranscript = await MetadataRead(actor, docPath + "/transcript");

    await using var writer = fixture.CreateRuntimePeer(database);
    var observeLock = new ObserveSql("minidocs.command_d6_lock");
    using var contenderHost = CreateHost(runtime, keys, observeLock);
    using var contenderClient = TestClient(contenderHost);
    var contenderActor = await MetadataLogin(contenderClient, "canonical-owner", password);
    var duplicate = Guid.NewGuid();
    await using (var held = await writer.Database.BeginTransactionAsync())
    {
      Assert.True(await TranscriptPersistence.TryCreatePendingAsync(writer, workspace, duplicate, "ÄRGER.pdf",
          null, null, null, null, null, [1], ["Konkurrenz"]));
      var contender = AssignPending(contenderActor, pending.Id, document, pending.Etag, originalTranscript.Etag, "only_unique");
      try
      {
        var pid = await observeLock.Pid.Task.WaitAsync(TimeSpan.FromSeconds(8));
        await PostgresWait.ForBlockedAsync(database, pid, contender);
        await held.CommitAsync();
      }
      catch
      {
        await held.RollbackAsync();
        using var abandoned = await contender;
        throw;
      }
      using var rejected = await contender;
      Assert.Equal(HttpStatusCode.Conflict, rejected.StatusCode);
    }

    Assert.Equal(originalDocument.Etag, (await MetadataRead(actor, docPath)).Etag);
    Assert.Equal(originalTranscript.Etag, (await MetadataRead(actor, docPath + "/transcript")).Etag);
    Assert.Empty(await database.TranscriptPages.ObserveAllWorkspaces().AsNoTracking().ToListAsync());
    Assert.Equal(3, await database.PendingTranscriptPages.ObserveAllWorkspaces().CountAsync());
    var duplicatePath = $"/pending-transcripts/{duplicate:D}";
    using (var discarded = await actor.Send(HttpMethod.Delete, duplicatePath, etag: (await MetadataRead(actor, duplicatePath)).Etag))
      Assert.Equal(HttpStatusCode.NoContent, discarded.StatusCode);
    using (var matched = await AssignPending(actor, pending.Id, document, pending.Etag, originalTranscript.Etag, "only_unique"))
      Assert.Equal(HttpStatusCode.OK, matched.StatusCode);

    var saved = await MetadataRead(actor, docPath + "/transcript");
    var replacement = await MetadataCreate(actor, "/pending-transcripts",
        new { input.fileName, input.meta, pages = new[] { new { page = 1, text = "Ersatz" } } });
    using (var rejected = await AssignPending(actor, replacement.Id, document, replacement.Etag, saved.Etag, "only_unique"))
      Assert.Equal(HttpStatusCode.Conflict, rejected.StatusCode);
    Assert.Equal("Original", (await database.TranscriptPages.ObserveAllWorkspaces().AsNoTracking().SingleAsync()).Text);
    using (var replaced = await AssignPending(actor, replacement.Id, document, replacement.Etag, saved.Etag, "replace"))
      Assert.Equal(HttpStatusCode.OK, replaced.StatusCode);
    Assert.Equal("Ersatz", (await database.TranscriptPages.ObserveAllWorkspaces().AsNoTracking().SingleAsync()).Text);
    Assert.Equal(foreignPending.Id, (await database.PendingTranscriptPages.ObserveAllWorkspaces().AsNoTracking().SingleAsync()).PendingId);
    Assert.Equal(2L, (await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == document)).TranscriptRevision);
    Assert.False((await database.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == foreignDocument)).TranscriptPresent);
  }

  [Fact]
  public async Task PendingAssignmentRetainsPayloadAndMetadataOnRejectedOrFailedAssignment()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "assign-rollback", password, activeWorkspace: workspace);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Example");
    await database.Database.ExecuteSqlInterpolatedAsync($"UPDATE minidocs.documents SET file_name = 'Example.pdf' WHERE id = {document}");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "assign-rollback", password);
    var docPath = $"/documents/{document:D}";
    var original = await MetadataRead(actor, docPath);
    var transcript = await MetadataRead(actor, docPath + "/transcript");
    var meta = new { date = "2026-11-30", title = "Imported title", tags = "New tag" };
    var tooManyPages = await MetadataCreate(actor, "/pending-transcripts", new { fileName = "example.pdf", meta,
        pages = new[] { new { page = 2, text = "Outside range" } } });
    using (var rejected = await AssignPending(actor, tooManyPages.Id, document, tooManyPages.Etag, transcript.Etag))
      Assert.Equal(HttpStatusCode.Conflict, rejected.StatusCode);
    var valid = await MetadataCreate(actor, "/pending-transcripts", new { fileName = "example.pdf", meta,
        pages = new[] { new { page = 1, text = "Original import" } } });
    var invalid = await MetadataCreate(actor, "/pending-transcripts", new { fileName = "example.pdf",
        meta = new { title = new string('x', 256), tags = "Never created" },
        pages = new[] { new { page = 1, text = "Invalid title import" } } });
    using (var rejected = await AssignPending(actor, invalid.Id, document, invalid.Etag, transcript.Etag))
      await AssertProblem(rejected, HttpStatusCode.Conflict, "pending_metadata_invalid");
    // Fail after all document metadata writes and after assignment has deleted the source pages.
    await database.Database.ExecuteSqlRawAsync("""
        CREATE FUNCTION minidocs.test_pending_metadata_fault() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
        BEGIN
          IF NEW.status = 'matched' THEN RAISE EXCEPTION 'Injected pending assignment failure'; END IF;
          RETURN NEW;
        END;
        $$;
        CREATE TRIGGER test_pending_metadata_fault BEFORE UPDATE ON minidocs.pending_transcripts
          FOR EACH ROW EXECUTE FUNCTION minidocs.test_pending_metadata_fault()
        """);
    using (var failed = await AssignPending(actor, valid.Id, document, valid.Etag, transcript.Etag))
      await AssertProblem(failed, HttpStatusCode.ServiceUnavailable, "dependency_unavailable");
    var unchanged = await MetadataRead(actor, docPath);
    Assert.Equal(original.Etag, unchanged.Etag);
    Assert.Equal(original.Body.GetRawText(), unchanged.Body.GetRawText());
    Assert.Equal(transcript.Etag, (await MetadataRead(actor, docPath + "/transcript")).Etag);
    Assert.Empty(await database.Tags.ObserveAllWorkspaces().AsNoTracking().ToListAsync());
    Assert.Empty(await database.DocumentTags.ObserveAllWorkspaces().AsNoTracking().ToListAsync());
    var retained = await database.PendingTranscripts.ObserveAllWorkspaces().AsNoTracking().SingleAsync(p => p.Id == valid.Id);
    Assert.Equal(PendingTranscriptStatus.Pending, retained.Status);
    Assert.Equal("Imported title", retained.MetaTitle);
    Assert.Equal("Original import", (await database.PendingTranscriptPages.ObserveAllWorkspaces().AsNoTracking()
        .SingleAsync(p => p.PendingId == valid.Id)).Text);
  }
}
