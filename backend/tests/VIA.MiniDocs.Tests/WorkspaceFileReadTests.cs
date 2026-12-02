using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task PurgeCommitsFenceBeforeSingleRemoteDeleteAndPreservesUnknown(bool confirmed)
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-purge", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "d5-purge-other", password, activeWorkspace: Guid.NewGuid());
    var document = await InsertMetadataDocumentAsync(database, workspace, "Purge PDF");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble { DeleteConfirmed = confirmed };
    transport.BeforeDelete = async () =>
    {
      await using var observer = fixture.CreatePeer(database);
      var operation = await observer.FileOperations.ObserveAllWorkspaces().AsNoTracking()
          .SingleAsync(op => op.WorkspaceId == workspace && op.DocumentId == document);
      Assert.Equal(FileOperationState.DeleteInFlight, operation.State);
      Assert.NotNull(operation.LeaseOwner);
      Assert.Equal(2, operation.Version);
    };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder =>
        builder.ConfigureServices(services =>
        {
          services.RemoveAll<IViaDocsFiles>();
          services.AddSingleton<IViaDocsFiles>(transport);
        }));
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-purge", password);
    var foreign = await MetadataLogin(otherClient, "d5-purge-other", password);
    var initial = await MetadataRead(actor, $"/documents/{document}");
    using var trashed = await actor.Send(HttpMethod.Post, $"/documents/{document}/trash", etag: initial.Etag);
    Assert.Equal(HttpStatusCode.OK, trashed.StatusCode);
    var trashEtag = trashed.Headers.ETag!.Tag;
    using (var denied = await SendPurge(foreign, document, trashEtag, Guid.NewGuid()))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    Assert.Equal(0, transport.DeleteCalls);
    using (var missing = await SendPurge(actor, document, trashEtag, null))
      Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
    using (var invalid = await SendPurge(actor, document, trashEtag, null, "invalid"))
      Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    using (var empty = await SendPurge(actor, document, trashEtag, Guid.Empty))
      Assert.Equal(HttpStatusCode.BadRequest, empty.StatusCode);
    var correlation = Guid.NewGuid();
    using (var stale = await SendPurge(actor, document, initial.Etag, correlation))
      Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    Assert.Equal(0, transport.DeleteCalls);
    using var purge = await SendPurge(actor, document, trashEtag, correlation);
    Assert.Equal(HttpStatusCode.Accepted, purge.StatusCode);
    Assert.NotNull(purge.Headers.Location);
    var body = await purge.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal(confirmed ? "completed" : "delete_unknown", body.GetProperty("state").GetString());
    Assert.Equal(1, transport.DeleteCalls);
    using var status = await actor.Send(HttpMethod.Get, purge.Headers.Location!.OriginalString["/api/v1".Length..]);
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    Assert.Null(status.Headers.ETag);
    var statusBody = await status.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal(confirmed ? "completed" : "delete_unknown", statusBody.GetProperty("state").GetString());
    using (var correlated = await actor.Send(HttpMethod.Get, $"/trash/{document}/operations/{correlation}"))
    {
      Assert.Equal(HttpStatusCode.OK, correlated.StatusCode);
      var correlatedBody = await correlated.Content.ReadFromJsonAsync<JsonElement>();
      Assert.Equal(statusBody.GetProperty("id").GetGuid(), correlatedBody.GetProperty("id").GetGuid());
      Assert.Equal(statusBody.GetProperty("state").GetString(), correlatedBody.GetProperty("state").GetString());
    }
    using (var denied = await foreign.Send(HttpMethod.Get, $"/trash/{document}/operations/{correlation}"))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    Assert.Equal(confirmed, statusBody.TryGetProperty("completedAt", out _));
    Assert.Equal(!confirmed, statusBody.TryGetProperty("updatedAt", out _));
    await D5OpenApiTests.AssertOperationStatusMatchesContractAsync(statusBody);
    if (!confirmed)
    {
      var beforeRead = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking()
          .SingleAsync(op => op.WorkspaceId == workspace && op.DocumentId == document);
      using (var readOnly = await actor.Send(HttpMethod.Get, $"/trash/{document}/delete-status"))
      {
        Assert.Equal(HttpStatusCode.OK, readOnly.StatusCode);
        var state = await readOnly.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("delete_unknown", state.GetProperty("state").GetString());
        Assert.Equal(beforeRead.Id, state.GetProperty("operationId").GetGuid());
      }
      var afterRead = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking()
          .SingleAsync(op => op.Id == beforeRead.Id);
      Assert.Equal(beforeRead.Version, afterRead.Version);
      Assert.Equal(beforeRead.UpdatedAt, afterRead.UpdatedAt);
      Assert.Equal(1, transport.DeleteCalls);
      using var retry = await SendPurge(actor, document, trashEtag, Guid.NewGuid());
      Assert.NotEqual(HttpStatusCode.Accepted, retry.StatusCode);
      Assert.Equal(1, transport.DeleteCalls);
    }
  }

  private static async Task<HttpResponseMessage> SendPurge(MetadataActor actor, Guid document, string etag,
      Guid? requestId, string? invalidRequestId = null)
  {
    using var request = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/trash/{document}");
    AddCookies(request, actor.Session, actor.CsrfCookie);
    request.Headers.Add(Header, actor.Token);
    request.Headers.TryAddWithoutValidation("If-Match", etag);
    if (invalidRequestId is not null) request.Headers.Add("X-Request-ID", invalidRequestId);
    else if (requestId is { } value) request.Headers.Add("X-Request-ID", value.ToString("D"));
    return await actor.Client.SendAsync(request);
  }

  [Fact]
  public async Task DeleteCorrelationSurvivesLostResponseAndIsWorkspaceAndDocumentScoped()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-delete-correlation", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "d5-delete-correlation-other", password, activeWorkspace: Guid.NewGuid());
    var document = await InsertMetadataDocumentAsync(database, workspace, "Correlation PDF");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble { DeleteConfirmed = true };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-delete-correlation", password);
    var foreign = await MetadataLogin(otherClient, "d5-delete-correlation-other", password);
    var initial = await MetadataRead(actor, $"/documents/{document}");
    using var trashed = await actor.Send(HttpMethod.Post, $"/documents/{document}/trash", etag: initial.Etag);
    Assert.Equal(HttpStatusCode.OK, trashed.StatusCode);
    var etag = trashed.Headers.ETag!.Tag;
    var correlation = Guid.NewGuid();
    var statusPath = $"/trash/{document}/operations/{correlation}";
    // Deliberately discard the initial response without extracting Location or the server operation ID.
    using (var deleted = await SendPurge(actor, document, etag, correlation))
      Assert.Equal(HttpStatusCode.Accepted, deleted.StatusCode);
    using var freshClient = TestClient(host);
    var fresh = await MetadataLogin(freshClient, "d5-delete-correlation", password);
    using var status = await fresh.Send(HttpMethod.Get, statusPath);
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    var body = await status.Content.ReadFromJsonAsync<JsonElement>();
    Assert.Equal("completed", body.GetProperty("state").GetString());
    var operation = body.GetProperty("id").GetGuid();
    using (var direct = await fresh.Send(HttpMethod.Get, $"/operations/{operation}"))
      Assert.Equal(HttpStatusCode.OK, direct.StatusCode);
    using (var denied = await foreign.Send(HttpMethod.Get, statusPath))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var wrong = await fresh.Send(HttpMethod.Get, $"/trash/{Guid.NewGuid()}/operations/{correlation}"))
      Assert.Equal(HttpStatusCode.NotFound, wrong.StatusCode);
    using (var repeated = await SendPurge(fresh, document, etag, correlation))
      Assert.NotEqual(HttpStatusCode.Accepted, repeated.StatusCode);
    Assert.Equal(1, transport.DeleteCalls);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operation_receipts SET completed_at = clock_timestamp() - interval '31 days'
        WHERE operation_id = {operation}
        """);
    using (var expired = await fresh.Send(HttpMethod.Get, statusPath))
      Assert.Equal(HttpStatusCode.NotFound, expired.StatusCode);
    Assert.Equal(1, transport.DeleteCalls);
  }

  [Fact]
  public async Task ExpiredDeleteStatusRecoversWithoutAnotherRemoteWrite()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-delete-expired", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "d5-delete-foreign", password, activeWorkspace: Guid.NewGuid());
    var document = await InsertMetadataDocumentAsync(database, workspace, "Expired delete");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-delete-expired", password);
    var foreign = await MetadataLogin(otherClient, "d5-delete-foreign", password);
    var initial = await MetadataRead(actor, $"/documents/{document}");
    using var trashed = await actor.Send(HttpMethod.Post, $"/documents/{document}/trash", etag: initial.Etag);
    Assert.Equal(HttpStatusCode.OK, trashed.StatusCode);
    var docVersion = await database.Documents.ObserveAllWorkspaces().AsNoTracking()
        .Where(d => d.Id == document).Select(d => d.Version).SingleAsync();
    var operation = Guid.NewGuid();
    // Simulate process loss after a committed reservation, with no live worker left.
    var begun = await LocalWriteTransaction.ExecuteAsync(runtime, token => TrashPersistence.TryBeginPurgeAsync(
        runtime, workspace, document, docVersion, operation, Guid.NewGuid(), TimeSpan.FromMinutes(2), token),
        value => value.HasValue);
    Assert.Equal(LocalWriteStatus.Committed, begun.Status);
    var reservation = begun.Value.GetValueOrDefault();
    using (var active = await actor.Send(HttpMethod.Get, $"/operations/{operation}"))
    {
      Assert.Equal(HttpStatusCode.OK, active.StatusCode);
      Assert.Equal("delete_in_flight", (await active.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second'
        WHERE id = {operation}
        """);
    using (var denied = await foreign.Send(HttpMethod.Get, $"/operations/{operation}"))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    Assert.Equal(FileOperationState.DeleteInFlight, await database.FileOperations.ObserveAllWorkspaces().AsNoTracking()
        .Where(o => o.Id == operation).Select(o => o.State).SingleAsync());
    using (var status = await actor.Send(HttpMethod.Get, $"/operations/{operation}"))
    {
      Assert.Equal(HttpStatusCode.OK, status.StatusCode);
      Assert.Equal("delete_unknown", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    var pending = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.Id == operation);
    Assert.Equal(reservation.Fence.Version + 1, pending.Version);
    Assert.Null(pending.LeaseOwner);
    Assert.Null(pending.LeaseUntil);
    var stale = await LocalWriteTransaction.ExecuteAsync(runtime, token => TrashPersistence.TryCompleteConfirmedPurgeAsync(
        runtime, workspace, document, operation, reservation, token), value => value);
    Assert.Equal(LocalWriteStatus.Rejected, stale.Status);
    using (var repeated = await actor.Send(HttpMethod.Get, $"/operations/{operation}"))
      Assert.Equal("delete_unknown", (await repeated.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    using (var retry = await SendPurge(actor, document, trashed.Headers.ETag!.Tag, Guid.NewGuid()))
      Assert.NotEqual(HttpStatusCode.Accepted, retry.StatusCode);
    Assert.Equal(0, transport.DeleteCalls);
    Assert.Equal(0, transport.Calls);
    Assert.False(await database.FileOperationReceipts.ObserveAllWorkspaces().AnyAsync(r => r.OperationId == operation));
    Assert.True(await database.Documents.ObserveAllWorkspaces().AnyAsync(d => d.Id == document && d.Availability == DocumentAvailability.DeletePending));
  }

  [Theory]
  [InlineData("command_begin_purge(", 0, "delete_in_flight")]
  [InlineData("command_complete_purge(", 1, "completed")]
  [InlineData("command_mark_delete_unknown(", 1, "delete_unknown")]
  public async Task LostDeleteCommitAcknowledgementDoesNotRepeatRemoteWrite(string command, int calls, string state)
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-delete-lost-commit", password, activeWorkspace: workspace);
    var document = await InsertMetadataDocumentAsync(database, workspace, "Delete commit");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble { DeleteConfirmed = state == "completed" };
    var lose = new LoseUploadCommit();
    var arm = new ArmUploadCommit(lose, command);
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.AddDbContext<MiniDocsDbContext>(options => options.AddInterceptors(lose, arm));
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "d5-delete-lost-commit", password);
    var initial = await MetadataRead(actor, $"/documents/{document}");
    using var trashed = await actor.Send(HttpMethod.Post, $"/documents/{document}/trash", etag: initial.Etag);
    Assert.Equal(HttpStatusCode.OK, trashed.StatusCode);
    var correlation = Guid.NewGuid();
    using var purge = await SendPurge(actor, document, trashed.Headers.ETag!.Tag, correlation);
    Assert.True(lose.Triggered);
    Assert.Equal(HttpStatusCode.Accepted, purge.StatusCode);
    Assert.Equal(calls, transport.DeleteCalls);
    Assert.Equal(state, (await purge.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    using var status = await actor.Send(HttpMethod.Get, purge.Headers.Location!.OriginalString["/api/v1".Length..]);
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    Assert.Equal(state, (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    using (var correlated = await actor.Send(HttpMethod.Get, $"/trash/{document}/operations/{correlation}"))
    {
      Assert.Equal(HttpStatusCode.OK, correlated.StatusCode);
      Assert.Equal(state, (await correlated.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    Assert.Equal(calls, transport.DeleteCalls);
    Assert.Equal(state == "completed" ? 1 : 0, await database.FileOperationReceipts.ObserveAllWorkspaces()
        .CountAsync(r => r.WorkspaceId == workspace));
  }

  [Fact]
  public async Task FileReadsUseBoundWorkspaceAndForwardRangeHeaders()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "d5-reader", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "d5-reader-other", password, activeWorkspace: Guid.NewGuid());
    var document = await InsertMetadataDocumentAsync(database, workspace, "Own PDF");
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new FileReadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder =>
        builder.ConfigureServices(services =>
        {
          services.RemoveAll<IViaDocsFiles>();
          services.AddSingleton<IViaDocsFiles>(transport);
        }));
    using var client = TestClient(host);
    using var foreignClient = TestClient(host);
    var actor = await MetadataLogin(client, "d5-reader", password);
    var foreign = await MetadataLogin(foreignClient, "d5-reader-other", password);
    using (var denied = await foreign.Send(HttpMethod.Get, $"/documents/{document}/content"))
      Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
    using (var deniedHead = await foreign.Send(HttpMethod.Head, $"/documents/{document}/content"))
      Assert.Equal(HttpStatusCode.NotFound, deniedHead.StatusCode);
    using (var deniedPreview = await foreign.Send(HttpMethod.Get, $"/documents/{document}/preview"))
      Assert.Equal(HttpStatusCode.NotFound, deniedPreview.StatusCode);
    Assert.Equal(0, transport.Calls);

    async Task<HttpResponseMessage> Send(HttpMethod method, string? range = null, string? condition = null,
        string? ifRange = null)
    {
      using var request = new HttpRequestMessage(method, $"/api/v1/documents/{document}/content");
      AddCookies(request, actor.Session, actor.CsrfCookie);
      if (range is not null) request.Headers.TryAddWithoutValidation("Range", range);
      if (condition is not null) request.Headers.TryAddWithoutValidation("If-None-Match", condition);
      if (ifRange is not null) request.Headers.TryAddWithoutValidation("If-Range", ifRange);
      return await client.SendAsync(request);
    }
    using (var full = await Send(HttpMethod.Get))
    {
      Assert.Equal(HttpStatusCode.OK, full.StatusCode);
      Assert.Equal(new byte[] { 1, 2, 3, 4 }, await full.Content.ReadAsByteArrayAsync());
      Assert.Equal("application/pdf", full.Content.Headers.ContentType!.MediaType);
      Assert.Equal(FileReadDouble.Modified, full.Content.Headers.LastModified);
      Assert.True(full.Headers.CacheControl!.NoStore);
    }
    using (var head = await Send(HttpMethod.Head))
    {
      Assert.Equal(HttpStatusCode.OK, head.StatusCode);
      Assert.Equal(4, head.Content.Headers.ContentLength);
      Assert.Empty(await head.Content.ReadAsByteArrayAsync());
    }
    using (var partial = await Send(HttpMethod.Get, "bytes=1-2"))
    {
      Assert.Equal(HttpStatusCode.PartialContent, partial.StatusCode);
      Assert.Equal("bytes 1-2/4", partial.Content.Headers.ContentRange!.ToString());
      Assert.Equal(new byte[] { 2, 3 }, await partial.Content.ReadAsByteArrayAsync());
    }
    using (var invalid = await Send(HttpMethod.Get, "bytes=10-"))
    {
      Assert.Equal(HttpStatusCode.RequestedRangeNotSatisfiable, invalid.StatusCode);
      Assert.Equal("bytes */4", invalid.Content.Headers.ContentRange!.ToString());
    }
    using (var cached = await Send(HttpMethod.Get, condition: "W/\"tag\""))
    {
      Assert.Equal(HttpStatusCode.NotModified, cached.StatusCode);
      Assert.Empty(await cached.Content.ReadAsByteArrayAsync());
    }
    using (var changedRange = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "\"old\""))
    {
      Assert.Equal(HttpStatusCode.OK, changedRange.StatusCode);
      Assert.Equal(new byte[] { 1, 2, 3, 4 }, await changedRange.Content.ReadAsByteArrayAsync());
    }
    using (var matchingRange = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "\"tag\""))
      Assert.Equal(HttpStatusCode.PartialContent, matchingRange.StatusCode);
    // D3 has no proof that Last-Modified is a strong date validator.
    using (var datedRange = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: FileReadDouble.Modified.ToString("R")))
      Assert.Equal(HttpStatusCode.OK, datedRange.StatusCode);
    using (var laterDate = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: FileReadDouble.Modified.AddDays(1).ToString("R")))
      Assert.Equal(HttpStatusCode.OK, laterDate.StatusCode);
    transport.IncludeLastModified = false;
    using (var missingDate = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: FileReadDouble.Modified.ToString("R")))
    {
      Assert.Equal(HttpStatusCode.OK, missingDate.StatusCode);
      Assert.Null(missingDate.Content.Headers.LastModified);
    }
    transport.IncludeLastModified = true;
    // The HEAD validator matches, but the actual partial representation has changed.
    transport.PartialTag = "\"changed\"";
    var disposed = transport.DisposedPartialBodies;
    using (var changedBetweenRequests = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "\"tag\""))
    {
      Assert.Equal(HttpStatusCode.OK, changedBetweenRequests.StatusCode);
      Assert.Equal(new byte[] { 1, 2, 3, 4 }, await changedBetweenRequests.Content.ReadAsByteArrayAsync());
      Assert.Null(changedBetweenRequests.Content.Headers.ContentRange);
    }
    Assert.Equal(disposed + 1, transport.DisposedPartialBodies);
    transport.PartialTag = "W/\"tag\"";
    using (var weakPartial = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "\"tag\""))
      Assert.Equal(HttpStatusCode.OK, weakPartial.StatusCode);
    transport.PartialTag = null;
    using (var wildcard = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "*"))
      Assert.Equal(HttpStatusCode.OK, wildcard.StatusCode);
    using (var unverifiable416 = await Send(HttpMethod.Get, range: "bytes=10-", ifRange: "\"tag\""))
      Assert.Equal(HttpStatusCode.OK, unverifiable416.StatusCode);
    using (var weakRange = await Send(HttpMethod.Get, range: "bytes=1-2", ifRange: "W/\"tag\""))
      Assert.Equal(HttpStatusCode.OK, weakRange.StatusCode);
    transport.Preview = ViaDocsPreviewState.Ready;
    using (var image = await actor.Send(HttpMethod.Get, $"/documents/{document}/preview"))
    {
      Assert.Equal(HttpStatusCode.OK, image.StatusCode);
      Assert.Equal("image/png", image.Content.Headers.ContentType!.MediaType);
      Assert.Equal(FileReadDouble.Modified, image.Content.Headers.LastModified);
      Assert.Equal(new byte[] { 5, 6 }, await image.Content.ReadAsByteArrayAsync());
    }
    transport.Fallback = true;
    using (var pending = await actor.Send(HttpMethod.Get, $"/documents/{document}/preview"))
    {
      Assert.Equal(HttpStatusCode.Accepted, pending.StatusCode);
      Assert.NotNull(pending.Headers.Location);
      Assert.NotNull(pending.Headers.RetryAfter);
    }
    transport.Preview = ViaDocsPreviewState.Failed;
    using (var failed = await actor.Send(HttpMethod.Get, $"/documents/{document}/preview"))
      Assert.Equal(HttpStatusCode.ServiceUnavailable, failed.StatusCode);
    Assert.All(transport.Identities, identity => Assert.Equal(workspace, identity.Prepared.WorkspaceId));
  }

  private sealed class FileReadDouble : IViaDocsFiles
  {
    internal static readonly DateTimeOffset Modified = new(2026, 11, 26, 12, 0, 0, TimeSpan.Zero);
    internal int Calls;
    internal string? PartialTag;
    internal bool IncludeLastModified = true;
    internal int DisposedPartialBodies;
    internal List<ViaDocsBoundIdentity> Identities { get; } = [];
    internal bool Fallback;
    internal ViaDocsPreviewState Preview = ViaDocsPreviewState.Pending;
    internal bool DeleteConfirmed;
    internal int DeleteCalls;
    internal Func<Task>? BeforeDelete;

    public Task<ViaDocsResult<ViaDocsOriginal>> GetContentAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id,
        bool head, ViaDocsByteRange? range, ViaDocsFileValidator? validator, CancellationToken cancellationToken)
    {
      Calls++;
      Identities.Add(identity);
      var headers = new ViaDocsContentHeaders(ViaDocsFileMedia.Pdf, 4, new(identity, id, null, "\"tag\""))
      { LastModified = IncludeLastModified ? Modified : null };
      if (range is ViaDocsByteRange.Open { First: >= 4 })
        return Task.FromResult<ViaDocsResult<ViaDocsOriginal>>(new ViaDocsResult<ViaDocsOriginal>.Success(
            new ViaDocsOriginal.RangeUnsatisfiable(4)));
      if (range is ViaDocsByteRange.Closed { First: 1, Last: 2 })
        return Task.FromResult<ViaDocsResult<ViaDocsOriginal>>(new ViaDocsResult<ViaDocsOriginal>.Success(
            new ViaDocsOriginal.Partial(headers with
            {
              Length = 2,
              Validator = new(identity, id, null, PartialTag ?? "\"tag\"")
            }, new(1, 2, 4), head ? null : new TestFileBody([2, 3], () => DisposedPartialBodies++))));
      return Task.FromResult<ViaDocsResult<ViaDocsOriginal>>(new ViaDocsResult<ViaDocsOriginal>.Success(
          new ViaDocsOriginal.Full(headers, head ? null : new TestFileBody([1, 2, 3, 4]))));
    }

    public Task<ViaDocsResult<ViaDocsFilePage>> ListAsync(ViaDocsBoundIdentity identity, ViaDocsPageRequest page, CancellationToken ct) => throw new NotSupportedException();
    public Task<ViaDocsResult<ViaDocsFileMetadata>> GetMetadataAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id, CancellationToken ct) =>
        Task.FromResult<ViaDocsResult<ViaDocsFileMetadata>>(new ViaDocsResult<ViaDocsFileMetadata>.Success(
            new(id, "file.pdf", 4, new string('a', 64), Modified, Modified, Preview, null, null)));
    public Task<ViaDocsResult<ViaDocsPreview>> GetPreviewAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id, int size = 256, ViaDocsFileValidator? validator = null, CancellationToken ct = default)
    {
      ViaDocsPreview preview = Fallback ? new ViaDocsPreview.Fallback() : new ViaDocsPreview.Rendered(
          new(ViaDocsFileMedia.Png, 2, new(identity, id, size, "\"preview\"")) { LastModified = Modified },
          new TestFileBody([5, 6]));
      return Task.FromResult<ViaDocsResult<ViaDocsPreview>>(new ViaDocsResult<ViaDocsPreview>.Success(preview));
    }
    public Task<ViaDocsUpload> UploadAsync(ViaDocsBoundIdentity identity, ViaDocsPdfUpload upload, CancellationToken ct) => throw new NotSupportedException();
    public async Task<ViaDocsResult<ViaDocsDeletion>> DeleteAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id,
        CancellationToken ct, Func<CancellationToken, Task<bool>>? authorizeDispatch = null)
    {
      if (authorizeDispatch is not null && !await authorizeDispatch(ct))
        return new ViaDocsResult<ViaDocsDeletion>.Failure(new(ViaDocsFailureKind.LocalRejection));
      DeleteCalls++;
      if (BeforeDelete is { } before) await before();
      return DeleteConfirmed
          ? new ViaDocsResult<ViaDocsDeletion>.Success(ViaDocsDeletion.LogicalDeletionConfirmed)
          : new ViaDocsResult<ViaDocsDeletion>.Failure(new(ViaDocsFailureKind.UnknownOutcome));
    }
  }

  private sealed class TestFileBody(byte[] data, Action? disposed = null) : IViaDocsBody
  {
    private int position;
    public ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
    {
      cancellationToken.ThrowIfCancellationRequested();
      var length = Math.Min(buffer.Length, data.Length - position);
      data.AsMemory(position, length).CopyTo(buffer);
      position += length;
      return ValueTask.FromResult(length);
    }
    public ValueTask DisposeAsync()
    {
      disposed?.Invoke();
      return ValueTask.CompletedTask;
    }
  }
}
