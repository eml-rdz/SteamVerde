using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize(Roles = "Administrador")]
[Route("api/admin")]
public sealed class AdminController(AppDbContext db) : ControllerBase
{
    [HttpGet("pedidos")]
    public async Task<ActionResult<IReadOnlyList<PedidoDto>>> GetOrders([FromQuery] string? estado)
    {
        var query = db.Pedidos.AsNoTracking().Include(order => order.Direccion)
            .Include(order => order.Items).ThenInclude(item => item.Producto).AsQueryable();
        if (!string.IsNullOrWhiteSpace(estado))
        {
            if (!Estados.Contains(estado)) return BadRequest(new { message = "El estado indicado no existe." });
            query = query.Where(order => order.Estado == estado);
        }
        var orders = await query.OrderByDescending(order => order.Fecha).ToListAsync();
        return Ok(orders.Select(order => order.ToDto()).ToList());
    }

    [HttpPut("pedidos/{id:int}/estado")]
    public async Task<ActionResult<PedidoDto>> ChangeStatus(int id, CambiarEstadoRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var order = await db.Pedidos.Include(item => item.Items).SingleOrDefaultAsync(item => item.Id == id);
        if (order is null) return NotFound();
        if (!CanMove(order.Estado, request.Estado))
            return Conflict(new { message = $"No se puede cambiar un pedido de {order.Estado} a {request.Estado}." });
        if (request.Estado == "Cancelado")
        {
            var productIds = order.Items.Select(item => item.ProductoId).Distinct().ToArray();
            var products = await db.Productos.Where(product => productIds.Contains(product.Id)).ToDictionaryAsync(product => product.Id);
            foreach (var item in order.Items)
                if (products.TryGetValue(item.ProductoId, out var product)) product.Stock += item.Cantidad;
        }
        order.Estado = request.Estado;
        await db.SaveChangesAsync(); await transaction.CommitAsync();
        var updated = await db.Pedidos.AsNoTracking().Include(item => item.Direccion)
            .Include(item => item.Items).ThenInclude(item => item.Producto).SingleAsync(item => item.Id == id);
        return Ok(updated.ToDto());
    }

    [HttpGet("resumen")]
    public async Task<ActionResult<ResumenAdminDto>> GetSummary()
    {
        var salesStatuses = new[] { "Pagado", "Enviado", "Entregado" };
        var count = await db.Pedidos.CountAsync();
        var sales = await db.Pedidos.Where(order => salesStatuses.Contains(order.Estado)).SumAsync(order => (decimal?)order.Total) ?? 0;
        var lowStock = await db.Productos.AsNoTracking().Where(product => product.Activo && product.Stock <= 5)
            .OrderBy(product => product.Stock).ThenBy(product => product.Nombre).Select(product => product.ToDto()).ToListAsync();
        return Ok(new ResumenAdminDto(count, sales, lowStock));
    }

    private static readonly string[] Estados = ["Pendiente", "Pagado", "Enviado", "Entregado", "Cancelado"];
    private static bool CanMove(string current, string next) => current switch
    {
        "Pendiente" => next is "Pagado" or "Cancelado",
        "Pagado" => next is "Enviado" or "Cancelado",
        "Enviado" => next == "Entregado",
        _ => false
    };
}
