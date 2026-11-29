using System.Data;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Contracts;
using SteamVerde.Api.Data;
using SteamVerde.Api.Models;
using SteamVerde.Api.Security;

namespace SteamVerde.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegistroRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<UsuarioDto> GetProfileAsync(int userId);
    Task<UsuarioDto> UpdateProfileAsync(int userId, PerfilRequest request);
}

public interface ICatalogService
{
    Task<IReadOnlyList<CategoriaDto>> GetCategoriesAsync(bool includeInactive = false);
    Task<CategoriaDto> CreateCategoryAsync(CategoriaRequest request);
    Task<CategoriaDto> UpdateCategoryAsync(int id, CategoriaRequest request);
    Task DisableCategoryAsync(int id);
    Task<IReadOnlyList<ProductoDto>> GetProductsAsync(int? categoryId, string? search, bool includeInactive = false);
    Task<ProductoDto> GetProductAsync(int id, bool includeInactive = false);
    Task<ProductoDto> CreateProductAsync(ProductoRequest request);
    Task<ProductoDto> UpdateProductAsync(int id, ProductoRequest request);
    Task DisableProductAsync(int id);
}

public interface IAddressService
{
    Task<IReadOnlyList<DireccionDto>> GetAllAsync(int userId);
    Task<DireccionDto> GetOneAsync(int userId, int id);
    Task<DireccionDto> CreateAsync(int userId, DireccionRequest request);
    Task<DireccionDto> UpdateAsync(int userId, int id, DireccionRequest request);
    Task DeleteAsync(int userId, int id);
}

public interface ICartService
{
    Task<CarritoDto> GetAsync(int userId);
    Task<CarritoDto> AddItemAsync(int userId, AgregarCarritoRequest request);
    Task<CarritoDto> UpdateItemAsync(int userId, int id, CantidadRequest request);
    Task RemoveItemAsync(int userId, int id);
}

public interface IOrderService
{
    Task<IReadOnlyList<PedidoDto>> GetMineAsync(int userId);
    Task<PedidoDto> GetOneAsync(int userId, int id);
    Task<PedidoDto> CreateAsync(int userId, CrearPedidoRequest request);
    Task<PedidoDto> CancelAsync(int userId, int id);
    Task<IReadOnlyList<PedidoDto>> GetAllAsync(string? status);
    Task<PedidoDto> SetStatusAsync(int id, string nextStatus);
}

public interface IAdminService
{
    Task<ResumenAdminDto> GetSummaryAsync();
}

public sealed class AuthService(IAppRepository repository, PasswordService passwords, JwtTokenService tokens) : IAuthService
{
    public async Task<AuthResponse> RegisterAsync(RegistroRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await repository.Query<Usuario>().AnyAsync(user => user.Email == email))
            throw ApiException.Conflict("Ese correo ya está registrado.");
        var user = new Usuario
        {
            Nombre = request.Nombre.Trim(), Apellidos = request.Apellidos.Trim(), Email = email,
            Telefono = request.Telefono.Trim(), PasswordHash = passwords.Hash(request.Password),
            Rol = "Cliente", FechaRegistro = DateTimeOffset.UtcNow, Activo = true,
            Carrito = new Carrito { FechaActualizacion = DateTimeOffset.UtcNow }
        };
        repository.Add(user);
        try { await repository.SaveChangesAsync(); }
        catch (DbUpdateException) { throw ApiException.Conflict("Ese correo ya está registrado."); }
        return ToAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await repository.Query<Usuario>().SingleOrDefaultAsync(candidate => candidate.Email == email && candidate.Activo);
        if (user is null || !passwords.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Correo o contraseña incorrectos.");
        return ToAuthResponse(user);
    }

    public async Task<UsuarioDto> GetProfileAsync(int userId)
    {
        var user = await repository.Query<Usuario>().AsNoTracking().SingleOrDefaultAsync(candidate => candidate.Id == userId && candidate.Activo);
        return user?.ToDto() ?? throw ApiException.NotFound("No se encontró la cuenta.");
    }

    public async Task<UsuarioDto> UpdateProfileAsync(int userId, PerfilRequest request)
    {
        var user = await repository.Query<Usuario>().SingleOrDefaultAsync(candidate => candidate.Id == userId && candidate.Activo)
            ?? throw ApiException.NotFound("No se encontró la cuenta.");
        var email = request.Email.Trim().ToLowerInvariant();
        if (await repository.Query<Usuario>().AnyAsync(candidate => candidate.Id != userId && candidate.Email == email))
            throw ApiException.Conflict("Ese correo ya está registrado.");
        user.Nombre = request.Nombre.Trim(); user.Apellidos = request.Apellidos.Trim();
        user.Email = email; user.Telefono = request.Telefono.Trim();
        await repository.SaveChangesAsync();
        return user.ToDto();
    }

    private AuthResponse ToAuthResponse(Usuario user) => new(tokens.Create(user.Id, $"{user.Nombre} {user.Apellidos}", user.Email, user.Rol), user.ToDto());
}

public sealed class CatalogService(IAppRepository repository) : ICatalogService
{
    public async Task<IReadOnlyList<CategoriaDto>> GetCategoriesAsync(bool includeInactive = false)
    {
        var query = repository.Query<Categoria>().AsNoTracking();
        if (!includeInactive) query = query.Where(category => category.Activa);
        return await query.OrderBy(category => category.Nombre).Select(category => category.ToDto()).ToListAsync();
    }

    public async Task<CategoriaDto> CreateCategoryAsync(CategoriaRequest request)
    {
        var name = request.Nombre.Trim();
        if (await repository.Query<Categoria>().AnyAsync(category => category.Nombre == name))
            throw ApiException.Conflict("Ya existe una categoría con ese nombre.");
        var category = new Categoria { Nombre = name, Descripcion = request.Descripcion.Trim(), Activa = request.Activa };
        repository.Add(category); await repository.SaveChangesAsync();
        return category.ToDto();
    }

    public async Task<CategoriaDto> UpdateCategoryAsync(int id, CategoriaRequest request)
    {
        var category = await repository.Query<Categoria>().SingleOrDefaultAsync(item => item.Id == id)
            ?? throw ApiException.NotFound("No se encontró la categoría.");
        var name = request.Nombre.Trim();
        if (await repository.Query<Categoria>().AnyAsync(item => item.Id != id && item.Nombre == name))
            throw ApiException.Conflict("Ya existe una categoría con ese nombre.");
        category.Nombre = name; category.Descripcion = request.Descripcion.Trim(); category.Activa = request.Activa;
        await repository.SaveChangesAsync();
        return category.ToDto();
    }

    public async Task DisableCategoryAsync(int id)
    {
        var category = await repository.Query<Categoria>().SingleOrDefaultAsync(item => item.Id == id)
            ?? throw ApiException.NotFound("No se encontró la categoría.");
        category.Activa = false; await repository.SaveChangesAsync();
    }

    public async Task<IReadOnlyList<ProductoDto>> GetProductsAsync(int? categoryId, string? search, bool includeInactive = false)
    {
        var query = repository.Query<Producto>().AsNoTracking();
        if (!includeInactive) query = query.Where(product => product.Activo && product.Categoria!.Activa);
        if (categoryId is > 0) query = query.Where(product => product.CategoriaId == categoryId);
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(product => EF.Functions.Like(product.Nombre, $"%{search.Trim()}%"));
        return await query.OrderBy(product => product.Id).Select(product => product.ToDto()).ToListAsync();
    }

    public async Task<ProductoDto> GetProductAsync(int id, bool includeInactive = false)
    {
        var query = repository.Query<Producto>().AsNoTracking().Where(product => product.Id == id);
        if (!includeInactive) query = query.Where(product => product.Activo && product.Categoria!.Activa);
        var product = await query.SingleOrDefaultAsync();
        return product?.ToDto() ?? throw ApiException.NotFound("No se encontró el producto.");
    }

    public async Task<ProductoDto> CreateProductAsync(ProductoRequest request)
    {
        await EnsureActiveCategoryAsync(request.CategoriaId);
        var product = new Producto
        {
            Nombre = request.Nombre.Trim(), Descripcion = request.Descripcion.Trim(), Precio = request.Precio,
            Stock = request.Stock, ImagenUrl = request.ImagenUrl.Trim(), CategoriaId = request.CategoriaId,
            Activo = request.Activo, FechaAlta = DateTimeOffset.UtcNow
        };
        repository.Add(product); await repository.SaveChangesAsync();
        return product.ToDto();
    }

    public async Task<ProductoDto> UpdateProductAsync(int id, ProductoRequest request)
    {
        var product = await repository.Query<Producto>().SingleOrDefaultAsync(item => item.Id == id)
            ?? throw ApiException.NotFound("No se encontró el producto.");
        await EnsureActiveCategoryAsync(request.CategoriaId);
        product.Nombre = request.Nombre.Trim(); product.Descripcion = request.Descripcion.Trim();
        product.Precio = request.Precio; product.Stock = request.Stock; product.ImagenUrl = request.ImagenUrl.Trim();
        product.CategoriaId = request.CategoriaId; product.Activo = request.Activo;
        await repository.SaveChangesAsync();
        return product.ToDto();
    }

    public async Task DisableProductAsync(int id)
    {
        var product = await repository.Query<Producto>().SingleOrDefaultAsync(item => item.Id == id)
            ?? throw ApiException.NotFound("No se encontró el producto.");
        product.Activo = false; await repository.SaveChangesAsync();
    }

    private async Task EnsureActiveCategoryAsync(int categoryId)
    {
        if (!await repository.Query<Categoria>().AnyAsync(category => category.Id == categoryId && category.Activa))
            throw ApiException.BadRequest("Selecciona una categoría activa.");
    }
}

public sealed class AddressService(IAppRepository repository) : IAddressService
{
    public async Task<IReadOnlyList<DireccionDto>> GetAllAsync(int userId) => await repository.Query<Direccion>().AsNoTracking()
        .Where(address => address.UsuarioId == userId).OrderByDescending(address => address.Predeterminada).ThenBy(address => address.Id)
        .Select(address => address.ToDto()).ToListAsync();

    public async Task<DireccionDto> GetOneAsync(int userId, int id)
    {
        var address = await repository.Query<Direccion>().AsNoTracking().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId);
        return address?.ToDto() ?? throw ApiException.NotFound("No se encontró la dirección.");
    }

    public async Task<DireccionDto> CreateAsync(int userId, DireccionRequest request)
    {
        var hasDefault = await repository.Query<Direccion>().AnyAsync(address => address.UsuarioId == userId && address.Predeterminada);
        var address = new Direccion { UsuarioId = userId };
        Apply(address, request);
        address.Predeterminada = request.Predeterminada || !hasDefault;
        if (address.Predeterminada) await ClearDefaultsAsync(userId);
        repository.Add(address); await repository.SaveChangesAsync();
        return address.ToDto();
    }

    public async Task<DireccionDto> UpdateAsync(int userId, int id, DireccionRequest request)
    {
        var address = await repository.Query<Direccion>().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId)
            ?? throw ApiException.NotFound("No se encontró la dirección.");
        var wasDefault = address.Predeterminada;
        Apply(address, request);
        address.Predeterminada = request.Predeterminada;
        if (address.Predeterminada) await ClearDefaultsAsync(userId, id);
        else if (wasDefault)
        {
            var replacement = await repository.Query<Direccion>().Where(item => item.UsuarioId == userId && item.Id != id).OrderBy(item => item.Id).FirstOrDefaultAsync();
            if (replacement is not null) replacement.Predeterminada = true;
        }
        await repository.SaveChangesAsync();
        return address.ToDto();
    }

    public async Task DeleteAsync(int userId, int id)
    {
        var address = await repository.Query<Direccion>().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId)
            ?? throw ApiException.NotFound("No se encontró la dirección.");
        if (await repository.Query<Pedido>().AnyAsync(order => order.DireccionId == id))
            throw ApiException.Conflict("No se puede eliminar una dirección asociada a un pedido.");
        var wasDefault = address.Predeterminada;
        repository.Remove(address);
        if (wasDefault)
        {
            var replacement = await repository.Query<Direccion>().Where(item => item.UsuarioId == userId && item.Id != id).OrderBy(item => item.Id).FirstOrDefaultAsync();
            if (replacement is not null) replacement.Predeterminada = true;
        }
        await repository.SaveChangesAsync();
    }

    private async Task ClearDefaultsAsync(int userId, int? exceptId = null)
    {
        var defaults = await repository.Query<Direccion>().Where(item => item.UsuarioId == userId && item.Predeterminada && item.Id != exceptId).ToListAsync();
        foreach (var item in defaults) item.Predeterminada = false;
    }

    private static void Apply(Direccion address, DireccionRequest request)
    {
        address.Calle = request.Calle.Trim(); address.NumeroExterior = request.NumeroExterior.Trim();
        address.NumeroInterior = Clean(request.NumeroInterior); address.Colonia = request.Colonia.Trim();
        address.Ciudad = request.Ciudad.Trim(); address.Estado = request.Estado.Trim();
        address.CodigoPostal = request.CodigoPostal.Trim(); address.Referencias = Clean(request.Referencias);
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

public sealed class CartService(IAppRepository repository) : ICartService
{
    public async Task<CarritoDto> GetAsync(int userId) => ToDto(await GetOrCreateAsync(userId));

    public async Task<CarritoDto> AddItemAsync(int userId, AgregarCarritoRequest request)
    {
        var product = await repository.Query<Producto>().Include(item => item.Categoria)
            .SingleOrDefaultAsync(item => item.Id == request.ProductoId && item.Activo && item.Categoria!.Activa);
        if (product is null) throw ApiException.NotFound("El producto no existe o está inactivo.");
        if (product.Stock <= 0) throw ApiException.Conflict("El producto está agotado.");
        var cart = await GetOrCreateAsync(userId);
        var line = cart.Items.SingleOrDefault(item => item.ProductoId == product.Id);
        var nextQuantity = (line?.Cantidad ?? 0) + request.Cantidad;
        if (nextQuantity > product.Stock) throw ApiException.Conflict("La cantidad supera el stock disponible.");
        if (line is null) cart.Items.Add(new DetalleCarrito { CarritoId = cart.Id, ProductoId = product.Id, Producto = product, Cantidad = request.Cantidad });
        else line.Cantidad = nextQuantity;
        cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await repository.SaveChangesAsync();
        return ToDto(cart);
    }

    public async Task<CarritoDto> UpdateItemAsync(int userId, int id, CantidadRequest request)
    {
        var cart = await GetOrCreateAsync(userId);
        var line = cart.Items.SingleOrDefault(item => item.Id == id);
        if (line is null) throw ApiException.NotFound("No se encontró el artículo del carrito.");
        if (!line.Producto!.Activo || line.Producto.Stock < request.Cantidad)
            throw ApiException.Conflict("La cantidad supera el stock disponible o el producto está inactivo.");
        line.Cantidad = request.Cantidad; cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await repository.SaveChangesAsync();
        return ToDto(cart);
    }

    public async Task RemoveItemAsync(int userId, int id)
    {
        var cart = await GetOrCreateAsync(userId);
        var line = cart.Items.SingleOrDefault(item => item.Id == id);
        if (line is null) throw ApiException.NotFound("No se encontró el artículo del carrito.");
        repository.Remove(line); cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await repository.SaveChangesAsync();
    }

    public static CarritoDto ToDto(Carrito cart)
    {
        var items = cart.Items.Select(line => new CarritoItemDto(line.Id, line.CarritoId, line.ProductoId, line.Cantidad, line.Producto!.ToDto())).ToList();
        var subtotal = items.Sum(item => item.Producto.Precio * item.Cantidad);
        var shipping = subtotal == 0 || subtotal >= 999 ? 0 : 99;
        return new CarritoDto(cart.Id, cart.UsuarioId, cart.FechaActualizacion, items, subtotal, shipping, subtotal + shipping);
    }

    private async Task<Carrito> GetOrCreateAsync(int userId)
    {
        var cart = await repository.Query<Carrito>().Include(item => item.Items).ThenInclude(item => item.Producto)
            .SingleOrDefaultAsync(item => item.UsuarioId == userId);
        if (cart is not null) return cart;
        cart = new Carrito { UsuarioId = userId, FechaActualizacion = DateTimeOffset.UtcNow };
        repository.Add(cart); await repository.SaveChangesAsync();
        return cart;
    }
}

public sealed class OrderService(IAppRepository repository) : IOrderService
{
    public async Task<IReadOnlyList<PedidoDto>> GetMineAsync(int userId)
    {
        var orders = await OrderGraph().Where(order => order.UsuarioId == userId).OrderByDescending(order => order.Fecha).ToListAsync();
        return orders.Select(order => order.ToDto()).ToList();
    }

    public async Task<PedidoDto> GetOneAsync(int userId, int id)
    {
        var order = await OrderGraph().SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId);
        return order?.ToDto() ?? throw ApiException.NotFound("No se encontró el pedido.");
    }

    public async Task<PedidoDto> CreateAsync(int userId, CrearPedidoRequest request)
    {
        var address = await repository.Query<Direccion>().AsNoTracking().SingleOrDefaultAsync(item => item.Id == request.DireccionId && item.UsuarioId == userId);
        if (address is null) throw ApiException.BadRequest("Selecciona una de tus direcciones.");
        await using var transaction = await repository.BeginTransactionAsync(IsolationLevel.Serializable);
        var cart = await repository.Query<Carrito>().Include(item => item.Items).ThenInclude(item => item.Producto).ThenInclude(product => product!.Categoria)
            .SingleOrDefaultAsync(item => item.UsuarioId == userId);
        if (cart is null || cart.Items.Count == 0) throw ApiException.BadRequest("Tu carrito está vacío.");
        foreach (var line in cart.Items)
            if (!line.Producto!.Activo || !(line.Producto.Categoria?.Activa ?? false) || line.Cantidad > line.Producto.Stock)
                throw ApiException.Conflict($"No hay stock suficiente de {line.Producto.Nombre}. Actualiza tu carrito.");
        var subtotal = cart.Items.Sum(line => line.Producto!.Precio * line.Cantidad);
        var shipping = subtotal >= 999 ? 0 : 99;
        var order = new Pedido
        {
            Folio = $"SV-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid():N}",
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
        repository.Add(order);
        foreach (var line in cart.Items) repository.Remove(line);
        cart.Items.Clear(); cart.FechaActualizacion = DateTimeOffset.UtcNow;
        await repository.SaveChangesAsync();
        await transaction.CommitAsync();
        return (await OrderGraph().SingleAsync(item => item.Id == order.Id)).ToDto();
    }

    public async Task<PedidoDto> CancelAsync(int userId, int id)
    {
        await using var transaction = await repository.BeginTransactionAsync(IsolationLevel.Serializable);
        var order = await repository.Query<Pedido>().Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == id && item.UsuarioId == userId);
        if (order is null) throw ApiException.NotFound("No se encontró el pedido.");
        if (order.Estado != "Pendiente") throw ApiException.Conflict("Solo puedes cancelar pedidos pendientes.");
        await RestoreStockAsync(order);
        order.Estado = "Cancelado";
        await repository.SaveChangesAsync(); await transaction.CommitAsync();
        return (await OrderGraph().SingleAsync(item => item.Id == id)).ToDto();
    }

    public async Task<IReadOnlyList<PedidoDto>> GetAllAsync(string? status)
    {
        if (!string.IsNullOrWhiteSpace(status) && !Statuses.Contains(status)) throw ApiException.BadRequest("El estado indicado no existe.");
        var query = OrderGraph();
        if (!string.IsNullOrWhiteSpace(status)) query = query.Where(order => order.Estado == status);
        var orders = await query.OrderByDescending(order => order.Fecha).ToListAsync();
        return orders.Select(order => order.ToDto()).ToList();
    }

    public async Task<PedidoDto> SetStatusAsync(int id, string nextStatus)
    {
        await using var transaction = await repository.BeginTransactionAsync(IsolationLevel.Serializable);
        var order = await repository.Query<Pedido>().Include(item => item.Items).SingleOrDefaultAsync(item => item.Id == id);
        if (order is null) throw ApiException.NotFound("No se encontró el pedido.");
        if (!CanMove(order.Estado, nextStatus)) throw ApiException.Conflict($"No se puede cambiar un pedido de {order.Estado} a {nextStatus}.");
        if (nextStatus == "Cancelado") await RestoreStockAsync(order);
        order.Estado = nextStatus;
        await repository.SaveChangesAsync(); await transaction.CommitAsync();
        return (await OrderGraph().SingleAsync(item => item.Id == id)).ToDto();
    }

    private IQueryable<Pedido> OrderGraph() => repository.Query<Pedido>().AsNoTracking().Include(order => order.Direccion)
        .Include(order => order.Items).ThenInclude(item => item.Producto);

    private async Task RestoreStockAsync(Pedido order)
    {
        var productIds = order.Items.Select(item => item.ProductoId).Distinct().ToArray();
        var products = await repository.Query<Producto>().Where(product => productIds.Contains(product.Id)).ToDictionaryAsync(product => product.Id);
        foreach (var item in order.Items) if (products.TryGetValue(item.ProductoId, out var product)) product.Stock += item.Cantidad;
    }

    private static readonly string[] Statuses = ["Pendiente", "Pagado", "Enviado", "Entregado", "Cancelado"];
    private static bool CanMove(string current, string next) => current switch
    {
        "Pendiente" => next is "Pagado" or "Cancelado",
        "Pagado" => next is "Enviado" or "Cancelado",
        "Enviado" => next == "Entregado",
        _ => false
    };
}

public sealed class AdminService(IAppRepository repository) : IAdminService
{
    public async Task<ResumenAdminDto> GetSummaryAsync()
    {
        var salesStatuses = new[] { "Pagado", "Enviado", "Entregado" };
        var count = await repository.Query<Pedido>().CountAsync();
        var sales = await repository.Query<Pedido>().Where(order => salesStatuses.Contains(order.Estado)).SumAsync(order => (decimal?)order.Total) ?? 0;
        var lowStock = await repository.Query<Producto>().AsNoTracking().Where(product => product.Activo && product.Stock <= 5)
            .OrderBy(product => product.Stock).ThenBy(product => product.Nombre).Select(product => product.ToDto()).ToListAsync();
        return new ResumenAdminDto(count, sales, lowStock);
    }
}
