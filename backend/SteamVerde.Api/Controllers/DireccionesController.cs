using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/direcciones")]
public sealed class DireccionesController(IAddressService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DireccionDto>>> GetAll() => Ok(await service.GetAllAsync(UserId()));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DireccionDto>> GetOne(int id) => Ok(await service.GetOneAsync(UserId(), id));

    [HttpPost]
    public async Task<ActionResult<DireccionDto>> Create(DireccionRequest request)
    {
        var address = await service.CreateAsync(UserId(), request);
        return CreatedAtAction(nameof(GetOne), new { id = address.Id }, address);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DireccionDto>> Update(int id, DireccionRequest request) => Ok(await service.UpdateAsync(UserId(), id, request));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await service.DeleteAsync(UserId(), id);
        return NoContent();
    }

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
