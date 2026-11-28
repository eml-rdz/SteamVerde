using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/productos")]
public sealed class ProductosController(AppDbContext db) : ControllerBase
{
    [AllowAnonymous, HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductoDto>>> GetProducts([FromQuery] int? categoriaId, [FromQuery] string? buscar, [FromQuery] bool incluirInactivos = false)
    {
        if (incluirInactivos && !User.IsInRole("Administrador")) return Forbid();
        var query = db.Productos.AsNoTracking();
        if (!incluirInactivos) query = query.Where(product => product.Activo && product.Categoria!.Activa);
        if (categoriaId is > 0) query = query.Where(product => product.CategoriaId == categoriaId);
        if (!string.IsNullOrWhiteSpace(buscar)) query = query.Where(product => EF.Functions.Like(product.Nombre, $"%{buscar.Trim()}%"));
        return Ok(await query.OrderBy(product => product.Id).Select(product => product.ToDto()).ToListAsync());
    }

    [AllowAnonymous, HttpGet("{id:int}")]
    public async Task<ActionResult<ProductoDto>> GetProduct(int id, [FromQuery] bool incluirInactivo = false)
    {
        if (incluirInactivo && !User.IsInRole("Administrador")) return Forbid();
        var query = db.Productos.AsNoTracking().Where(item => item.Id == id);
        if (!incluirInactivo) query = query.Where(item => item.Activo && item.Categoria!.Activa);
        var product = await query.SingleOrDefaultAsync();
        return product is null ? NotFound() : Ok(product.ToDto());
    }

    [Authorize(Roles = "Administrador"), HttpPost]
    public async Task<ActionResult<ProductoDto>> Create(ProductoRequest request)
    {
        if (!await db.Categorias.AnyAsync(category => category.Id == request.CategoriaId && category.Activa))
            return BadRequest(new { message = "Selecciona una categoría activa." });
        var product = new Producto
        {
            Nombre = request.Nombre.Trim(), Descripcion = request.Descripcion.Trim(), Precio = request.Precio,
            Stock = request.Stock, ImagenUrl = request.ImagenUrl.Trim(), CategoriaId = request.CategoriaId,
            Activo = request.Activo, FechaAlta = DateTimeOffset.UtcNow
        };
        db.Productos.Add(product); await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product.ToDto());
    }

    [Authorize(Roles = "Administrador"), HttpPut("{id:int}")]
    public async Task<ActionResult<ProductoDto>> Update(int id, ProductoRequest request)
    {
        var product = await db.Productos.FindAsync(id);
        if (product is null) return NotFound();
        if (!await db.Categorias.AnyAsync(category => category.Id == request.CategoriaId && category.Activa))
            return BadRequest(new { message = "Selecciona una categoría activa." });
        product.Nombre = request.Nombre.Trim(); product.Descripcion = request.Descripcion.Trim();
        product.Precio = request.Precio; product.Stock = request.Stock; product.ImagenUrl = request.ImagenUrl.Trim();
        product.CategoriaId = request.CategoriaId; product.Activo = request.Activo;
        await db.SaveChangesAsync(); return Ok(product.ToDto());
    }

    [Authorize(Roles = "Administrador"), HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await db.Productos.FindAsync(id);
        if (product is null) return NotFound();
        product.Activo = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
