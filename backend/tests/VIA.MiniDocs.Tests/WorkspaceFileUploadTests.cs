using System.Net;
using System.Data.Common;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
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
  public async Task ProvenLocalRejectionBeforeDispatchAllowsNewRequestWithoutRemoteRetry()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-not-sent", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble { RejectBeforeSend = true };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-not-sent", password);
    var request = Guid.NewGuid();
    using (var rejected = await Upload(actor, topic, request, "%PDF-not-sent"))
      Assert.Equal(HttpStatusCode.ServiceUnavailable, rejected.StatusCode);
    Assert.Equal(0, transport.UploadCalls);
    var operation = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == request);
    Assert.Equal(FileOperationState.Failed, operation.State);
    transport.RejectBeforeSend = false;
    using (var next = await Upload(actor, topic, Guid.NewGuid(), "%PDF-next"))
      Assert.Equal(HttpStatusCode.Created, next.StatusCode);
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task UploadCapacityRejectionBeforeReservationAllowsLaterManualUpload()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var otherWorkspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-capacity-holder", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "upload-capacity-waiter", password, activeWorkspace: otherWorkspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    var otherTopic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == otherWorkspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var firstPrepared = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var secondPrepared = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var releaseFirst = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var releaseSecond = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var prepared = 0;
    var transport = new UploadDouble
    {
      BeforeAuthorization = async () =>
      {
        if (Interlocked.Increment(ref prepared) == 1)
        { firstPrepared.TrySetResult(); await releaseFirst.Task; }
        else
        { secondPrepared.TrySetResult(); await releaseSecond.Task; }
      }
    };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    using var otherClient = TestClient(host);
    var actor = await MetadataLogin(client, "upload-capacity-holder", password);
    var other = await MetadataLogin(otherClient, "upload-capacity-waiter", password);
    var first = Upload(actor, topic, Guid.NewGuid(), "%PDF-first");
    Task<HttpResponseMessage>? second = null;
    var rejectedId = Guid.NewGuid();
    HttpStatusCode firstStatus = default, secondStatus = default;
    try
    {
      await firstPrepared.Task.WaitAsync(TimeSpan.FromSeconds(15));
      second = Upload(actor, topic, Guid.NewGuid(), "%PDF-second");
      await secondPrepared.Task.WaitAsync(TimeSpan.FromSeconds(15));
      using var rejected = await Upload(other, otherTopic, rejectedId, "%PDF-third").WaitAsync(TimeSpan.FromSeconds(15));
      await AssertProblem(rejected, HttpStatusCode.ServiceUnavailable, "upload_capacity_unavailable");
      Assert.Equal(0, transport.UploadCalls);
      Assert.False(await database.FileOperations.ObserveAllWorkspaces().AnyAsync(o => o.RequestId == rejectedId));
      using var status = await other.Send(HttpMethod.Get, $"/upload-requests/{rejectedId}");
      await AssertProblem(status, HttpStatusCode.NotFound, "operation_not_found");
    }
    finally
    {
      // Release and drain one at a time: the double stores the most recent PDF bytes.
      releaseFirst.TrySetResult();
      try
      {
        using var response = await first.WaitAsync(TimeSpan.FromSeconds(15));
        firstStatus = response.StatusCode;
      }
      finally
      {
        releaseSecond.TrySetResult();
        if (second is not null)
        {
          using var response = await second.WaitAsync(TimeSpan.FromSeconds(15));
          secondStatus = response.StatusCode;
        }
      }
    }
    Assert.Equal(HttpStatusCode.Created, firstStatus);
    Assert.Equal(HttpStatusCode.Created, secondStatus);
    Assert.Equal(2, transport.UploadCalls);
    transport.BeforeAuthorization = null;
    using var retry = await Upload(other, otherTopic, Guid.NewGuid(), "%PDF-third");
    Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
    Assert.Equal(3, transport.UploadCalls);
    Assert.False(await database.FileOperations.ObserveAllWorkspaces().AnyAsync(o => o.RequestId == rejectedId));
  }

  [Fact]
  public async Task MissingUploadPrerequisiteIsDistinguishedBeforeReservation()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-no-prerequisite", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
      // Exercise the defensive application branch without violating active-workspace DB constraints.
      services.RemoveAll<IWorkspaceFileReadStore>();
      services.AddSingleton<IWorkspaceFileReadStore>(new MissingUploadIdentity());
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-no-prerequisite", password);
    var request = Guid.NewGuid();
    using var rejected = await Upload(actor, topic, request, "%PDF-no-identity");
    await AssertProblem(rejected, HttpStatusCode.ServiceUnavailable, "upload_prerequisite_unavailable");
    Assert.Equal(0, transport.UploadCalls);
    Assert.False(await database.FileOperations.ObserveAllWorkspaces().AnyAsync(o => o.RequestId == request));
    using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
    await AssertProblem(status, HttpStatusCode.NotFound, "operation_not_found");
  }

  private sealed class MissingUploadIdentity : IWorkspaceFileReadStore
  {
    public Task<WorkspaceFileAccess?> FindAsync(Guid documentId, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<WorkspaceFileAccess?> FindForPurgeAsync(Guid documentId, CancellationToken cancellationToken) => throw new NotSupportedException();
    public Task<ViaDocsBoundIdentity?> FindForUploadAsync(CancellationToken cancellationToken) => Task.FromResult<ViaDocsBoundIdentity?>(null);
  }

  [Fact]
  public async Task StalePreparedUploadIsFailedAndItsOldWorkerCannotDispatch()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var request = Guid.NewGuid();
    await CreateUserAsync(database, "upload-stale-prepared", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var arrived = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var transport = new UploadDouble { BeforeAuthorization = async () => { arrived.TrySetResult(); await release.Task; } };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-stale-prepared", password);
    var ongoing = Upload(actor, topic, request, "%PDF-stale");
    try
    {
      await arrived.Task.WaitAsync(TimeSpan.FromSeconds(15));
      var row = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == request);
      Assert.Equal(FileOperationState.Prepared, row.State);
      Assert.Equal(0, row.AttemptNo);
      await database.Database.ExecuteSqlInterpolatedAsync($"""
          UPDATE minidocs.file_operations SET updated_at = clock_timestamp() - interval '16 minutes'
          WHERE id = {row.Id}
          """);
      using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
      Assert.Equal(HttpStatusCode.OK, status.StatusCode);
      Assert.Equal("failed", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    finally { release.TrySetResult(); }
    using var old = await ongoing;
    Assert.Equal(HttpStatusCode.Accepted, old.StatusCode);
    Assert.Equal(0, transport.UploadCalls);
    transport.BeforeAuthorization = null;
    using var next = await Upload(actor, topic, Guid.NewGuid(), "%PDF-next");
    Assert.Equal(HttpStatusCode.Created, next.StatusCode);
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task ConcurrentPreparedUploadsOnlyAllowOneDispatch()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var firstRequest = Guid.NewGuid();
    var secondRequest = Guid.NewGuid();
    await CreateUserAsync(database, "upload-prepared-race", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var firstPrepared = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var secondPrepared = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var allowFirst = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var allowSecond = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var firstDispatched = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var finishFirst = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var preparation = 0;
    var transport = new UploadDouble
    {
      BeforeAuthorization = async () =>
      {
        if (Interlocked.Increment(ref preparation) == 1)
        { firstPrepared.TrySetResult(); await allowFirst.Task; }
        else
        { secondPrepared.TrySetResult(); await allowSecond.Task; }
      },
      BeforeUpload = async _ => { firstDispatched.TrySetResult(); await finishFirst.Task; }
    };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-prepared-race", password);
    var first = Upload(actor, topic, firstRequest, "%PDF-first");
    Task<HttpResponseMessage>? second = null;
    try
    {
      await firstPrepared.Task.WaitAsync(TimeSpan.FromSeconds(15));
      second = Upload(actor, topic, secondRequest, "%PDF-second");
      await secondPrepared.Task.WaitAsync(TimeSpan.FromSeconds(15));
      Assert.Equal(2, await database.FileOperations.ObserveAllWorkspaces().CountAsync(o =>
          o.WorkspaceId == workspace && o.State == FileOperationState.Prepared));
      allowFirst.TrySetResult();
      await firstDispatched.Task.WaitAsync(TimeSpan.FromSeconds(15));
      allowSecond.TrySetResult();
      using var rejected = await second.WaitAsync(TimeSpan.FromSeconds(15));
      await AssertProblem(rejected, HttpStatusCode.Conflict, "operation_uncertain");
      var row = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == secondRequest);
      Assert.Equal(FileOperationState.Failed, row.State);
      Assert.Equal(0, row.AttemptNo);
      Assert.Equal(1, transport.UploadCalls);
    }
    finally
    {
      allowFirst.TrySetResult(); allowSecond.TrySetResult(); finishFirst.TrySetResult();
      if (second is not null) await second;
    }
    using var completed = await first;
    Assert.Equal(HttpStatusCode.Created, completed.StatusCode);
    Assert.Equal(1, transport.UploadCalls);
    // The failed request ID never grants a second POST. A deliberate new request
    // is allowed after the other operation has been safely completed.
    transport.BeforeAuthorization = null;
    transport.BeforeUpload = null;
    using (var oldRequest = await Upload(actor, topic, secondRequest, "%PDF-second"))
    {
      Assert.Equal(HttpStatusCode.Accepted, oldRequest.StatusCode);
      Assert.Equal("failed", (await oldRequest.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    Assert.Equal(1, transport.UploadCalls);
    using var retry = await Upload(actor, topic, Guid.NewGuid(), "%PDF-second");
    Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
    Assert.Equal(2, transport.UploadCalls);
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task LostUploadCommitAcknowledgementNeverGrantsDispatch(bool atDispatch)
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var request = Guid.NewGuid();
    await CreateUserAsync(database, "upload-lost-commit", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    var lose = new LoseUploadCommit();
    var arm = new ArmUploadCommit(lose, atDispatch ? "command_begin_upload(" : "command_d5_reserve_upload(");
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.AddDbContext<MiniDocsDbContext>(options => options.AddInterceptors(lose, arm));
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-lost-commit", password);
    using var response = await Upload(actor, topic, request, "%PDF-lost-commit");
    Assert.True(lose.Triggered);
    Assert.Equal(atDispatch ? HttpStatusCode.Accepted : HttpStatusCode.ServiceUnavailable, response.StatusCode);
    Assert.Equal(0, transport.UploadCalls);
    using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    Assert.Equal(atDispatch ? "in_flight" : "failed", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    using var next = await Upload(actor, topic, Guid.NewGuid(), "%PDF-next");
    if (atDispatch)
    {
      await AssertProblem(next, HttpStatusCode.Conflict, "operation_uncertain");
      Assert.Equal(0, transport.UploadCalls);
    }
    else
    {
      Assert.Equal(HttpStatusCode.Created, next.StatusCode);
      Assert.Equal(1, transport.UploadCalls);
    }
  }

  [Fact]
  public async Task UploadReservationConcurrencyConflictIs409AndNeverDispatches()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-reserve-conflict", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.AddDbContext<MiniDocsDbContext>(options => options.AddInterceptors(new RejectUploadReservation()));
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-reserve-conflict", password);
    var request = Guid.NewGuid();
    using var response = await Upload(actor, topic, request, "%PDF-conflict");
    await AssertProblem(response, HttpStatusCode.Conflict, "state_conflict");
    Assert.Equal(0, transport.UploadCalls);
    Assert.False(await database.FileOperations.ObserveAllWorkspaces().AnyAsync(o => o.RequestId == request));
  }

  private sealed class RejectUploadReservation : DbCommandInterceptor
  {
    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
      if (command.CommandText.Contains("command_d5_reserve_upload(", StringComparison.Ordinal))
        throw new Npgsql.PostgresException("Simulated serialization conflict", "ERROR", "ERROR", Npgsql.PostgresErrorCodes.SerializationFailure);
      return ValueTask.FromResult(result);
    }
  }

  private sealed class LoseUploadCommit : DbTransactionInterceptor
  {
    internal DbTransaction? Target { get; set; }
    internal bool Triggered { get; private set; }
    public override Task TransactionCommittedAsync(DbTransaction transaction, TransactionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
      if (!Triggered && ReferenceEquals(Target, transaction))
      {
        Triggered = true;
        throw new TimeoutException("Simulated lost upload commit acknowledgement.");
      }
      return Task.CompletedTask;
    }
  }

  private sealed class ArmUploadCommit(LoseUploadCommit lose, string commandName) : DbCommandInterceptor
  {
    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
      if (!lose.Triggered && command.CommandText.Contains(commandName, StringComparison.Ordinal))
        lose.Target = command.Transaction;
      return ValueTask.FromResult(result);
    }
  }

  [Fact]
  public async Task TrashAfterUploadCompletionBeforeResponseReturnsStatusInsteadOfServerError()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var request = Guid.NewGuid();
    await CreateUserAsync(database, "upload-trash-race", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    var interceptor = new BeforeUploadSnapshot(() => transport.UploadCalls > 0, async () =>
    {
      await using var observer = fixture.CreatePeer(database);
      var op = await observer.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == request);
      var row = await observer.Documents.ObserveAllWorkspaces().AsNoTracking().SingleAsync(d => d.Id == op.DocumentId);
      await using var writer = fixture.CreateRuntimePeer(database);
      var trash = await LocalWriteTransaction.ExecuteAsync(writer,
          token => TrashPersistence.TryTrashAsync(writer, workspace, row.Id, row.Version, token), value => value);
      Assert.Equal(LocalWriteStatus.Committed, trash.Status);
    });
    using var host = CreateHost(runtime, keys, interceptor).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-trash-race", password);
    using var response = await Upload(actor, topic, request, "%PDF-race");
    Assert.True(interceptor.Triggered);
    Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
    Assert.Equal("completed", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task ExpiredUploadFenceBeforeDispatchCausesNoRemoteWrite()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    var request = Guid.NewGuid();
    await CreateUserAsync(database, "upload-expired", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    var interceptor = new BeforeFileFenceCheck(async () =>
    {
      await using var observer = fixture.CreatePeer(database);
      await observer.Database.ExecuteSqlInterpolatedAsync($"""
          UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second'
          WHERE request_id = {request}
          """);
    });
    using var host = CreateHost(runtime, keys, interceptor).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-expired", password);
    using var pending = await Upload(actor, topic, request, "%PDF-stale");
    Assert.Equal(HttpStatusCode.Accepted, pending.StatusCode);
    Assert.True(interceptor.Triggered);
    Assert.Equal(0, transport.UploadCalls);
    using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
    Assert.Equal("unknown", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
  }

  [Fact]
  public async Task InvalidPdfIsRejectedBeforeDispatchAndOversizeDoesNotUnlockWorkspace()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-limits", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-limits", password);
    using (var invalid = await Upload(actor, topic, Guid.NewGuid(), "not-a-pdf"))
      Assert.Equal(HttpStatusCode.UnsupportedMediaType, invalid.StatusCode);
    Assert.Equal(0, transport.UploadCalls);
    using (var large = await Upload(actor, topic, Guid.NewGuid(), "%PDF-" + new string('x', 25 * 1024 * 1024)))
      Assert.Equal(HttpStatusCode.RequestEntityTooLarge, large.StatusCode);
    using (var blocked = await Upload(actor, topic, Guid.NewGuid(), "%PDF-next"))
      await AssertProblem(blocked, HttpStatusCode.Conflict, "operation_uncertain");
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task UploadRecoveryCandidateSurvivesFreshSessionAndIsWorkspaceScoped()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "recovery-session-owner", password, activeWorkspace: workspace);
    await CreateUserAsync(database, "recovery-session-other", password, activeWorkspace: Guid.NewGuid());
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace)
        .Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble { MetadataUnavailable = true };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "recovery-session-owner", password);
    var request = Guid.NewGuid();
    using (var pending = await Upload(actor, topic, request, "%PDF-recovery-session"))
      Assert.Equal(HttpStatusCode.Accepted, pending.StatusCode);
    var row = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == request);
    Assert.Equal(FileOperationState.RemoteKnown, row.State);
    using (var initial = await actor.Send(HttpMethod.Get, "/upload-requests/recovery"))
    {
      Assert.Equal(HttpStatusCode.OK, initial.StatusCode);
      Assert.Equal(request, (await initial.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestId").GetGuid());
    }
    using (var logout = await actor.Send(HttpMethod.Delete, "/session"))
      Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
    using (var denied = await actor.Send(HttpMethod.Get, "/upload-requests/recovery"))
      Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
    using var otherClient = TestClient(host);
    var other = await MetadataLogin(otherClient, "recovery-session-other", password);
    using (var foreign = await other.Send(HttpMethod.Get, "/upload-requests/recovery"))
    {
      Assert.Equal(HttpStatusCode.OK, foreign.StatusCode);
      Assert.Equal(JsonValueKind.Null, (await foreign.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestId").ValueKind);
    }
    using var newClient = TestClient(host);
    var fresh = await MetadataLogin(newClient, "recovery-session-owner", password);
    using (var discovery = await fresh.Send(HttpMethod.Get, "/upload-requests/recovery"))
    {
      Assert.Equal(HttpStatusCode.OK, discovery.StatusCode);
      Assert.True(discovery.Headers.CacheControl?.NoStore == true);
      Assert.Equal(request, (await discovery.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestId").GetGuid());
    }
    var unchanged = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.Id == row.Id);
    Assert.Equal(row.Version, unchanged.Version);
    Assert.Equal(FileOperationState.RemoteKnown, unchanged.State);
    Assert.Equal(1, transport.UploadCalls);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second'
        WHERE id = {row.Id}
        """);
    transport.MetadataUnavailable = false;
    using (var status = await fresh.Send(HttpMethod.Get, $"/upload-requests/{request}"))
    {
      Assert.Equal(HttpStatusCode.OK, status.StatusCode);
      Assert.Equal("completed", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    using var empty = await fresh.Send(HttpMethod.Get, "/upload-requests/recovery");
    Assert.Equal(HttpStatusCode.OK, empty.StatusCode);
    Assert.Equal(JsonValueKind.Null, (await empty.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestId").ValueKind);
    Assert.Equal(1, transport.UploadCalls);
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task RecoveryVerifiesKnownRemoteWithoutRepeatingUpload(bool candidateFromUncertainResponse)
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-recovery", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble { MetadataUnavailable = !candidateFromUncertainResponse,
        FailWithCandidate = candidateFromUncertainResponse };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-recovery", password);
    var request = Guid.NewGuid();
    using (var pending = await Upload(actor, topic, request, "%PDF-recovery"))
      Assert.Equal(HttpStatusCode.Accepted, pending.StatusCode);
    var row = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking().SingleAsync(o => o.RequestId == request);
    Assert.Equal(FileOperationState.RemoteKnown, row.State);
    Assert.NotNull(row.VerifiedSha256);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second'
        WHERE id = {row.Id}
        """);
    transport.MetadataUnavailable = false;
    using var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}");
    Assert.Equal(HttpStatusCode.OK, status.StatusCode);
    Assert.Equal("completed", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task ConcurrentRequestsCannotDispatchAnotherUploadWhileFirstIsInFlight()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var workspace = Guid.NewGuid();
    await CreateUserAsync(database, "upload-concurrent", password, activeWorkspace: workspace);
    var topic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == workspace).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var arrived = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var transport = new UploadDouble { BeforeUpload = async _ => { arrived.SetResult(); await release.Task; } };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    var actor = await MetadataLogin(client, "upload-concurrent", password);
    var request = Guid.NewGuid();
    var ongoing = Upload(actor, topic, request, "%PDF-first");
    await arrived.Task.WaitAsync(TimeSpan.FromSeconds(15));
    try
    {
      using var duplicate = await Upload(actor, topic, request, "%PDF-first");
      Assert.Equal(HttpStatusCode.Accepted, duplicate.StatusCode);
      Assert.Equal(1, transport.UploadCalls);
      using var blocked = await Upload(actor, topic, Guid.NewGuid(), "%PDF-second");
      await AssertProblem(blocked, HttpStatusCode.Conflict, "operation_uncertain");
      Assert.Equal(1, transport.UploadCalls);
    }
    finally { release.TrySetResult(); }
    using var completed = await ongoing;
    Assert.Equal(HttpStatusCode.Created, completed.StatusCode);
    Assert.Equal(1, transport.UploadCalls);
  }

  [Fact]
  public async Task UploadCommitsBeforeDispatchAndUncertainUploadBlocksOnlyItsWorkspace()
  {
    await using var database = await CreateDatabaseAsync();
    var password = Guid.NewGuid().ToString("N");
    var first = Guid.NewGuid();
    var second = Guid.NewGuid();
    await CreateUserAsync(database, "upload-one", password, activeWorkspace: first);
    await CreateUserAsync(database, "upload-two", password, activeWorkspace: second);
    var firstTopic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == first).Select(t => t.Id).SingleAsync();
    var secondTopic = await database.Topics.ObserveAllWorkspaces().Where(t => t.WorkspaceId == second).Select(t => t.Id).SingleAsync();
    await using var runtime = fixture.CreateRuntimePeer(database);
    using var keys = new SessionKeyRingFixture();
    var transport = new UploadDouble();
    transport.BeforeUpload = async workspace =>
    {
      await using var observer = fixture.CreatePeer(database);
      Assert.True(await observer.FileOperations.ObserveAllWorkspaces().AnyAsync(o =>
          o.WorkspaceId == workspace && o.State == FileOperationState.InFlight && o.LeaseOwner != null));
    };
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
    {
      services.RemoveAll<IViaDocsFiles>();
      services.AddSingleton<IViaDocsFiles>(transport);
    }));
    using var client = TestClient(host);
    using var client2 = TestClient(host);
    var actor = await MetadataLogin(client, "upload-one", password);
    var other = await MetadataLogin(client2, "upload-two", password);
    var request = Guid.NewGuid();
    using (var denied = await Upload(actor, firstTopic, Guid.NewGuid(), "%PDF-denied", csrf: false))
      await AssertProblem(denied, HttpStatusCode.Forbidden, "antiforgery_invalid");
    Assert.Equal(0, transport.UploadCalls);
    Guid documentId;
    string originalEtag;
    using (var uploaded = await Upload(actor, firstTopic, request, "%PDF-first"))
    {
      Assert.Equal(HttpStatusCode.Created, uploaded.StatusCode);
      Assert.NotNull(uploaded.Headers.Location);
      documentId = (await uploaded.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("document").GetProperty("id").GetGuid();
      originalEtag = uploaded.Headers.ETag!.Tag;
    }
    using (var same = await Upload(actor, firstTopic, request, "%PDF-first"))
      Assert.Equal(HttpStatusCode.Created, same.StatusCode);
    using (var rename = await actor.Send(HttpMethod.Patch, $"/documents/{documentId}",
        new { title = "Changed title" }, originalEtag))
      Assert.Equal(HttpStatusCode.OK, rename.StatusCode);
    using (var original = await Upload(actor, firstTopic, request, "%PDF-first"))
      Assert.Equal(HttpStatusCode.Created, original.StatusCode);
    using (var changedMetadata = await Upload(actor, firstTopic, request, "%PDF-first", title: "Changed title"))
      await AssertProblem(changedMetadata, HttpStatusCode.Conflict, "request_content_conflict");
    using (var mismatch = await Upload(actor, firstTopic, request, "%PDF-different"))
      await AssertProblem(mismatch, HttpStatusCode.Conflict, "request_content_conflict");
    Assert.Equal(1, transport.UploadCalls);
    transport.FailNext = true;
    var uncertain = Guid.NewGuid();
    using (var pending = await Upload(actor, firstTopic, uncertain, "%PDF-uncertain"))
      Assert.Equal(HttpStatusCode.Accepted, pending.StatusCode);
    var pendingRow = await database.FileOperations.ObserveAllWorkspaces().AsNoTracking()
        .SingleAsync(o => o.RequestId == uncertain);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET lease_until = clock_timestamp() - interval '1 second'
        WHERE id = {pendingRow.Id}
        """);
    using (var blocked = await Upload(actor, firstTopic, Guid.NewGuid(), "%PDF-another"))
      await AssertProblem(blocked, HttpStatusCode.Conflict, "operation_uncertain");
    using (var status = await actor.Send(HttpMethod.Get, $"/upload-requests/{uncertain}"))
    {
      Assert.Equal(HttpStatusCode.OK, status.StatusCode);
      Assert.Equal("unknown", (await status.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    }
    using (var stillBlocked = await Upload(actor, firstTopic, Guid.NewGuid(), "%PDF-still-blocked"))
      await AssertProblem(stillBlocked, HttpStatusCode.Conflict, "operation_uncertain");
    using (var foreign = await other.Send(HttpMethod.Get, $"/upload-requests/{uncertain}"))
      Assert.Equal(HttpStatusCode.NotFound, foreign.StatusCode);
    using (var independent = await Upload(other, secondTopic, request, "%PDF-other"))
      Assert.Equal(HttpStatusCode.Created, independent.StatusCode);
    Assert.Equal(3, transport.UploadCalls);
    await database.Database.ExecuteSqlInterpolatedAsync($"""
        UPDATE minidocs.file_operations SET completed_at = clock_timestamp() - interval '31 days'
        WHERE request_id = {request} AND workspace_id = {first}
        """);
    using (var retired = await actor.Send(HttpMethod.Get, $"/upload-requests/{request}"))
      Assert.Equal("retired", (await retired.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state").GetString());
    using (var replay = await Upload(actor, firstTopic, request, "%PDF-first"))
      await AssertProblem(replay, HttpStatusCode.Conflict, "request_retired");
    Assert.Equal(3, transport.UploadCalls);
  }

  private static async Task<HttpResponseMessage> Upload(MetadataActor actor, Guid topic, Guid requestId, string pdf,
      bool csrf = true, string title = "Test")
  {
    using var message = new HttpRequestMessage(HttpMethod.Post, "/api/v1/documents/uploads");
    AddCookies(message, actor.Session, actor.CsrfCookie);
    if (csrf) message.Headers.TryAddWithoutValidation("X-CSRF-TOKEN", actor.Token);
    message.Headers.TryAddWithoutValidation("X-Request-ID", requestId.ToString());
    var form = new MultipartFormDataContent();
    form.Add(new StringContent(JsonSerializer.Serialize(new { title, kind = "note", topicId = topic })), "metadata");
    var file = new StringContent(pdf);
    file.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
    form.Add(file, "file", "test.pdf");
    message.Content = form;
    return await actor.Client.SendAsync(message);
  }

  private sealed class UploadDouble : IViaDocsFiles
  {
    internal int UploadCalls;
    internal bool FailNext;
    internal bool FailWithCandidate;
    internal bool RejectBeforeSend;
    internal bool MetadataUnavailable;
    internal Func<Guid, Task>? BeforeUpload;
    internal Func<Task>? BeforeAuthorization;
    private byte[] content = [];
    public async Task<ViaDocsUpload> UploadAsync(ViaDocsBoundIdentity identity, ViaDocsPdfUpload upload, CancellationToken ct)
    {
      if (RejectBeforeSend) return new ViaDocsUpload.Failed(new(ViaDocsFailureKind.Configuration));
      if (BeforeAuthorization is not null) await BeforeAuthorization();
      if (upload.Dispatch is { } dispatch && !await dispatch.AuthorizeAsync(ct))
        return new ViaDocsUpload.Failed(new(ViaDocsFailureKind.LocalRejection));
      UploadCalls++;
      if (BeforeUpload is not null) await BeforeUpload(identity.Prepared.WorkspaceId);
      using var output = new MemoryStream();
      await upload.Content.CopyToAsync(output, ct);
      content = output.ToArray();
      if (FailNext)
      {
        FailNext = false;
        return new ViaDocsUpload.Failed(new(ViaDocsFailureKind.UnknownOutcome));
      }
      if (FailWithCandidate)
      {
        FailWithCandidate = false;
        return new ViaDocsUpload.Failed(new(ViaDocsFailureKind.UnknownOutcome), new(new(Guid.NewGuid()), content.Length));
      }
      return new ViaDocsUpload.Accepted(new(new(Guid.NewGuid()), content.Length), content.Length);
    }
    public Task<ViaDocsResult<ViaDocsFileMetadata>> GetMetadataAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id, CancellationToken ct) =>
        Task.FromResult<ViaDocsResult<ViaDocsFileMetadata>>(MetadataUnavailable
            ? new ViaDocsResult<ViaDocsFileMetadata>.Failure(new(ViaDocsFailureKind.Unavailable))
            : new ViaDocsResult<ViaDocsFileMetadata>.Success(
                new(id, "test.pdf", content.Length, Convert.ToHexString(SHA256.HashData(content)), DateTimeOffset.UtcNow,
                    DateTimeOffset.UtcNow, ViaDocsPreviewState.Pending, null, null)));
    public Task<ViaDocsResult<ViaDocsFilePage>> ListAsync(ViaDocsBoundIdentity i, ViaDocsPageRequest p, CancellationToken ct) => throw new NotSupportedException();
    public Task<ViaDocsResult<ViaDocsOriginal>> GetContentAsync(ViaDocsBoundIdentity i, ViaDocsFileId id, bool h, ViaDocsByteRange? r, ViaDocsFileValidator? v, CancellationToken ct) => throw new NotSupportedException();
    public Task<ViaDocsResult<ViaDocsPreview>> GetPreviewAsync(ViaDocsBoundIdentity i, ViaDocsFileId id, int s, ViaDocsFileValidator? v, CancellationToken ct) => throw new NotSupportedException();
    public Task<ViaDocsResult<ViaDocsDeletion>> DeleteAsync(ViaDocsBoundIdentity i, ViaDocsFileId id, CancellationToken ct,
        Func<CancellationToken, Task<bool>>? authorizeDispatch = null) => throw new NotSupportedException();
  }

  private sealed class BeforeFileFenceCheck(Func<Task> before) : DbCommandInterceptor
  {
    private int invoked;
    internal bool Triggered => invoked != 0;
    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
      if (command.CommandText.Contains("EXISTS", StringComparison.Ordinal) &&
          command.CommandText.Contains("lease_until", StringComparison.Ordinal) &&
          command.CommandText.Contains("lease_owner", StringComparison.Ordinal) &&
          Interlocked.Exchange(ref invoked, 1) == 0)
        await before();
      return result;
    }
  }

  private sealed class BeforeUploadSnapshot(Func<bool> ready, Func<Task> before) : DbCommandInterceptor
  {
    private int invoked;
    internal bool Triggered => invoked != 0;
    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
      if (ready() && command.CommandText.Contains("document_tags", StringComparison.Ordinal) &&
          command.CommandText.Contains("documents", StringComparison.Ordinal) && Interlocked.Exchange(ref invoked, 1) == 0)
        await before();
      return result;
    }
  }
}
