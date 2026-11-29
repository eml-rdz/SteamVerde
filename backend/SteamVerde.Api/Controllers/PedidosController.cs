using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/pedidos")]
public sealed class PedidosController(IOrderService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PedidoDto>>> GetMine() => Ok(await service.GetMineAsync(UserId()));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PedidoDto>> GetOne(int id) => Ok(await service.GetOneAsync(UserId(), id));

    [HttpPost]
    public async Task<ActionResult<PedidoDto>> Create(CrearPedidoRequest request)
    {
        var order = await service.CreateAsync(UserId(), request);
        return CreatedAtAction(nameof(GetOne), new { id = order.Id }, order);
    }

    [HttpPut("{id:int}/cancelar")]
    public async Task<ActionResult<PedidoDto>> Cancel(int id) => Ok(await service.CancelAsync(UserId(), id));

    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
