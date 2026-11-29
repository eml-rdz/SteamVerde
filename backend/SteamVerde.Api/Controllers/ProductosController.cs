using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/productos")]
public sealed class ProductosController(ICatalogService service) : ControllerBase
{
    [AllowAnonymous, HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductoDto>>> GetProducts([FromQuery] int? categoriaId, [FromQuery] string? buscar, [FromQuery] bool incluirInactivos = false)
    {
        if (incluirInactivos && !User.IsInRole("Administrador")) return Forbid();
        return Ok(await service.GetProductsAsync(categoriaId, buscar, incluirInactivos));
    }

    [AllowAnonymous, HttpGet("{id:int}")]
    public async Task<ActionResult<ProductoDto>> GetProduct(int id, [FromQuery] bool incluirInactivo = false)
    {
        if (incluirInactivo && !User.IsInRole("Administrador")) return Forbid();
        return Ok(await service.GetProductAsync(id, incluirInactivo));
    }

    [Authorize(Roles = "Administrador"), HttpPost]
    public async Task<ActionResult<ProductoDto>> Create(ProductoRequest request)
    {
        var product = await service.CreateProductAsync(request);
        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product);
    }

    [Authorize(Roles = "Administrador"), HttpPut("{id:int}")]
    public async Task<ActionResult<ProductoDto>> Update(int id, ProductoRequest request) => Ok(await service.UpdateProductAsync(id, request));

    [Authorize(Roles = "Administrador"), HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await service.DisableProductAsync(id);
        return NoContent();
    }
}
