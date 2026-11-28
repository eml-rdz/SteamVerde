using System.ComponentModel.DataAnnotations;

namespace SteamVerde.Api.Contracts;

public sealed record UsuarioDto(int Id, string Nombre, string Apellidos, string Email, string Telefono, string Rol, DateTimeOffset FechaRegistro, bool Activo);
public sealed record AuthResponse(string Token, UsuarioDto Usuario);
public sealed record CategoriaDto(int Id, string Nombre, string Descripcion, bool Activa);
public sealed record ProductoDto(int Id, string Nombre, string Descripcion, decimal Precio, int Stock, string ImagenUrl, int CategoriaId, bool Activo, DateTimeOffset FechaAlta);
public sealed record DireccionDto(int Id, int UsuarioId, string Calle, string NumeroExterior, string? NumeroInterior, string Colonia, string Ciudad, string Estado, string CodigoPostal, string? Referencias, bool Predeterminada);
public sealed record CarritoItemDto(int Id, int CarritoId, int ProductoId, int Cantidad, ProductoDto Producto);
public sealed record CarritoDto(int Id, int UsuarioId, DateTimeOffset FechaActualizacion, IReadOnlyList<CarritoItemDto> Items, decimal Subtotal, decimal CostoEnvio, decimal Total);
public sealed record DetallePedidoDto(int Id, int PedidoId, int ProductoId, int Cantidad, decimal PrecioUnitario, decimal Subtotal, string NombreProducto);
public sealed record PedidoDto(int Id, string Folio, int UsuarioId, int DireccionId, DateTimeOffset Fecha, decimal Subtotal, decimal CostoEnvio, decimal Total, string MetodoPago, string Estado, DireccionDto Direccion, IReadOnlyList<DetallePedidoDto> Items);
public sealed record ResumenAdminDto(int TotalPedidos, decimal VentasTotales, IReadOnlyList<ProductoDto> ProductosStockBajo);

public sealed class RegistroRequest
{
    [Required, StringLength(80, MinimumLength = 2)] public string Nombre { get; init; } = "";
    [Required, StringLength(120, MinimumLength = 2)] public string Apellidos { get; init; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; init; } = "";
    [Required, Phone, StringLength(25)] public string Telefono { get; init; } = "";
    [Required, StringLength(100, MinimumLength = 8)] public string Password { get; init; } = "";
    [Required, Compare(nameof(Password), ErrorMessage = "Las contraseñas no coinciden.")] public string ConfirmarPassword { get; init; } = "";
}

public sealed class LoginRequest
{
    [Required, EmailAddress] public string Email { get; init; } = "";
    [Required] public string Password { get; init; } = "";
}

public sealed class PerfilRequest
{
    [Required, StringLength(80, MinimumLength = 2)] public string Nombre { get; init; } = "";
    [Required, StringLength(120, MinimumLength = 2)] public string Apellidos { get; init; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; init; } = "";
    [Required, Phone, StringLength(25)] public string Telefono { get; init; } = "";
}

public sealed class CategoriaRequest
{
    [Required, StringLength(60, MinimumLength = 2)] public string Nombre { get; init; } = "";
    [StringLength(250)] public string Descripcion { get; init; } = "";
    public bool Activa { get; init; } = true;
}

public sealed class ProductoRequest
{
    [Required, StringLength(140, MinimumLength = 2)] public string Nombre { get; init; } = "";
    [Required, StringLength(4000, MinimumLength = 5)] public string Descripcion { get; init; } = "";
    [Range(typeof(decimal), "0.01", "1000000000")] public decimal Precio { get; init; }
    [Range(0, 1000000)] public int Stock { get; init; }
    [Url, StringLength(1000)] public string ImagenUrl { get; init; } = "";
    [Range(1, int.MaxValue)] public int CategoriaId { get; init; }
    public bool Activo { get; init; } = true;
}

public sealed class DireccionRequest
{
    [Required, StringLength(120)] public string Calle { get; init; } = "";
    [Required, StringLength(20)] public string NumeroExterior { get; init; } = "";
    [StringLength(20)] public string? NumeroInterior { get; init; }
    [Required, StringLength(100)] public string Colonia { get; init; } = "";
    [Required, StringLength(100)] public string Ciudad { get; init; } = "";
    [Required, StringLength(100)] public string Estado { get; init; } = "";
    [Required, StringLength(10), RegularExpression(@"^\d{5}$", ErrorMessage = "El código postal debe tener 5 dígitos.")] public string CodigoPostal { get; init; } = "";
    [StringLength(300)] public string? Referencias { get; init; }
    public bool Predeterminada { get; init; }
}

public sealed class AgregarCarritoRequest
{
    [Range(1, int.MaxValue)] public int ProductoId { get; init; }
    [Range(1, 1000)] public int Cantidad { get; init; } = 1;
}

public sealed class CantidadRequest
{
    [Range(1, 1000)] public int Cantidad { get; init; }
}

public sealed class CrearPedidoRequest
{
    [Range(1, int.MaxValue)] public int DireccionId { get; init; }
    [Required, RegularExpression("^(Tarjeta|Transferencia|ContraEntrega)$", ErrorMessage = "Método de pago inválido.")] public string MetodoPago { get; init; } = "";
}

public sealed class CambiarEstadoRequest
{
    [Required, RegularExpression("^(Pendiente|Pagado|Enviado|Entregado|Cancelado)$")] public string Estado { get; init; } = "";
}
