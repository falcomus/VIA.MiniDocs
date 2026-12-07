using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
    [Fact]
    public async Task ReadinessChecksReleaseHistoryAndKeyRingWithoutChangingThem()
    {
        await using var database = await CreateDatabaseAsync();
        await using var runtime = fixture.CreateRuntimePeer(database);
        using var keys = new SessionKeyRingFixture();
        using var host = CreateHost(runtime, keys);
        using var client = TestClient(host);
        await AssertHealth(client, "/health/live", HttpStatusCode.OK, "alive");
        var history = (await database.Database.GetAppliedMigrationsAsync()).ToArray();
        var files = Directory.GetFiles(keys.KeyDirectory, "key-*.xml");
        Assert.NotEmpty(files);
        var original = files.ToDictionary(path => path, File.ReadAllBytes);
        await AssertHealth(client, "/health/ready", HttpStatusCode.OK, "ready");
        Assert.Equal(history, (await database.Database.GetAppliedMigrationsAsync()).ToArray());
        Assert.Equal(files.Order(), Directory.GetFiles(keys.KeyDirectory, "key-*.xml").Order());
        foreach (var (path, bytes) in original) Assert.Equal(bytes, File.ReadAllBytes(path));

        // Readiness must reject an incomplete or unexpected release schema.
        var last = history[^1];
        await database.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM public.\"__EFMigrationsHistory\" WHERE \"MigrationId\" = {last}");
        await AssertHealth(client, "/health/live", HttpStatusCode.OK, "alive");
        await AssertHealth(client, "/health/ready", HttpStatusCode.ServiceUnavailable, "not_ready");
        await database.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO public.\"__EFMigrationsHistory\" (\"MigrationId\", \"ProductVersion\") VALUES ({last}, '10.0.12')");
        await AssertHealth(client, "/health/ready", HttpStatusCode.OK, "ready");

        await database.Database.ExecuteSqlRawAsync("ALTER TABLE minidocs.tags RENAME COLUMN color TO health_test_color");
        try { await AssertHealth(client, "/health/ready", HttpStatusCode.ServiceUnavailable, "not_ready"); }
        finally { await database.Database.ExecuteSqlRawAsync("ALTER TABLE minidocs.tags RENAME COLUMN health_test_color TO color"); }
        await AssertHealth(client, "/health/ready", HttpStatusCode.OK, "ready");

        // Removing the on-disk ring after startup must not lead to silent regeneration.
        foreach (var path in files) File.Move(path, path + ".held");
        try
        {
            await AssertHealth(client, "/health/live", HttpStatusCode.OK, "alive");
            await AssertHealth(client, "/health/ready", HttpStatusCode.ServiceUnavailable, "not_ready");
            Assert.Empty(Directory.GetFiles(keys.KeyDirectory, "key-*.xml"));
        }
        finally { foreach (var path in files) File.Move(path + ".held", path); }
        await AssertHealth(client, "/health/ready", HttpStatusCode.OK, "ready");
    }

    [Fact]
    public async Task DatabaseConnectionFailureLeavesLivenessIndependent()
    {
        await using var database = await CreateDatabaseAsync();
        await using var runtime = fixture.CreateRuntimePeer(database);
        using var keys = new SessionKeyRingFixture();
        var missing = new Npgsql.NpgsqlConnectionStringBuilder(runtime.Database.GetConnectionString())
        { Database = "missing_" + Guid.NewGuid().ToString("N"), Timeout = 2 }.ConnectionString;
        using var host = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(config =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["ConnectionStrings:MiniDocs"] = missing })));
        using var client = TestClient(host);
        await AssertHealth(client, "/health/live", HttpStatusCode.OK, "alive");
        await AssertHealth(client, "/health/ready", HttpStatusCode.ServiceUnavailable, "not_ready");
        using var unknown = await client.GetAsync("/health/unknown");
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
    }

    private static async Task AssertHealth(HttpClient client, string path, HttpStatusCode expected, string status)
    {
        using var response = await client.GetAsync(path);
        Assert.Equal(expected, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore == true);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Single(json.EnumerateObject());
        Assert.Equal(status, json.GetProperty("status").GetString());
    }
}
