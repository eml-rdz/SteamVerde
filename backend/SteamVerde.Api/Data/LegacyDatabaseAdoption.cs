using Microsoft.EntityFrameworkCore;

namespace SteamVerde.Api.Data;

public static class LegacyDatabaseAdoption
{
    private const string InitialMigration = "20261129045920_InitialCreate";
    private static readonly string[] ExpectedTables =
    ["Usuarios", "Categorias", "Productos", "Direcciones", "Carritos", "DetallesCarrito", "Pedidos", "DetallesPedido"];

    // Older project versions used EnsureCreated. Mark their complete schema as the baseline migration
    // so switching to Migrate does not try to recreate existing tables or erase local student data.
    public static async Task AdoptIfNeededAsync(AppDbContext db)
    {
        if (!db.Database.IsSqlServer() || !await db.Database.CanConnectAsync()) return;
        if ((await db.Database.GetAppliedMigrationsAsync()).Any()) return;
        const string tableQuery = "SELECT COUNT(*) AS [Value] FROM sys.tables WHERE [name] IN (N'Usuarios', N'Categorias', N'Productos', N'Direcciones', N'Carritos', N'DetallesCarrito', N'Pedidos', N'DetallesPedido')";
        var tableCount = await db.Database.SqlQueryRaw<int>(tableQuery).SingleAsync();
        if (tableCount != ExpectedTables.Length) return;

        await db.Database.ExecuteSqlRawAsync("""
            IF OBJECT_ID(N'[__EFMigrationsHistory]', N'U') IS NULL
            BEGIN
                CREATE TABLE [__EFMigrationsHistory] (
                    [MigrationId] nvarchar(150) NOT NULL,
                    [ProductVersion] nvarchar(32) NOT NULL,
                    CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
                );
            END;
            INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
            VALUES ('20261129045920_InitialCreate', '10.0.0');
            """);
    }
}
