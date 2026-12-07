using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed partial class SessionHostTests
{
    [Fact]
    public async Task DocumentationRequiresOptInHttpsAndLiveAdministratorSession()
    {
        await using var database = await CreateDatabaseAsync();
        var password = Guid.NewGuid().ToString("N");
        await CreateUserAsync(database, "docadmin", password, admin: true);
        await CreateUserAsync(database, "doccustomer", password);
        await using var runtime = fixture.CreateRuntimePeer(database);
        using var keys = new SessionKeyRingFixture();
        using var disabled = CreateHost(runtime, keys);
        using (var client = TestClient(disabled))
        {
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/swagger/index.html")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/openapi/v1.json")).StatusCode);
        }
        using var enabled = CreateHost(runtime, keys).WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(config =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["ApiDocumentation:Enabled"] = "true" })));
        using var secure = TestClient(enabled);
        using var insecure = enabled.CreateClient(new() { BaseAddress = new Uri("http://localhost"), AllowAutoRedirect = false });
        foreach (var route in new[] { "/swagger", "/swagger/index.html", "/swagger/swagger-ui-bundle.js", "/openapi/v1.json" })
        {
            using var denied = await secure.GetAsync(route);
            Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
            Assert.True(denied.Headers.CacheControl?.NoStore == true);
            using var plain = await insecure.GetAsync(route);
            Assert.Equal(HttpStatusCode.BadRequest, plain.StatusCode);
        }
        var csrf = await GetAntiforgeryAsync(secure);
        using var customerLogin = await LoginAsync(secure, "doccustomer", password, csrf.Cookie, csrf.Token);
        Assert.Equal(HttpStatusCode.OK, customerLogin.StatusCode);
        var customer = Cookie(customerLogin, SessionName);
        foreach (var route in new[] { "/swagger/index.html", "/swagger/swagger-ui-bundle.js", "/openapi/v1.json" })
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, route);
            AddCookies(request, customer);
            using var denied = await secure.SendAsync(request);
            Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        }
        csrf = await GetAntiforgeryAsync(secure);
        using var adminLogin = await LoginAsync(secure, "docadmin", password, csrf.Cookie, csrf.Token);
        Assert.Equal(HttpStatusCode.OK, adminLogin.StatusCode);
        var admin = Cookie(adminLogin, SessionName);
        foreach (var route in new[] { "/swagger/index.html", "/swagger/swagger-ui-bundle.js", "/openapi/v1.json" })
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, route);
            AddCookies(request, admin);
            using var response = await secure.SendAsync(request);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.True(response.Headers.CacheControl?.NoStore == true);
            if (route.EndsWith(".json", StringComparison.Ordinal))
            {
                using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
                var paths = document.RootElement.GetProperty("paths");
                Assert.True(paths.TryGetProperty("/api/v1/session", out _));
                Assert.False(paths.TryGetProperty("/api/v1/_contract-fixtures/nullable", out _));
            }
        }
        var adminCsrf = await GetAntiforgeryAsync(secure, admin);
        using var logout = await LogoutAsync(secure, admin, adminCsrf.Cookie, adminCsrf.Token);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        using var revoked = new HttpRequestMessage(HttpMethod.Get, "/openapi/v1.json");
        AddCookies(revoked, admin);
        using var rejected = await secure.SendAsync(revoked);
        Assert.Equal(HttpStatusCode.Unauthorized, rejected.StatusCode);
    }
}
