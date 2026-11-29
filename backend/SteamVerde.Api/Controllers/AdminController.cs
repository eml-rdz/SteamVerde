using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Services;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize(Roles = "Administrador")]
[Route("api/admin")]
public sealed class AdminController(IOrderService orders, IAdminService service) : ControllerBase
{
    [HttpGet("pedidos")]
    public async Task<ActionResult<IReadOnlyList<PedidoDto>>> GetOrders([FromQuery] string? estado) => Ok(await orders.GetAllAsync(estado));

    [HttpPut("pedidos/{id:int}/estado")]
    public async Task<ActionResult<PedidoDto>> ChangeStatus(int id, CambiarEstadoRequest request) => Ok(await orders.SetStatusAsync(id, request.Estado));

    [HttpGet("resumen")]
    public async Task<ActionResult<ResumenAdminDto>> GetSummary() => Ok(await service.GetSummaryAsync());
}
