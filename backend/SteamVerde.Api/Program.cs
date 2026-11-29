using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Data;
using SteamVerde.Api.Security;

var builder = WebApplication.CreateBuilder(args);
// Use a predictable local URL even when the project is started without a launch profile.
if (string.IsNullOrWhiteSpace(builder.Configuration["urls"]))
    builder.WebHost.UseUrls("http://localhost:5155");

if (string.IsNullOrWhiteSpace(builder.Configuration["Jwt:Secret"]))
{
    if (!builder.Environment.IsDevelopment())
        throw new InvalidOperationException("Falta Jwt:Secret. Configúrala en el entorno antes de iniciar la API.");

    // Local-only fallback so a fresh clone can register and sign in during development.
    builder.Configuration["Jwt:Secret"] = "steam-verde-development-only-key-change-before-deployment-2026";
}

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddSingleton<PasswordService>();
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddAuthentication("Bearer")
    .AddScheme<AuthenticationSchemeOptions, JwtAuthenticationHandler>("Bearer", _ => { });
builder.Services.AddAuthorization();
builder.Services.AddControllers();

var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"];
builder.Services.AddCors(options => options.AddPolicy("frontend", policy =>
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseCors("frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/api/health", () => Results.Ok(new { status = "ok", service = "Steam Verde API" }));
app.MapControllers();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var passwords = scope.ServiceProvider.GetRequiredService<PasswordService>();
    await SeedData.InitializeAsync(db, app.Configuration, passwords);
}

app.Run();
public partial class Program { }
