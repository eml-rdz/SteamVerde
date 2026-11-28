using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Controllers;

[ApiController, Authorize]
[Route("api/carrito")]
public sealed class CarritoController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CarritoDto>> GetCart()
    {
        var cart = await GetOrCreateCart();
        return Ok(ToDto(cart));
    }

    [HttpPost("items")]
    public async Task<ActionResult<CarritoDto>> AddItem(AgregarCarritoRequest request)
    {
        var product = await db.Productos.SingleOrDefaultAsync(item => item.Id == request.ProductoId && item.Activo && item.Categoria!.Activa);
        if (product is null) return NotFound(new { message = "El producto no existe o está inactivo." });
        if (product.Stock <= 0) return Conflict(new { message = "El producto está agotado." });
        var cart = await GetOrCreateCart();
        var line = cart.Items.SingleOrDefault(item => item.ProductoId == product.Id);
        var nextQuantity = (line?.Cantidad ?? 0) + request.Cantidad;
        if (nextQuantity > product.Stock) return Conflict(new { message = "La cantidad supera el stock disponible." });
        if (line is null) cart.Items.Add(new DetalleCarrito { CarritoId = cart.Id, ProductoId = product.Id, Producto = product, Cantidad = request.Cantidad });
        else line.Cantidad = nextQuantity;
        cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return Ok(ToDto(cart));
    }

    [HttpPut("items/{id:int}")]
    public async Task<ActionResult<CarritoDto>> UpdateItem(int id, CantidadRequest request)
    {
        var cart = await GetOrCreateCart();
        var line = cart.Items.SingleOrDefault(item => item.Id == id);
        if (line is null) return NotFound();
        if (!line.Producto!.Activo || line.Producto.Stock < request.Cantidad)
            return Conflict(new { message = "La cantidad supera el stock disponible o el producto está inactivo." });
        line.Cantidad = request.Cantidad; cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return Ok(ToDto(cart));
    }

    [HttpDelete("items/{id:int}")]
    public async Task<IActionResult> DeleteItem(int id)
    {
        var cart = await GetOrCreateCart();
        var line = cart.Items.SingleOrDefault(item => item.Id == id);
        if (line is null) return NotFound();
        db.DetallesCarrito.Remove(line); cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<Carrito> GetOrCreateCart()
    {
        var userId = UserId();
        var cart = await db.Carritos.Include(item => item.Items).ThenInclude(item => item.Producto)
            .SingleOrDefaultAsync(item => item.UsuarioId == userId);
        if (cart is not null) return cart;
        cart = new Carrito { UsuarioId = userId, FechaActualizacion = DateTimeOffset.UtcNow };
        db.Carritos.Add(cart); await db.SaveChangesAsync();
        return cart;
    }
    private int UserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private static CarritoDto ToDto(Carrito cart)
    {
        var items = cart.Items.Select(line => new CarritoItemDto(line.Id, line.CarritoId, line.ProductoId, line.Cantidad, line.Producto!.ToDto())).ToList();
        var subtotal = items.Sum(line => line.Producto.Precio * line.Cantidad);
        var shipping = subtotal == 0 || subtotal >= 999 ? 0 : 99;
        return new CarritoDto(cart.Id, cart.UsuarioId, cart.FechaActualizacion, items, subtotal, shipping, subtotal + shipping);
    }
}
