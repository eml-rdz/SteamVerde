using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/carrito")]
public sealed class CarritoController(ICartService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CarritoDto>> GetCart() => Ok(await service.GetAsync(UserId()));

    [HttpPost("items")]
    public async Task<ActionResult<CarritoDto>> AddItem(AgregarCarritoRequest request) => Ok(await service.AddItemAsync(UserId(), request));

    [HttpPut("items/{id:int}")]
    public async Task<ActionResult<CarritoDto>> UpdateItem(int id, CantidadRequest request) => Ok(await service.UpdateItemAsync(UserId(), id, request));

    [HttpDelete("items/{id:int}")]
    public async Task<IActionResult> DeleteItem(int id)
    {
        await service.RemoveItemAsync(UserId(), id);
        return NoContent();
    }

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
