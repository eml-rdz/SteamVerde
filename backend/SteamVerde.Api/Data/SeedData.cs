using Microsoft.EntityFrameworkCore;
using SteamVerde.Api.Models;
using SteamVerde.Api.Security;

namespace SteamVerde.Api.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext db, IConfiguration configuration, PasswordService passwords)
    {
        if (!await db.Categorias.AnyAsync())
        {
            db.Categorias.AddRange(
                new Categoria { Nombre = "Acción", Descripcion = "Combate y adrenalina" },
                new Categoria { Nombre = "Aventura", Descripcion = "Historias para explorar" },
                new Categoria { Nombre = "RPG", Descripcion = "Mundos de rol y fantasía" },
                new Categoria { Nombre = "Terror", Descripcion = "Supervivencia y horror" },
                new Categoria { Nombre = "Indie", Descripcion = "Experiencias independientes" },
                new Categoria { Nombre = "Cooperativo", Descripcion = "Juega con tu equipo" });
            await db.SaveChangesAsync();
        }

        if (!await db.Productos.AnyAsync())
        {
            var today = DateTimeOffset.UtcNow;
            db.Productos.AddRange(
                Product("ARC Raiders", "Embark Studios", 1, 799, 18, 1808500, "Reúne recursos y sobrevive a máquinas letales en un mundo devastado.", today),
                Product("HELLDIVERS 2", "Arrowhead Game Studios", 6, 699, 24, 553850, "Lucha por la libertad en misiones cooperativas para tu escuadrón.", today),
                Product("Resident Evil 2", "CAPCOM", 4, 499, 12, 883710, "Sobrevive a la pesadilla de Raccoon City con Leon y Claire.", today),
                Product("Resident Evil 3", "CAPCOM", 4, 599, 9, 952060, "Escapa de una ciudad en ruinas mientras Nemesis te persigue.", today),
                Product("Resident Evil 4", "CAPCOM", 4, 899, 16, 2050650, "Rescata a la hija del presidente en esta aventura de acción y horror.", today),
                Product("Elden Ring", "FromSoftware", 3, 999, 15, 1245620, "Recorre las Tierras Intermedias y reclama el Círculo de Elden.", today),
                Product("Cyberpunk 2077", "CD PROJEKT RED", 2, 799, 20, 1091500, "Conviértete en V y busca la inmortalidad en Night City.", today),
                Product("Baldur's Gate 3", "Larian Studios", 3, 1199, 10, 1086940, "Reúne a tu grupo en una historia de los Reinos Olvidados.", today),
                Product("Hades", "Supergiant Games", 5, 249, 30, 1145360, "Desafía al dios de los muertos en este roguelike de acción.", today),
                Product("Hollow Knight", "Team Cherry", 5, 199, 25, 367520, "Explora el reino subterráneo de Hallownest.", today),
                Product("Stardew Valley", "ConcernedApe", 5, 179, 40, 413150, "Cultiva una nueva vida, pesca y conoce a la comunidad del Valle.", today),
                Product("Red Dead Redemption 2", "Rockstar Games", 2, 899, 11, 1174180, "Acompaña a Arthur Morgan en el fin del Viejo Oeste.", today),
                Product("The Witcher 3: Wild Hunt", "CD PROJEKT RED", 3, 499, 19, 292030, "Caza monstruos como Geralt de Rivia en un continente en guerra.", today),
                Product("God of War", "Santa Monica Studio", 1, 799, 8, 1593500, "Kratos y Atreus viajan por los reinos de la mitología nórdica.", today),
                Product("It Takes Two", "Hazelight Studios", 6, 699, 14, 1426210, "Una aventura cooperativa pensada para jugarse de a dos.", today));
            await db.SaveChangesAsync();
        }

        var adminAccounts = new[]
        {
            (Email: configuration["SeedAdmin:Email"], Password: configuration["SeedAdmin:Password"], Nombre: "Admin", Apellidos: "Steam Verde"),
            (Email: configuration["SeedAdminJahir:Email"], Password: configuration["SeedAdminJahir:Password"], Nombre: "Jahir", Apellidos: "Administrador")
        };

        foreach (var account in adminAccounts)
        {
            var adminEmail = account.Email?.Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(adminEmail) || string.IsNullOrWhiteSpace(account.Password) ||
                await db.Usuarios.AnyAsync(user => user.Email == adminEmail)) continue;

            db.Usuarios.Add(new Usuario
            {
                Nombre = account.Nombre,
                Apellidos = account.Apellidos,
                Email = adminEmail,
                PasswordHash = passwords.Hash(account.Password),
                Telefono = "0000000000",
                Rol = "Administrador",
                FechaRegistro = DateTimeOffset.UtcNow,
                Activo = true
            });
        }
        await db.SaveChangesAsync();
    }

    private static Producto Product(string name, string developer, int categoryId, decimal price, int stock, int appId, string description, DateTimeOffset date) => new()
    {
        Nombre = name,
        Descripcion = description,
        Precio = price,
        Stock = stock,
        ImagenUrl = $"https://cdn.akamai.steamstatic.com/steam/apps/{appId}/library_600x900_2x.jpg",
        CategoriaId = categoryId,
        Activo = true,
        FechaAlta = date
    };
}
