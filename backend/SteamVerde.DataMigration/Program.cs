using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Data;

const string sourceVariable = "STEAMVERDE_SOURCE_SQLSERVER";
const string targetVariable = "STEAMVERDE_TARGET_POSTGRES";
var sourceConnection = Environment.GetEnvironmentVariable(sourceVariable);
var targetConnection = Environment.GetEnvironmentVariable(targetVariable);

if (string.IsNullOrWhiteSpace(sourceConnection) || string.IsNullOrWhiteSpace(targetConnection))
{
    Console.Error.WriteLine($"Configura {sourceVariable} y {targetVariable} como variables de entorno antes de continuar.");
    return 2;
}

var sourceOptions = new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(sourceConnection).Options;
var targetOptions = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(targetConnection).Options;
await using var source = new AppDbContext(sourceOptions);
await using var target = new AppDbContext(targetOptions);

if (!await source.Database.CanConnectAsync())
    throw new InvalidOperationException("No fue posible conectar con la base de SQL Server de origen.");

await target.Database.MigrateAsync();
if (await target.Usuarios.AnyAsync() || await target.Categorias.AnyAsync() || await target.Productos.AnyAsync() ||
    await target.Direcciones.AnyAsync() || await target.Carritos.AnyAsync() || await target.DetallesCarrito.AnyAsync() ||
    await target.Pedidos.AnyAsync() || await target.DetallesPedido.AnyAsync())
{
    throw new InvalidOperationException("La base PostgreSQL ya contiene datos. La migración se detuvo sin copiar ni modificar registros.");
}

var categories = await source.Categorias.AsNoTracking().ToListAsync();
var users = await source.Usuarios.AsNoTracking().ToListAsync();
var products = await source.Productos.AsNoTracking().ToListAsync();
var addresses = await source.Direcciones.AsNoTracking().ToListAsync();
var carts = await source.Carritos.AsNoTracking().ToListAsync();
var cartDetails = await source.DetallesCarrito.AsNoTracking().ToListAsync();
var orders = await source.Pedidos.AsNoTracking().ToListAsync();
var orderDetails = await source.DetallesPedido.AsNoTracking().ToListAsync();

await using var transaction = await target.Database.BeginTransactionAsync();
target.Categorias.AddRange(categories);
target.Usuarios.AddRange(users);
await target.SaveChangesAsync();

target.Productos.AddRange(products);
target.Direcciones.AddRange(addresses);
target.Carritos.AddRange(carts);
await target.SaveChangesAsync();

target.DetallesCarrito.AddRange(cartDetails);
target.Pedidos.AddRange(orders);
await target.SaveChangesAsync();

target.DetallesPedido.AddRange(orderDetails);
await target.SaveChangesAsync();

foreach (var table in new[] { "Usuarios", "Categorias", "Productos", "Direcciones", "Carritos", "DetallesCarrito", "Pedidos", "DetallesPedido" })
{
    var resetSequenceSql = $"SELECT setval(pg_get_serial_sequence('public.\"{table}\"', 'Id'), COALESCE(MAX(\"Id\"), 1), COUNT(*) > 0) FROM public.\"{table}\";";
    await target.Database.ExecuteSqlRawAsync(resetSequenceSql);
}

await transaction.CommitAsync();
Console.WriteLine("Migración completada. Se copiaron los datos de SQL Server a PostgreSQL sin modificar el origen:");
Console.WriteLine($"  Categorías: {categories.Count}");
Console.WriteLine($"  Usuarios: {users.Count}");
Console.WriteLine($"  Productos y existencias: {products.Count}");
Console.WriteLine($"  Direcciones: {addresses.Count}");
Console.WriteLine($"  Carritos y detalles: {carts.Count} / {cartDetails.Count}");
Console.WriteLine($"  Pedidos y detalles: {orders.Count} / {orderDetails.Count}");
return 0;
