# Steam Verde

Steam Verde es una tienda de videojuegos hecha con React y ASP.NET Core. El sitio obtiene los juegos, cuentas, direcciones, carritos y pedidos de una API REST; la API guarda la información en SQL Server.

Esta guía explica cómo preparar una computadora nueva, iniciar el proyecto, probar sus funciones y resolver los problemas de arranque más comunes.

## 1. Requisitos

Instala estas herramientas antes de ejecutar los comandos:

- **Git**, para clonar el repositorio.
- **Node.js LTS y npm**, para instalar y ejecutar el frontend.
- **.NET 10 SDK**, para compilar y ejecutar la API.
- **SQL Server Express**, con una instancia llamada `SQLEXPRESS`, y **SQL Server Management Studio (SSMS)** si quieres consultar las tablas.
- **Visual Studio Code** es opcional; puedes usar cualquier editor.

Comprueba que Git, Node, npm y .NET estén disponibles en PowerShell:

```powershell
git --version
node --version
npm --version
dotnet --list-sdks
```

La lista de SDK de .NET debe incluir una versión `10.0.x`. Para comprobar el servicio de SQL Server Express:

```powershell
Get-Service -Name 'MSSQL$SQLEXPRESS'
```

Si aparece detenido, abre PowerShell como administrador e inícialo:

```powershell
Start-Service -Name 'MSSQL$SQLEXPRESS'
```

La base de datos no se descarga ni se sube a Git. SQL Server la crea en la primera ejecución de la API. Las migraciones y los datos iniciales sí están en el repositorio.

## 2. Clonar el repositorio

Abre PowerShell en la carpeta donde guardarás el proyecto y ejecuta:

```powershell
git clone https://github.com/eml-rdz/SteamVerde.git
cd SteamVerde
```

`git clone` descarga los archivos del proyecto. `cd SteamVerde` entra a la carpeta que contiene `package.json` y `backend`.

Si ya tienes el proyecto clonado, no vuelvas a clonarlo: abre PowerShell en su carpeta. Puedes confirmar que estás en la ubicación correcta con:

```powershell
Get-Location
Get-ChildItem
```

Debes ver `package.json`, `.env`, `src` y la carpeta `backend`.

## 3. Preparar e iniciar la API

Desde la carpeta raíz del proyecto, restaura los paquetes de .NET:

```powershell
dotnet restore .\backend\SteamVerde.Api\SteamVerde.Api.csproj
```

`dotnet restore` descarga las dependencias declaradas por la API. Luego inicia el backend:

```powershell
dotnet run --project .\backend\SteamVerde.Api\SteamVerde.Api.csproj --launch-profile http
```

Deja esta terminal abierta. La API escucha en `http://localhost:5155`. Al arrancar:

1. Se conecta a SQL Server Express usando la instancia `SQLEXPRESS`.
2. Crea la base `SteamVerdeDb` si todavía no existe y aplica las migraciones versionadas.
3. Carga seis categorías y 15 videojuegos si el catálogo está vacío.
4. Crea la cuenta de administración local si todavía no existe.

Comprueba que la API esté activa visitando `http://localhost:5155/api/health`. La respuesta debe indicar `status: ok`. La documentación interactiva de los endpoints está en `http://localhost:5155/swagger`.

### Si tu SQL Server usa otra instancia

La configuración incluida espera `Server=.\\SQLEXPRESS`. Si tu instancia tiene otro nombre, crea una configuración local que Git ignora. Desde la raíz del proyecto:

```powershell
Copy-Item .\backend\SteamVerde.Api\appsettings.Development.example.json .\backend\SteamVerde.Api\appsettings.Development.json
```

Abre `backend/SteamVerde.Api/appsettings.Development.json` y agrega o modifica la sección `ConnectionStrings` con el nombre de tu instancia. Por ejemplo:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\TU_INSTANCIA;Database=SteamVerdeDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
  },
  "Jwt": {
    "Secret": "clave-local-de-desarrollo-de-al-menos-32-caracteres"
  },
  "SeedAdmin": {
    "Email": "admin@steamverde.local",
    "Password": "SteamVerdeAdmin2026!"
  }
}
```

Conserva las comas y llaves del formato JSON. Este archivo es local y no se debe subir al repositorio. La configuración normal de `SQLEXPRESS` no requiere crear este archivo.

## 4. Preparar e iniciar el frontend

Abre una **segunda** ventana de PowerShell en la raíz del proyecto. Instala las dependencias de JavaScript:

```powershell
npm ci
```

`npm ci` instala las versiones guardadas en `package-lock.json`. El archivo `.env` ya está incluido y apunta a la API local en el puerto `5155`; por eso no necesitas crearlo ni editarlo para desarrollo local.

Inicia el sitio:

```powershell
npm run dev
```

Abre `http://localhost:5173` en el navegador. Mantén abiertas las dos terminales: una ejecuta la API y la otra el frontend. Para apagar cualquiera, vuelve a su terminal y presiona `Ctrl+C`.

## 5. Iniciar sesión y probar la tienda

En la página puedes crear una cuenta de cliente desde **Crear cuenta**. El catálogo, búsqueda, filtros, detalle de juegos, carrito, direcciones, checkout, pedidos y perfil usan la API.

La cuenta administrativa local de demostración es:

```text
Correo: admin@steamverde.local
Contraseña: SteamVerdeAdmin2026!
```

Entra con esa cuenta para abrir el panel de administración y gestionar productos, categorías y estados de pedidos. La cuenta se crea solo si no existe; si ya cambiaste su contraseña, usa la nueva.

También puedes importar `postman/Steam-Verde.postman_collection.json` y `postman/Steam-Verde-Local.postman_environment.json` en Postman. Selecciona el entorno **Steam Verde - Local** en el selector de ambientes; contiene `baseUrl`, `token` y `adminToken`. Las solicitudes de login guardan los JWT en el entorno activo para reutilizarlos en las rutas protegidas. La colección agrupa ejemplos para autenticación, catálogo, cliente, administrador y casos de error.

Para consultar la base con SSMS, conecta a `localhost\\SQLEXPRESS` o `.` con autenticación de Windows y abre la base `SteamVerdeDb`. Las tablas aparecen después del primer inicio correcto de la API.

## 6. Qué hace cada parte

```text
src/                         Sitio React: pantallas, rutas y estilos
src/components/              Encabezado y componentes reutilizables
src/context/                 Sesión y carrito compartidos entre pantallas
src/pages/                   Catálogo, cuenta, compra y panel de administración
src/services/                Solicitudes HTTP al backend
backend/SteamVerde.Api/      API REST en ASP.NET Core
backend/.../Controllers/     Reciben las solicitudes HTTP
backend/.../Services/        Aplican las reglas y validaciones del negocio
backend/.../Data/            Entity Framework, repositorio y datos iniciales
backend/.../Models/          Entidades que representan la información guardada
backend/.../Migrations/      Cambios versionados de las tablas de SQL Server
postman/                     Peticiones listas para importar en Postman
```

El navegador llama a la API usando JSON. Para las funciones de usuario, la API exige un token JWT; para el panel, también exige el rol de administrador. Los controladores delegan el trabajo a servicios, y estos acceden a SQL Server mediante el repositorio y Entity Framework Core.

La API valida existencias y calcula los importes del carrito y del pedido. Al confirmar una compra, guarda los productos y sus precios, descuenta el inventario y vacía el carrito dentro de una transacción. El pago del proyecto es simulado; no se ingresan datos bancarios reales.

## 7. Comandos de revisión y mantenimiento

Ejecuta estos comandos desde la raíz cuando quieras verificar que el proyecto compila:

```powershell
npm run lint
npm run build
dotnet build .\backend\SteamVerde.Api\SteamVerde.Api.csproj
```

`npm run lint` busca problemas de estilo y código en React. `npm run build` genera la versión de producción del frontend en `dist`. `dotnet build` compila la API.

Las migraciones existentes se aplican automáticamente al iniciar la API. Si en el futuro modificas entidades y necesitas crear una migración nueva, usa:

```powershell
cd .\backend\SteamVerde.Api
dotnet tool restore
dotnet tool run dotnet-ef migrations add NombreDelCambio
cd ..\..
```

`dotnet tool restore` instala la versión local de Entity Framework definida por el repositorio. `migrations add` crea los archivos que describen el cambio de esquema; conserva esos archivos en Git para que los demás puedan actualizar su base.

## 8. Solución de problemas

- **La API no inicia o muestra error de conexión:** confirma que SQL Server Express esté instalado y que `MSSQL$SQLEXPRESS` esté iniciado. Revisa el nombre de instancia en la configuración.
- **El navegador no conecta con la API:** inicia primero la API y comprueba `http://localhost:5155/api/health`. Revisa que `.env` contenga `VITE_API_URL=http://localhost:5155`; si cambias esa URL, reinicia Vite.
- **No abre `localhost:5155` o `localhost:5173`:** verifica que ambas terminales sigan ejecutándose y que ningún otro proceso esté usando esos puertos.
- **Faltan paquetes de JavaScript:** desde la raíz ejecuta `npm ci`.
- **Faltan paquetes de .NET:** desde la raíz ejecuta `dotnet restore .\backend\SteamVerde.Api\SteamVerde.Api.csproj`.
- **Cambiaste de computadora y no aparece tu cuenta o tus pedidos:** las cuentas y compras viven en la base local de SQL Server. Clonar el código no copia la base de datos de otra computadora.

## Configuración local y seguridad

`appsettings.Development.json`, `node_modules`, `dist`, `bin` y `obj` son archivos locales o generados y se excluyen de Git. `.env` se incluye para que el frontend local encuentre la API. La clave JWT y la cuenta predeterminadas son solo para desarrollo; no ejecutes el perfil `Development` en producción ni uses esas credenciales en un sitio publicado.
