using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/pedidos")]
public sealed class PedidosController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PedidoDto>>> GetMine()
    {
        var userId = UserId();
        var orders = await OrderGraph().Where(order => order.UsuarioId == userId).OrderByDescending(order => order.Fecha).ToListAsync();
        return Ok(orders.Select(order => order.ToDto()).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PedidoDto>> GetOne(int id)
    {
        var order = await OrderGraph().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == UserId());
        return order is null ? NotFound() : Ok(order.ToDto());
    }

    [HttpPost]
    public async Task<ActionResult<PedidoDto>> Create(CrearPedidoRequest request)
    {
        var userId = UserId();
        var address = await db.Direcciones.AsNoTracking().SingleOrDefaultAsync(item => item.Id == request.DireccionId && item.UsuarioId == userId);
        if (address is null) return BadRequest(new { message = "Selecciona una de tus direcciones." });

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var cart = await db.Carritos.Include(item => item.Items).ThenInclude(item => item.Producto).ThenInclude(product => product!.Categoria)
            .SingleOrDefaultAsync(item => item.UsuarioId == userId);
        if (cart is null || cart.Items.Count == 0) return BadRequest(new { message = "Tu carrito está vacío." });

        foreach (var line in cart.Items)
        {
            if (!line.Producto!.Activo || !(line.Producto.Categoria?.Activa ?? false) || line.Cantidad > line.Producto.Stock)
                return Conflict(new { message = $"No hay stock suficiente de {line.Producto.Nombre}. Actualiza tu carrito." });
        }

        var subtotal = cart.Items.Sum(line => line.Producto!.Precio * line.Cantidad);
        var shipping = subtotal >= 999 ? 0 : 99;
        var order = new Pedido
        {
            Folio = $"SV-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}",
            UsuarioId = userId, DireccionId = address.Id, Fecha = DateTimeOffset.UtcNow,
            Subtotal = subtotal, CostoEnvio = shipping, Total = subtotal + shipping,
            MetodoPago = request.MetodoPago, Estado = "Pendiente",
            Items = cart.Items.Select(line => new DetallePedido
            {
                ProductoId = line.ProductoId, Cantidad = line.Cantidad,
                PrecioUnitario = line.Producto!.Precio, Subtotal = line.Producto.Precio * line.Cantidad
            }).ToList()
        };
        foreach (var line in cart.Items) line.Producto!.Stock -= line.Cantidad;
        db.Pedidos.Add(order);
        db.DetallesCarrito.RemoveRange(cart.Items);
        cart.Items.Clear(); cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        var created = await OrderGraph().SingleAsync(item => item.Id == order.Id);
        return CreatedAtAction(nameof(GetOne), new { id = order.Id }, created.ToDto());
    }

    [HttpPut("{id:int}/cancelar")]
    public async Task<ActionResult<PedidoDto>> Cancel(int id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var order = await db.Pedidos.Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == UserId());
        if (order is null) return NotFound();
        if (order.Estado != "Pendiente") return Conflict(new { message = "Solo puedes cancelar pedidos pendientes." });
        await RestoreStock(order);
        order.Estado = "Cancelado";
        await db.SaveChangesAsync(); await transaction.CommitAsync();
        var updated = await OrderGraph().SingleAsync(item => item.Id == id);
        return Ok(updated.ToDto());
    }

    private IQueryable<Pedido> OrderGraph() => db.Pedidos.AsNoTracking().Include(order => order.Direccion)
        .Include(order => order.Items).ThenInclude(item => item.Producto);
    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private async Task RestoreStock(Pedido order)
    {
        var productIds = order.Items.Select(item => item.ProductoId).Distinct().ToArray();
        var products = await db.Productos.Where(product => productIds.Contains(product.Id)).ToDictionaryAsync(product => product.Id);
        foreach (var item in order.Items)
            if (products.TryGetValue(item.ProductoId, out var product)) product.Stock += item.Cantidad;
    }
}
