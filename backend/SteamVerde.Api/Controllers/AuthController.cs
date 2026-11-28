using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;
using SteamVerde.Api.Security;
using System.Security.Claims;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(AppDbContext db, PasswordService passwords, JwtTokenService tokens) : ControllerBase
{
    [AllowAnonymous, HttpPost("registro")]
    public async Task<ActionResult<AuthResponse>> Register(RegistroRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(user => user.Email == email)) return Conflict(new { message = "Ese correo ya está registrado." });
        var user = new Usuario
        {
            Nombre = request.Nombre.Trim(), Apellidos = request.Apellidos.Trim(), Email = email,
            Telefono = request.Telefono.Trim(), PasswordHash = passwords.Hash(request.Password),
            Rol = "Cliente", FechaRegistro = DateTimeOffset.UtcNow, Activo = true
        };
        user.Carrito = new Carrito { Usuario = user, FechaActualizacion = DateTimeOffset.UtcNow };
        db.Usuarios.Add(user);
        await db.SaveChangesAsync();
        return Ok(ToAuthResponse(user));
    }

    [AllowAnonymous, HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Usuarios.SingleOrDefaultAsync(candidate => candidate.Email == email && candidate.Activo);
        if (user is null || !passwords.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Correo o contraseña incorrectos." });
        return Ok(ToAuthResponse(user));
    }

    [Authorize, HttpGet("perfil")]
    public async Task<ActionResult<UsuarioDto>> Profile()
    {
        var id = UserId();
        var user = await db.Usuarios.AsNoTracking().SingleOrDefaultAsync(candidate => candidate.Id == id && candidate.Activo);
        return user is null ? NotFound() : Ok(user.ToDto());
    }

    [Authorize, HttpPut("perfil")]
    public async Task<ActionResult<UsuarioDto>> UpdateProfile(PerfilRequest request)
    {
        var id = UserId();
        var user = await db.Usuarios.SingleOrDefaultAsync(candidate => candidate.Id == id && candidate.Activo);
        if (user is null) return NotFound();
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(candidate => candidate.Id != id && candidate.Email == email))
            return Conflict(new { message = "Ese correo ya está registrado." });
        user.Nombre = request.Nombre.Trim(); user.Apellidos = request.Apellidos.Trim();
        user.Email = email; user.Telefono = request.Telefono.Trim();
        await db.SaveChangesAsync();
        return Ok(user.ToDto());
    }

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private AuthResponse ToAuthResponse(Usuario user) => new(tokens.Create(user.Id, $"{user.Nombre} {user.Apellidos}", user.Email, user.Rol), user.ToDto());
}
