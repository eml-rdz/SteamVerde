using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController]
[Route("api/categorias")]
public sealed class CategoriasController(ICatalogService service) : ControllerBase
{
    [AllowAnonymous, HttpGet]
    public async Task<ActionResult<IReadOnlyList<CategoriaDto>>> GetCategories([FromQuery] bool incluirInactivas = false)
    {
        if (incluirInactivas && !User.IsInRole("Administrador")) return Forbid();
        return Ok(await service.GetCategoriesAsync(incluirInactivas));
    }

    [Authorize(Roles = "Administrador"), HttpPost]
    public async Task<ActionResult<CategoriaDto>> Create(CategoriaRequest request)
    {
        var category = await service.CreateCategoryAsync(request);
        return CreatedAtAction(nameof(GetCategories), category);
    }

    [Authorize(Roles = "Administrador"), HttpPut("{id:int}")]
    public async Task<ActionResult<CategoriaDto>> Update(int id, CategoriaRequest request) => Ok(await service.UpdateCategoryAsync(id, request));

    [Authorize(Roles = "Administrador"), HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await service.DisableCategoryAsync(id);
        return NoContent();
    }
}
