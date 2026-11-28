using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/categorias")]
public sealed class CategoriasController(AppDbContext db) : ControllerBase
{
    [AllowAnonymous, HttpGet]
    public async Task<ActionResult<IReadOnlyList<CategoriaDto>>> GetCategories([FromQuery] bool incluirInactivas = false)
    {
        if (incluirInactivas && !User.IsInRole("Administrador")) return Forbid();
        var query = db.Categorias.AsNoTracking();
        if (!incluirInactivas) query = query.Where(category => category.Activa);
        return Ok(await query.OrderBy(category => category.Nombre).Select(category => category.ToDto()).ToListAsync());
    }

    [Authorize(Roles = "Administrador"), HttpPost]
    public async Task<ActionResult<CategoriaDto>> Create(CategoriaRequest request)
    {
        var name = request.Nombre.Trim();
        if (await db.Categorias.AnyAsync(category => category.Nombre == name)) return Conflict(new { message = "Ya existe una categoría con ese nombre." });
        var category = new Categoria { Nombre = name, Descripcion = request.Descripcion.Trim(), Activa = request.Activa };
        db.Categorias.Add(category); await db.SaveChangesAsync();
        return Created("/api/categorias", category.ToDto());
    }

    [Authorize(Roles = "Administrador"), HttpPut("{id:int}")]
    public async Task<ActionResult<CategoriaDto>> Update(int id, CategoriaRequest request)
    {
        var category = await db.Categorias.FindAsync(id);
        if (category is null) return NotFound();
        var name = request.Nombre.Trim();
        if (await db.Categorias.AnyAsync(item => item.Id != id && item.Nombre == name)) return Conflict(new { message = "Ya existe una categoría con ese nombre." });
        category.Nombre = name; category.Descripcion = request.Descripcion.Trim(); category.Activa = request.Activa;
        await db.SaveChangesAsync(); return Ok(category.ToDto());
    }

    [Authorize(Roles = "Administrador"), HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await db.Categorias.FindAsync(id);
        if (category is null) return NotFound();
        category.Activa = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
