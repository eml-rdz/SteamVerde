using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;
using SteamVerde.Api.Data;
using SteamVerde.Api.Security;
using SteamVerde.Api.Services;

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

if (builder.Environment.IsDevelopment())
{
    builder.Configuration["SeedAdmin:Email"] ??= "admin@steamverde.local";
    builder.Configuration["SeedAdmin:Password"] ??= "SteamVerdeAdmin2026!";
    builder.Configuration["SeedAdminJahir:Email"] ??= "jahir@administrador.com";
    builder.Configuration["SeedAdminJahir:Password"] ??= "jahiradmin";
}

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddSingleton<PasswordService>();
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddScoped<IAppRepository, EfAppRepository>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ICatalogService, CatalogService>();
builder.Services.AddScoped<IAddressService, AddressService>();
builder.Services.AddScoped<ICartService, CartService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddAuthentication("Bearer")
    .AddScheme<AuthenticationSchemeOptions, JwtAuthenticationHandler>("Bearer", _ => { });
builder.Services.AddAuthorization();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Steam Verde API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Escribe el token JWT devuelto por login o registro."
    });
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
    });
});

var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"];
builder.Services.AddCors(options => options.AddPolicy("frontend", policy =>
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseMiddleware<ApiExceptionMiddleware>();
app.UseCors("frontend");
app.UseAuthentication();
app.UseAuthorization();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
app.MapGet("/api/health", () => Results.Ok(new { status = "ok", service = "Steam Verde API" }));
app.MapControllers();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var passwords = scope.ServiceProvider.GetRequiredService<PasswordService>();
    await db.Database.MigrateAsync();
    await SeedData.InitializeAsync(db, app.Configuration, passwords);
}

app.Run();
public partial class Program { }
