using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net.Http.Json;
using VIA.MiniDocs.Infrastructure.ViaDocs;
using System.Net;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using VIA.MiniDocs.Application;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
  [Fact]
  public async Task InteractiveAcceptance()
  {
    var frontend = Environment.GetEnvironmentVariable("MINIDOCS_E2E_FRONTEND")
        ?? throw new InvalidOperationException("Start acceptance through the local starter.");
    var password = Environment.GetEnvironmentVariable("MINIDOCS_ACCEPTANCE_PASSWORD")
        ?? throw new InvalidOperationException("Missing ephemeral acceptance password.");
    var ready = Environment.GetEnvironmentVariable("MINIDOCS_ACCEPTANCE_READY")
        ?? throw new InvalidOperationException("Missing acceptance readiness path.");
    var stop = Environment.GetEnvironmentVariable("MINIDOCS_ACCEPTANCE_STOP")
        ?? throw new InvalidOperationException("Missing acceptance stop path.");
    var parentId = int.Parse(Environment.GetEnvironmentVariable("MINIDOCS_ACCEPTANCE_PARENT")
        ?? throw new InvalidOperationException("Missing acceptance parent."));
    await using var db = await CreateDatabaseAsync();
    await using var runtime = fixture.CreateRuntimePeer(db);
    await CreateUserAsync(db, "acceptance-a", password, activeWorkspace: Guid.NewGuid());
    await CreateUserAsync(db, "acceptance-b", password, activeWorkspace: Guid.NewGuid());
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder =>
    {
      builder.ConfigureAppConfiguration(config => config.AddInMemoryCollection(new Dictionary<string, string?>
      {
        ["ViaDocs:Enabled"] = "true",
        ["ViaDocs:InvitationsEnabled"] = "true",
        ["ViaDocs:BaseAddress"] = "https://127.0.0.1:1/",
        ["Provisioning:Enabled"] = "true"
      }));
      builder.ConfigureServices(services =>
      {
        services.AddSingleton<IViaDocsAuthentication, BrowserViaDocs>();
        services.AddSingleton<IViaDocsFiles, BrowserFileDouble>();
        services.AddSingleton<IStartupFilter>(_ => new BrowserFiles(Path.Combine(frontend, "dist")));
      });
    });
    using var rsa = RSA.Create(2048);
    var request = new CertificateRequest("CN=127.0.0.1", rsa, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
    var san = new SubjectAlternativeNameBuilder();
    san.AddIpAddress(IPAddress.Loopback);
    request.CertificateExtensions.Add(san.Build());
    using var temporary = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddMinutes(-5), DateTimeOffset.UtcNow.AddHours(8));
    using var cert = X509CertificateLoader.LoadPkcs12(temporary.Export(X509ContentType.Pkcs12), null,
        X509KeyStorageFlags.DefaultKeySet);
    host.UseKestrel(options => options.Listen(IPAddress.Loopback, 0, listen => listen.UseHttps(cert)));
    var origin = host.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.Single();
    using (var handler = new HttpClientHandler { ServerCertificateCustomValidationCallback = (_, certificate, _, _) =>
        certificate is not null && certificate.GetCertHashString() == cert.GetCertHashString() })
    using (var client = new HttpClient(handler))
    {
      var response = await client.GetAsync($"{origin}/api/v1/antiforgery");
      response.EnsureSuccessStatusCode();
    }
    await File.WriteAllTextAsync(ready, origin);
    using var parent = Process.GetProcessById(parentId);
    while (!File.Exists(stop))
    {
      if (parent.HasExited) break;
      await Task.Delay(500);
    }
  }

  [Fact]
  public async Task BrowserRegression()
  {
    var frontend = Environment.GetEnvironmentVariable("MINIDOCS_E2E_FRONTEND")
        ?? throw new InvalidOperationException("Start browser regression through npm.");
    await using var db = await CreateDatabaseAsync();
    await using var runtime = fixture.CreateRuntimePeer(db);
    var password = Guid.NewGuid().ToString("N");
    await CreateUserAsync(db, "browser-admin", password, admin: true);
    var workspace = Guid.NewGuid();
    await CreateUserAsync(db, "browser-d6", password, activeWorkspace: workspace);
    // D7 re-authenticates twice; keep its login budget and document state separate from D6.
    await CreateUserAsync(db, "browser-d7", password, activeWorkspace: Guid.NewGuid());
    await CreateUserAsync(db, "browser-ap01", password, activeWorkspace: Guid.NewGuid());
    await InsertMetadataDocumentAsync(db, workspace, "Persistentes Testdokument");
    // Navigation must not depend on metadata and drag tests mutating the D6 workspace.
    var navigationWorkspace = Guid.NewGuid();
    await CreateUserAsync(db, "browser-navigation", password, activeWorkspace: navigationWorkspace);
    await InsertMetadataDocumentAsync(db, navigationWorkspace, "Persistentes Testdokument");
    using var keys = new SessionKeyRingFixture();
    using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder =>
    {
      builder.ConfigureAppConfiguration(config => config.AddInMemoryCollection(new Dictionary<string, string?>
      {
        ["ViaDocs:Enabled"] = "true",
        ["ViaDocs:InvitationsEnabled"] = "true",
        ["ViaDocs:InvitationKey"] = new string('b', 64),
        ["ViaDocs:BaseAddress"] = "https://127.0.0.1:1/",
        ["Provisioning:Enabled"] = "true"
      }));
      builder.ConfigureServices(services =>
      {
        services.AddSingleton<IViaDocsAuthentication, BrowserViaDocs>();
        services.AddHttpClient(ViaDocsRegistration.AuthClientName)
            .ConfigurePrimaryHttpMessageHandler(() => new BrowserInvitationHandler());
        services.AddSingleton<IViaDocsFiles, BrowserFileDouble>();
        services.AddSingleton<IStartupFilter>(_ => new BrowserFiles(Path.Combine(frontend, "dist")));
      });
    });
    using var rsa = RSA.Create(2048);
    var request = new CertificateRequest("CN=127.0.0.1", rsa, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
    var san = new SubjectAlternativeNameBuilder();
    san.AddIpAddress(IPAddress.Loopback);
    request.CertificateExtensions.Add(san.Build());
    using var temporary = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddMinutes(-5), DateTimeOffset.UtcNow.AddHours(1));
    using var cert = X509CertificateLoader.LoadPkcs12(temporary.Export(X509ContentType.Pkcs12), null,
        X509KeyStorageFlags.DefaultKeySet);
    host.UseKestrel(options => options.Listen(IPAddress.Loopback, 0, listen => listen.UseHttps(cert)));
    var start = new ProcessStartInfo("node") { WorkingDirectory = frontend, UseShellExecute = false,
        RedirectStandardOutput = true, RedirectStandardError = true };
    start.ArgumentList.Add("node_modules/@playwright/test/cli.js");
    start.ArgumentList.Add("test");
    if (Environment.GetEnvironmentVariable("MINIDOCS_E2E_TEST") is { Length: > 0 } filter)
      start.ArgumentList.Add(filter);
    if (Environment.GetEnvironmentVariable("MINIDOCS_E2E_FUNCTIONAL") == "1")
    {
      start.ArgumentList.Add("--project=functional");
    }
    start.Environment["MINIDOCS_E2E_ORIGIN"] = host.Services.GetRequiredService<IServer>()
        .Features.Get<IServerAddressesFeature>()!.Addresses.Single();
    start.Environment["MINIDOCS_E2E_ADMIN_PASSWORD"] = password;
    start.Environment["MINIDOCS_E2E_CERT"] = cert.ExportCertificatePem();
    start.Environment["MINIDOCS_E2E_KEY"] = rsa.ExportPkcs8PrivateKeyPem();
    using var runner = Process.Start(start) ?? throw new InvalidOperationException("Playwright could not start.");
    try
    {
      var output = runner.StandardOutput.ReadToEndAsync();
      var errors = runner.StandardError.ReadToEndAsync();
      using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(5));
      await runner.WaitForExitAsync(timeout.Token);
      var report = await output;
      Assert.True(runner.ExitCode == 0, $"{report}\n{await errors}");
      Console.WriteLine(report);
    }
    finally
    {
      if (!runner.HasExited)
      {
        runner.Kill(entireProcessTree: true);
        await runner.WaitForExitAsync();
      }
    }
  }

  private sealed class BrowserFiles(string root) : IStartupFilter
  {
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
      app.UseFileServer(new FileServerOptions { FileProvider = new PhysicalFileProvider(root) });
      next(app);
    };
  }

  private sealed class BrowserInvitationHandler : HttpMessageHandler
  {
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
      token.ThrowIfCancellationRequested();
      if (request.Method != HttpMethod.Post || request.RequestUri?.AbsolutePath != "/api/v1/applications/invitations" ||
          !request.Headers.TryGetValues("X-VIA-Docs-Invitation-Key", out var keys) || keys.SingleOrDefault() != new string('b', 64))
        throw new InvalidOperationException("Unexpected browser-test invitation request.");
      return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
      {
        Content = JsonContent.Create(new { token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)),
            expiresUtc = DateTimeOffset.UtcNow.AddHours(24) })
      });
    }
  }

  private sealed class BrowserViaDocs : IViaDocsAuthentication
  {
    private readonly ConcurrentDictionary<string, Guid> applications = new(StringComparer.Ordinal);

    public Task<ViaDocsResult<ViaDocsRegistrationCandidate>> RedeemAsync(ViaDocsPreparedIdentity identity,
        ViaDocsInvitation invitation, CancellationToken cancellationToken)
    {
      cancellationToken.ThrowIfCancellationRequested();
      if (!ProvisioningProtection.IsInvitation(invitation.Token) || !applications.TryAdd(identity.Name, Guid.NewGuid()))
        throw new InvalidOperationException("Invalid or repeated browser-test redemption.");
      return Task.FromResult<ViaDocsResult<ViaDocsRegistrationCandidate>>(
          new ViaDocsResult<ViaDocsRegistrationCandidate>.Success(new(applications[identity.Name], identity.Name)));
    }

    public Task<ViaDocsResult<ViaDocsVerifiedIdentity>> FindAsync(ViaDocsPreparedIdentity identity,
        CancellationToken cancellationToken)
    {
      cancellationToken.ThrowIfCancellationRequested();
      return Task.FromResult<ViaDocsResult<ViaDocsVerifiedIdentity>>(applications.TryGetValue(identity.Name, out var application)
          ? new ViaDocsResult<ViaDocsVerifiedIdentity>.Success(new(application, identity.Name))
          : new ViaDocsResult<ViaDocsVerifiedIdentity>.Failure(new(ViaDocsFailureKind.Authentication)));
    }

    public Task<ViaDocsResult<ViaDocsVerifiedIdentity>> LoginAsync(ViaDocsBoundIdentity identity,
        CancellationToken cancellationToken) => throw new InvalidOperationException("Unexpected LOGIN in browser provisioning.");
  }
}
