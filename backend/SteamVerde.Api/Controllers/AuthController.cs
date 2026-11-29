using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService service) : ControllerBase
{
    [AllowAnonymous, HttpPost("registro")]
    public async Task<ActionResult<AuthResponse>> Register(RegistroRequest request) => Ok(await service.RegisterAsync(request));

    [AllowAnonymous, HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request) => Ok(await service.LoginAsync(request));

    [Authorize, HttpGet("perfil")]
    public async Task<ActionResult<UsuarioDto>> Profile() => Ok(await service.GetProfileAsync(UserId()));

    [Authorize, HttpPut("perfil")]
    public async Task<ActionResult<UsuarioDto>> UpdateProfile(PerfilRequest request) => Ok(await service.UpdateProfileAsync(UserId(), request));

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
