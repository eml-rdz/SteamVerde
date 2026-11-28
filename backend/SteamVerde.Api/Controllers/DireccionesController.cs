using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/direcciones")]
public sealed class DireccionesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DireccionDto>>> GetAll()
    {
        var userId = UserId();
        return Ok(await db.Direcciones.AsNoTracking().Where(address => address.UsuarioId == userId)
            .OrderByDescending(address => address.Predeterminada).ThenBy(address => address.Id)
            .Select(address => address.ToDto()).ToListAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DireccionDto>> GetOne(int id)
    {
        var address = await db.Direcciones.AsNoTracking().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == UserId());
        return address is null ? NotFound() : Ok(address.ToDto());
    }

    [HttpPost]
    public async Task<ActionResult<DireccionDto>> Create(DireccionRequest request)
    {
        var userId = UserId();
        var hasDefault = await db.Direcciones.AnyAsync(address => address.UsuarioId == userId && address.Predeterminada);
        var address = new Direccion { UsuarioId = userId };
        Apply(address, request);
        address.Predeterminada = request.Predeterminada || !hasDefault;
        if (address.Predeterminada) await ClearDefaults(userId);
        db.Direcciones.Add(address);
        await db.SaveChangesAsync();
        return Created($"/api/direcciones/{address.Id}", address.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DireccionDto>> Update(int id, DireccionRequest request)
    {
        var userId = UserId();
        var address = await db.Direcciones.SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId);
        if (address is null) return NotFound();
        Apply(address, request);
        address.Predeterminada = request.Predeterminada;
        if (address.Predeterminada) await ClearDefaults(userId, id);
        await db.SaveChangesAsync();
        return Ok(address.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = UserId();
        var address = await db.Direcciones.SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId);
        if (address is null) return NotFound();
        if (await db.Pedidos.AnyAsync(order => order.DireccionId == id))
            return Conflict(new { message = "No se puede eliminar una dirección asociada a un pedido." });
        db.Direcciones.Remove(address);
        await db.SaveChangesAsync();
        if (address.Predeterminada)
        {
            var next = await db.Direcciones.Where(item => item.UsuarioId == userId).OrderBy(item => item.Id).FirstOrDefaultAsync();
            if (next is not null) { next.Predeterminada = true; await db.SaveChangesAsync(); }
        }
        return NoContent();
    }

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private async Task ClearDefaults(int userId, int? exceptId = null)
    {
        var defaults = await db.Direcciones.Where(address => address.UsuarioId == userId && address.Predeterminada && address.Id != exceptId).ToListAsync();
        foreach (var item in defaults) item.Predeterminada = false;
    }
    private static void Apply(Direccion address, DireccionRequest request)
    {
        address.Calle = request.Calle.Trim(); address.NumeroExterior = request.NumeroExterior.Trim();
        address.NumeroInterior = Clean(request.NumeroInterior); address.Colonia = request.Colonia.Trim();
        address.Ciudad = request.Ciudad.Trim(); address.Estado = request.Estado.Trim();
        address.CodigoPostal = request.CodigoPostal.Trim(); address.Referencias = Clean(request.Referencias);
    }
    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
