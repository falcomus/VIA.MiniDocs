using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
  [Fact]
  public async Task TrashDeleteStatusReadsLeaseWithoutMutatingOperation()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "trash-status", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "trash-status-foreign", password, activeWorkspace: Guid.NewGuid());
    var document = await InsertMetadataDocumentAsync(database, workspace, "Status");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var foreignClient = TestClient(host);
    var actor = await MetadataLogin(client, "trash-status", password);
    var foreign = await MetadataLogin(foreignClient, "trash-status-foreign", password);
    var initial = await MetadataRead(actor, $"/documents/{document}");
    using var trash = await actor.Send(HttpMethod.Post, $"/documents/{document}/trash", etag: initial.Etag);
    Assert.Equal(HttpStatusCode.OK, trash.StatusCode);
    var operation = Guid.NewGuid();
    await using (var transaction = await database.Database.BeginTransactionAsync())
    {
      Assert.NotNull(await TrashPersistence.TryBeginPurgeAsync(database, workspace, document, 2,
          operation, Guid.NewGuid(), TimeSpan.FromMinutes(1)));
      await transaction.CommitAsync();
    }
    var before = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking()
        .SingleAsync(o => o.Id == operation);
    using (var denied = await foreign.Send(HttpMethod.Get, $"/trash/{document}/delete-status"))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var response = await actor.Send(HttpMethod.Get, $"/trash/{document}/delete-status"))
    {
      Assert.Equal(HttpStatusCode.OK, response.StatusCode);
      var body = await response.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal("delete_in_flight", body.GetProperty("state").GetString());
      Assert.Equal(operation, body.GetProperty("operationId").GetGuid());
      Assert.Equal(2, body.EnumerateObject().Count());
    }
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second' WHERE id = {operation}
        """);
    var expired = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.Id == operation);
    using (var response = await actor.Send(HttpMethod.Get, $"/trash/{document}/delete-status"))
    {
      Assert.Equal(HttpStatusCode.OK, response.StatusCode);
      var body = await response.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal("delete_unknown", body.GetProperty("state").GetString());
      Assert.Equal(operation, body.GetProperty("operationId").GetGuid());
    }
    var after = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.Id == operation);
    Assert.Equal(before.Version, expired.Version);
    Assert.Equal(expired.Version, after.Version);
    Assert.Equal(expired.State, after.State);
    Assert.Equal(expired.LeaseUntil, after.LeaseUntil);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET state = 'delete_unknown', lease_owner = NULL, lease_until = NULL WHERE id = {operation}
        """);
    using (var unknown = await actor.Send(HttpMethod.Get, $"/trash/{document}/delete-status"))
    {
      Assert.Equal(HttpStatusCode.OK, unknown.StatusCode);
      var unknownBody = await unknown.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal("delete_unknown", unknownBody.GetProperty("state").GetString());
      Assert.Equal(operation, unknownBody.GetProperty("operationId").GetGuid());
    }
    // Deliberately create a corrupt fixture only in this isolated test database.
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        ALTER TABLE minidocs.file_operations DISABLE TRIGGER USER;
        DELETE FROM minidocs.file_operations WHERE id = {operation};
        ALTER TABLE minidocs.file_operations ENABLE TRIGGER USER;
        """);
    using var missingOperation = await actor.Send(HttpMethod.Get, $"/trash/{document}/delete-status");
    Assert.Equal(HttpStatusCode.OK, missingOperation.StatusCode);
    var missingBody = await missingOperation.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal("delete_unknown", missingBody.GetProperty("state").GetString());
    Assert.Equal(JsonValueKind.Null, missingBody.GetProperty("operationId").ValueKind);
  }
  [Fact]
  public async Task AllD5RoutesRejectAnonymousAndAdminOnlyAccountsWithoutRemoteCalls()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    await CreateUserAsync(database, "d5-admin-only", password, admin: true);
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var id = Guid.NewGuid();
    var routes = new (HttpMethod Method, string Path)[]
    {
      (HttpMethod.Post, "/documents/uploads"), (HttpMethod.Get, $"/upload-requests/{id}"),
      (HttpMethod.Get, "/upload-requests/recovery"),
      (HttpMethod.Get, $"/operations/{id}"), (HttpMethod.Get, $"/documents/{id}/content"),
      (HttpMethod.Head, $"/documents/{id}/content"), (HttpMethod.Get, $"/documents/{id}/preview"),
      (HttpMethod.Put, $"/documents/{id}/page-count"), (HttpMethod.Post, $"/documents/{id}/trash"),
      (HttpMethod.Get, "/trash"), (HttpMethod.Post, $"/trash/{id}/restore"),
      (HttpMethod.Delete, $"/trash/{id}"), (HttpMethod.Get, $"/trash/{id}/operations/{id}")
    };
    foreach (var (method, path) in routes)
    {
      using var request = new HttpRequestMessage(method, "/api/v1" + path);
      using var response = await client.SendAsync(request);
      Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
    var admin = await MetadataLogin(client, "d5-admin-only", password);
    foreach (var (method, path) in routes)
    {
      using var response = await admin.Send(method, path);
      Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
    Assert.Equal(0, transport.Calls);
    Assert.Equal(0, transport.DeleteCalls);
  }

  [Fact]
  public async Task FileOperationStatusIsVisibleOnlyInItsOwnWorkspace()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-status-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "d5-status-other", password, activeWorkspace: Guid.NewGuid());
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace)
        .Select(t => t.Id).SingleAsync();
    var document = Guid.NewGuid();
    var operation = Guid.NewGuid();
    var request = Guid.NewGuid();
    await using var runtime = fixture.CreateRuntimePeer(database);
    var reserved = await LocalWriteTransaction.ExecuteAsync(runtime,
        token => OperationLeasePersistence.TryReserveUploadAsync(runtime, workspace, document, topic,
            operation, request, "Pending", DocumentKind.Note, token), value => value);
    Assert.Equal(LocalWriteStatus.Committed, reserved.Status);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-status-owner", password);
    var other = await MetadataLogin(otherClient, "d5-status-other", password);
    using (var candidate = await actor.Send(HttpMethod.Get, "/upload-requests/recovery"))
    {
      Assert.Equal(HttpStatusCode.OK, candidate.StatusCode);
      Assert.Equal(request, (await candidate.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestId").GetGuid());
    }
    using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    var body = await status.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal("prepared", body.GetProperty("state").GetString());
    Assert.Equal(document, body.GetProperty("documentId").GetGuid());
    using var found = await actor.Send(HttpMethod.Get, $"/operations/{operation}");
    Assert.Equal(HttpStatusCode.OK, found.StatusCode);
    Assert.Null(found.Headers.ETag);
    await D5OpenApiTests.AssertOperationStatusMatchesContractAsync(await found.Content.ReadFromJsonAsync<JsonElement>());
    using var foreignRequest = await other.Send(HttpMethod.Get, $"/upload-requests/{request}");
    Assert.Equal(HttpStatusCode.NotFound, foreignRequest.StatusCode);
    using var foreignOperation = await other.Send(HttpMethod.Get, $"/operations/{operation}");
    Assert.Equal(HttpStatusCode.NotFound, foreignOperation.StatusCode);
  }

  [Fact]
  public async Task LocalFilesTrashRestoreAndPageCountRespectWorkspaceAndVersions()
  {
    await using var database = await CreateDatabaseAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    var password = Guid.NewGuid().ToString("N");
    var firstWorkspace = Guid.NewGuid();
    var secondWorkspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-local-one", password, activeWorkspace: firstWorkspace);
    await CreateUserAsync(database, "d5-local-two", password, activeWorkspace: secondWorkspace);
    var first = await InsertMetadataDocumentAsync(database, firstWorkspace, "First");
    var second = await InsertMetadataDocumentAsync(database, secondWorkspace, "Second");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys);
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-local-one", password);
    var other = await MetadataLogin(otherClient, "d5-local-two", password);
    var original = await MetadataRead(actor, $"/documents/{first}");
    using (var denied = await other.Send(HttpMethod.Put, $"/documents/{first}/page-count",
        new { pageCount = 2, source = "viewer" }, original.Etag))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var invalid = await actor.Send(HttpMethod.Put, $"/documents/{first}/page-count",
        new { pageCount = 2, source = "via_docs_verified" }, original.Etag))
      Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    using (var update = await actor.Send(HttpMethod.Put, $"/documents/{first}/page-count",
        new { pageCount = 2, source = "viewer" }, original.Etag))
      Assert.Equal(HttpStatusCode.OK, update.StatusCode);
    var updated = await MetadataRead(actor, $"/documents/{first}");
    Assert.Equal(2, updated.Body.GetProperty("document").GetProperty("pageCount").GetInt32());
    using (var foreignTrash = await other.Send(HttpMethod.Post, $"/documents/{first}/trash", etag: updated.Etag))
      Assert.Equal(HttpStatusCode.NotFound, foreignTrash.StatusCode);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.documents SET transcript_present = true WHERE id = {first};
        INSERT INTO minidocs.transcript_pages(workspace_id, document_id, page_no, text, edited)
        VALUES ({firstWorkspace}, {first}, 2, 'Existing text', false)
        """);
    using (var csrf = await actor.Send(HttpMethod.Put, $"/documents/{first}/page-count",
        new { pageCount = 1, source = "viewer" }, updated.Etag, csrf: false))
      await AssertProblem(csrf, HttpStatusCode.Forbidden, "antiforgery_invalid");
    using (var tooSmall = await actor.Send(HttpMethod.Put, $"/documents/{first}/page-count",
        new { pageCount = 1, source = "viewer" }, updated.Etag))
      Assert.Equal(HttpStatusCode.Conflict, tooSmall.StatusCode);
    Assert.True(await database.TranscriptPages.ObserveAllWorkspaces().AnyAsync(p =>
        p.DocumentId == first && p.PageNo == 2 && p.Text == "Existing text"));
    using (var stale = await actor.Send(HttpMethod.Post, $"/documents/{first}/trash", etag: original.Etag))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    using (var trash = await actor.Send(HttpMethod.Post, $"/documents/{first}/trash", etag: updated.Etag))
      Assert.Equal(HttpStatusCode.OK, trash.StatusCode);
    using (var hidden = await actor.Send(HttpMethod.Get, $"/documents/{first}"))
      Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
    using (var status = await actor.Send(HttpMethod.Get, $"/trash/{first}/delete-status"))
    {
      Assert.Equal(HttpStatusCode.OK, status.StatusCode);
      var body = await status.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal(JsonValueKind.Null, body.GetProperty("state").ValueKind);
      Assert.Equal(JsonValueKind.Null, body.GetProperty("operationId").ValueKind);
    }
    using (var foreignStatus = await other.Send(HttpMethod.Get, $"/trash/{first}/delete-status"))
      Assert.Equal(HttpStatusCode.NotFound, foreignStatus.StatusCode);
    using (var unknownStatus = await actor.Send(HttpMethod.Get, $"/trash/{Guid.NewGuid()}/delete-status"))
      Assert.Equal(HttpStatusCode.NotFound, unknownStatus.StatusCode);
    using (var activeStatus = await actor.Send(HttpMethod.Get, $"/trash/{second}/delete-status"))
      Assert.Equal(HttpStatusCode.NotFound, activeStatus.StatusCode);
    using var ownTrash = await actor.Send(HttpMethod.Get, "/trash");
    var page = await ownTrash.Content.ReadFromJsonAsync<JsonElement>();
    var item = Assert.Single(page.GetProperty("items").EnumerateArray());
    Assert.Equal(first, item.GetProperty("document").GetProperty("id").GetGuid());
    using (var foreignTrashList = await other.Send(HttpMethod.Get, "/trash"))
      Assert.Empty((await foreignTrashList.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("items").EnumerateArray());
    var trashEtag = item.GetProperty("etag").GetString();
    using (var foreign = await other.Send(HttpMethod.Post, $"/trash/{first}/restore", etag: trashEtag))
      Assert.Equal(HttpStatusCode.NotFound, foreign.StatusCode);
    using (var restore = await actor.Send(HttpMethod.Post, $"/trash/{first}/restore", etag: trashEtag))
      Assert.Equal(HttpStatusCode.OK, restore.StatusCode);
    var restored = await MetadataRead(actor, $"/documents/{first}");
    Assert.Equal(2, restored.Body.GetProperty("document").GetProperty("pageCount").GetInt32());
    Assert.True(await database.TranscriptPages.ObserveAllWorkspaces().AnyAsync(p =>
        p.DocumentId == first && p.PageNo == 2 && p.Text == "Existing text"));
    Assert.True(await database.Documents.ObserveAllWorkspaces().AnyAsync(d => d.Id == second));
  }
}
