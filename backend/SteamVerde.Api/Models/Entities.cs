using System.Text.Json.Serialization;

namespace SteamVerde.Api.Models;

public sealed class Usuario
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Apellidos { get; set; } = "";
    public string Email { get; set; } = "";
    [JsonIgnore] public string PasswordHash { get; set; } = "";
    public string Telefono { get; set; } = "";
    public string Rol { get; set; } = "Cliente";
    public DateTimeOffset FechaRegistro { get; set; } = DateTimeOffset.UtcNow;
    public bool Activo { get; set; } = true;
    public Carrito? Carrito { get; set; }
    public List<Direccion> Direcciones { get; set; } = [];
    public List<Pedido> Pedidos { get; set; } = [];
}

public sealed class Categoria
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public bool Activa { get; set; } = true;
    public List<Producto> Productos { get; set; } = [];
}

public sealed class Producto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public decimal Precio { get; set; }
    public int Stock { get; set; }
    public string ImagenUrl { get; set; } = "";
    public int CategoriaId { get; set; }
    public Categoria? Categoria { get; set; }
    public bool Activo { get; set; } = true;
    public DateTimeOffset FechaAlta { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Direccion
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    [JsonIgnore] public Usuario? Usuario { get; set; }
    public string Calle { get; set; } = "";
    public string NumeroExterior { get; set; } = "";
    public string? NumeroInterior { get; set; }
    public string Colonia { get; set; } = "";
    public string Ciudad { get; set; } = "";
    public string Estado { get; set; } = "";
    public string CodigoPostal { get; set; } = "";
    public string? Referencias { get; set; }
    public bool Predeterminada { get; set; }
}

public sealed class Carrito
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    [JsonIgnore] public Usuario? Usuario { get; set; }
    public DateTimeOffset FechaActualizacion { get; set; } = DateTimeOffset.UtcNow;
    public List<DetalleCarrito> Items { get; set; } = [];
}

public sealed class DetalleCarrito
{
    public int Id { get; set; }
    public int CarritoId { get; set; }
    [JsonIgnore] public Carrito? Carrito { get; set; }
    public int ProductoId { get; set; }
    public Producto? Producto { get; set; }
    public int Cantidad { get; set; }
}

public sealed class Pedido
{
    public int Id { get; set; }
    public string Folio { get; set; } = "";
    public int UsuarioId { get; set; }
    [JsonIgnore] public Usuario? Usuario { get; set; }
    public int DireccionId { get; set; }
    public Direccion? Direccion { get; set; }
    public DateTimeOffset Fecha { get; set; } = DateTimeOffset.UtcNow;
    public decimal Subtotal { get; set; }
    public decimal CostoEnvio { get; set; }
    public decimal Total { get; set; }
    public string MetodoPago { get; set; } = "";
    public string Estado { get; set; } = "Pendiente";
    public List<DetallePedido> Items { get; set; } = [];
}

public sealed class DetallePedido
{
    public int Id { get; set; }
    public int PedidoId { get; set; }
    [JsonIgnore] public Pedido? Pedido { get; set; }
    public int ProductoId { get; set; }
    public Producto? Producto { get; set; }
    public int Cantidad { get; set; }
    public decimal PrecioUnitario { get; set; }
    public decimal Subtotal { get; set; }
}
