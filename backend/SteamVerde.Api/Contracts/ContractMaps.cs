using SteamVerde.Api.Models;

namespace SteamVerde.Api.Contracts;

public static class ContractMaps
{
    public static UsuarioDto ToDto(this Usuario user) => new(user.Id, user.Nombre, user.Apellidos, user.Email, user.Telefono, user.Rol, user.FechaRegistro, user.Activo);
    public static CategoriaDto ToDto(this Categoria category) => new(category.Id, category.Nombre, category.Descripcion, category.Activa);
    public static ProductoDto ToDto(this Producto product) => new(product.Id, product.Nombre, product.Descripcion, product.Precio, product.Stock, product.ImagenUrl, product.CategoriaId, product.Activo, product.FechaAlta);
    public static DireccionDto ToDto(this Direccion address) => new(address.Id, address.UsuarioId, address.Calle, address.NumeroExterior, address.NumeroInterior, address.Colonia, address.Ciudad, address.Estado, address.CodigoPostal, address.Referencias, address.Predeterminada);
    public static PedidoDto ToDto(this Pedido order) => new(order.Id, order.Folio, order.UsuarioId, order.DireccionId, order.Fecha, order.Subtotal, order.CostoEnvio, order.Total, order.MetodoPago, order.Estado,
        order.Direccion!.ToDto(), order.Items.Select(item => new DetallePedidoDto(item.Id, item.PedidoId, item.ProductoId, item.Cantidad, item.PrecioUnitario, item.Subtotal, item.Producto?.Nombre ?? "Producto")).ToList());
}
