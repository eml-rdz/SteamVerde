using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Models;

namespace SteamVerde.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Direccion> Direcciones => Set<Direccion>();
    public DbSet<Carrito> Carritos => Set<Carrito>();
    public DbSet<DetalleCarrito> DetallesCarrito => Set<DetalleCarrito>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<DetallePedido> DetallesPedido => Set<DetallePedido>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasIndex(user => user.Email).IsUnique();
            entity.Property(user => user.Email).HasMaxLength(254).IsRequired();
            entity.Property(user => user.Nombre).HasMaxLength(80).IsRequired();
            entity.Property(user => user.Apellidos).HasMaxLength(120).IsRequired();
            entity.Property(user => user.Rol).HasMaxLength(20).IsRequired();
            entity.HasOne(user => user.Carrito).WithOne(cart => cart.Usuario)
                .HasForeignKey<Carrito>(cart => cart.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Categoria>(entity =>
        {
            entity.HasIndex(category => category.Nombre).IsUnique();
            entity.Property(category => category.Nombre).HasMaxLength(60).IsRequired();
            entity.Property(category => category.Descripcion).HasMaxLength(250);
        });

        modelBuilder.Entity<Producto>(entity =>
        {
            entity.Property(product => product.Nombre).HasMaxLength(140).IsRequired();
            entity.Property(product => product.Precio).HasPrecision(12, 2);
            entity.Property(product => product.ImagenUrl).HasMaxLength(1000);
            entity.HasOne(product => product.Categoria).WithMany(category => category.Productos)
                .HasForeignKey(product => product.CategoriaId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Direccion>(entity =>
        {
            entity.Property(address => address.Calle).HasMaxLength(120).IsRequired();
            entity.Property(address => address.NumeroExterior).HasMaxLength(20).IsRequired();
            entity.Property(address => address.Colonia).HasMaxLength(100).IsRequired();
            entity.Property(address => address.Ciudad).HasMaxLength(100).IsRequired();
            entity.Property(address => address.Estado).HasMaxLength(100).IsRequired();
            entity.Property(address => address.CodigoPostal).HasMaxLength(10).IsRequired();
            entity.HasOne(address => address.Usuario).WithMany(user => user.Direcciones)
                .HasForeignKey(address => address.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Carrito>().HasIndex(cart => cart.UsuarioId).IsUnique();
        modelBuilder.Entity<DetalleCarrito>().HasIndex(item => new { item.CarritoId, item.ProductoId }).IsUnique();
        modelBuilder.Entity<DetalleCarrito>().HasOne(item => item.Producto).WithMany()
            .HasForeignKey(item => item.ProductoId).OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Pedido>(entity =>
        {
            entity.HasIndex(order => order.Folio).IsUnique();
            entity.Property(order => order.Subtotal).HasPrecision(12, 2);
            entity.Property(order => order.CostoEnvio).HasPrecision(12, 2);
            entity.Property(order => order.Total).HasPrecision(12, 2);
            entity.Property(order => order.Estado).HasMaxLength(20).IsRequired();
            entity.Property(order => order.MetodoPago).HasMaxLength(30).IsRequired();
            entity.HasOne(order => order.Usuario).WithMany(user => user.Pedidos)
                .HasForeignKey(order => order.UsuarioId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(order => order.Direccion).WithMany()
                .HasForeignKey(order => order.DireccionId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DetallePedido>(entity =>
        {
            entity.Property(item => item.PrecioUnitario).HasPrecision(12, 2);
            entity.Property(item => item.Subtotal).HasPrecision(12, 2);
            entity.HasOne(item => item.Producto).WithMany()
                .HasForeignKey(item => item.ProductoId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
