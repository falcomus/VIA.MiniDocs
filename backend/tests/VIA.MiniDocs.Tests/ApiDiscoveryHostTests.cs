using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed class ApiDiscoveryHostTests
{
    [Fact]
    public async Task DiscoveryReturnsOnlyPublicIdentityWithoutDatabaseOrAuthentication()
    {
        using var keys = new SessionKeyRingFixture();
        using var host = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Production");
            keys.Configure(builder);
        });
        using var client = host.CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
        using var response = await client.GetAsync("/api/v1");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        Assert.True(response.Headers.CacheControl?.NoStore == true);
        var identity = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(2, identity.EnumerateObject().Count());
        Assert.Equal("VIA.MiniDocs", identity.GetProperty("product").GetString());
        Assert.Equal("v1", identity.GetProperty("apiVersion").GetString());
        using var request = new HttpRequestMessage(HttpMethod.Head, "/api/v1");
        using var head = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, head.StatusCode);
        Assert.Equal("", await head.Content.ReadAsStringAsync());
        using var unknown = await client.GetAsync("/api/v1/unknown");
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        using var post = await client.PostAsync("/api/v1", null);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, post.StatusCode);
    }
}
