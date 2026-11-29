# Steam Verde

Tienda web de videojuegos con un frontend hecho en React y una API en ASP.NET Core. La API administra usuarios, catálogo, direcciones, carrito y pedidos; SQL Server conserva los datos.

## Contenido

- [Tecnologías y estructura](#tecnologías-y-estructura)
- [Requisitos](#requisitos)
- [Instalar y ejecutar](#instalar-y-ejecutar)
- [Cómo funciona](#cómo-funciona)
- [Base de datos](#base-de-datos)
- [API y rutas](#api-y-rutas)
- [Frontend: funciones y estado actual](#frontend-funciones-y-estado-actual)
- [Comandos útiles](#comandos-útiles)
- [Solución de problemas](#solución-de-problemas)

## Tecnologías y estructura

```text
PROYECTO_FINAL/
├── src/                         # Aplicación React
│   ├── components/              # Encabezado, tarjetas y formularios
│   ├── data/                    # Catálogo local de demostración
│   ├── services/                # Llamadas HTTP, autenticación y sesión
│   ├── App.jsx                  # Rutas y estado principal de la tienda
│   └── main.jsx                 # Punto de entrada de React
├── public/                      # Archivos públicos del frontend
├── backend/SteamVerde.Api/      # API ASP.NET Core y acceso a datos
│   ├── Controllers/             # Rutas HTTP y reglas de cada operación
│   ├── Contracts/               # Solicitudes, respuestas y validaciones
│   ├── Data/                    # DbContext y carga inicial de datos
│   ├── Models/Entities.cs        # Entidades almacenadas en SQL Server
│   ├── Security/                # Contraseñas y autenticación JWT
│   └── Program.cs               # Configuración e inicio de la API
├── .env.example                 # Ejemplo de configuración del frontend
└── README.md
```

El recorrido general de una petición es:

```mermaid
flowchart LR
    U[Persona usuaria] --> F[Frontend React]
    F -->|HTTP y JSON| A[API ASP.NET Core]
    A --> C[Controladores y validaciones]
    C --> D[Entity Framework Core]
    D --> S[(SQL Server)]
```

## Requisitos

- Node.js y npm.
- .NET 10 SDK.
- SQL Server, por ejemplo SQL Server Express con una instancia llamada `SQLEXPRESS`.
- Visual Studio, VS Code o cualquier editor para revisar el código.

Al clonar el repositorio, abre la carpeta raíz `PROYECTO_FINAL` (la que contiene `package.json` y `backend`). El archivo `.gitignore` excluye archivos locales como `.env`, `appsettings.Development.json`, `node_modules`, `bin` y `obj`; cada computadora debe crear su propia configuración y restaurar sus dependencias.

## Instalar y ejecutar

Abre PowerShell en la carpeta del proyecto, la que contiene `package.json` y `backend`:

```powershell
cd "RUTA DEL PROYECTO"
```

### 1. Configurar SQL Server y la API

La cadena de conexión predeterminada apunta a `.\SQLEXPRESS` y a la base `SteamVerdeDb`. Si tu instancia tiene otro nombre, cambia `ConnectionStrings:DefaultConnection` en `backend/SteamVerde.Api/appsettings.json`.

En el perfil local `Development`, la API incluye una clave JWT de desarrollo para permitir registro e inicio de sesión en un clon nuevo. Esa clave solo se usa en desarrollo; producción exige configurar `Jwt:Secret` mediante una variable de entorno o una configuración segura.

Si tu SQL Server no usa `SQLEXPRESS` o quieres configurar una cuenta administradora local, crea una configuración propia copiando el ejemplo:

```powershell
Copy-Item backend/SteamVerde.Api/appsettings.Development.example.json backend/SteamVerde.Api/appsettings.Development.json
```

Edita `appsettings.Development.json` con tu cadena de conexión y las credenciales locales del administrador. Puedes definir allí tu propia clave JWT para reemplazar la clave de desarrollo. El `.gitignore` excluye este archivo local. No subas credenciales reales al repositorio.

Inicia la API en una terminal:

```powershell
dotnet run --project backend/SteamVerde.Api --launch-profile http
```

La API queda en `http://localhost:5155`. El perfil `http` fija ese puerto; además, si se inicia sin un perfil, el proyecto usa el mismo puerto por defecto. Comprueba que aparezca `Now listening on: http://localhost:5155` en la terminal. Al iniciar, conecta con SQL Server, crea las tablas que falten y agrega los datos iniciales cuando la base está vacía.

### 2. Configurar e iniciar el frontend

En otra terminal, desde la raíz del proyecto, instala las dependencias:

```powershell
npm install
```

Crea `.env` a partir del ejemplo y verifica que la API local esté configurada:

```powershell
Copy-Item .env.example .env
```

Contenido esperado para desarrollo local:

```dotenv
VITE_API_URL=http://localhost:5155
VITE_DEMO_MODE=false
```

Inicia Vite:

```powershell
npm run dev
```

Abre `http://localhost:5173`. El puerto está fijado para coincidir con CORS; si ya está ocupado, Vite avisa y se detiene en vez de usar otro puerto y dejar de conectar con la API. Mantén ambas terminales abiertas mientras trabajas: una ejecuta la API y la otra el frontend.

### Modo demostración

En desarrollo, si no existe `.env` o no se define `VITE_API_URL`, el frontend usa por defecto `http://localhost:5155`; así puede conectarse a la API después de clonar sin crear ese archivo. Copiar `.env.example` es útil para cambiar esa dirección o activar el modo demostración. Para mostrar el catálogo local sin API, establece `VITE_DEMO_MODE=true`; los datos están en `src/data/demoProducts.js`. Para volver al servidor usa `VITE_DEMO_MODE=false` y confirma que la API esté activa.

## Cómo funciona

### Inicio del servidor y carga de datos

`Program.cs` registra los controladores, Entity Framework Core con el proveedor de SQL Server, CORS para el frontend local y el manejador de autenticación Bearer. También ofrece `GET /api/health` para comprobar que la API responde. Durante el inicio se ejecuta `SeedData`: agrega seis categorías, los quince juegos y la cuenta de administrador configurada si todavía no existen.

### Catálogo en el navegador

`src/services/productService.js` obtiene productos y categorías de la API. Puede enviar `categoriaId` y `buscar` como filtros. Si está activado el modo demostración, usa el catálogo local en lugar de las llamadas al servidor. Los componentes muestran los resultados, los estados de carga y los errores.

Cada juego contiene `Id`, `Nombre`, `Descripcion`, `Precio`, `Stock`, `ImagenUrl`, `CategoriaId`, `Activo` y `FechaAlta`. Las imágenes del catálogo pueden depender de servicios externos.

### Registro, inicio de sesión y sesión

El formulario de registro envía nombre, apellidos, email, teléfono, contraseña y confirmación a `POST /api/auth/registro`. El inicio de sesión envía email y contraseña a `POST /api/auth/login`. Si los datos son válidos, la API devuelve un token JWT y los datos públicos del usuario.

La API almacena contraseñas como hashes PBKDF2 con sal aleatoria; no devuelve la contraseña ni su hash. El frontend guarda el token y el usuario en `localStorage` bajo la clave `steam-verde.session`. Al hacer peticiones, `src/services/api.js` agrega `Authorization: Bearer <token>`. Al recargar, la aplicación comprueba la sesión con `GET /api/auth/perfil`; cerrar sesión elimina los datos guardados en el navegador. Los tokens duran ocho horas.

### Datos y relaciones

Entity Framework Core convierte las entidades de `Models/Entities.cs` en tablas. `AppDbContext` define índices, restricciones y relaciones. Las entidades principales son:

- `Usuario`: datos de cuenta, rol, estado y hash de contraseña.
- `Categoria` y `Producto`: organización y detalles del catálogo.
- `Direccion`: domicilios pertenecientes a un usuario.
- `Carrito` y `DetalleCarrito`: carrito del usuario y sus productos.
- `Pedido` y `DetallePedido`: compra, dirección, artículos y precio registrado al comprar.

Los contratos en `Contracts/ApiContracts.cs` validan las entradas, por ejemplo el formato de email, teléfono y código postal, cantidades positivas y confirmación de contraseña.

### Carrito y compra

La API permite añadir, cambiar y quitar productos. Comprueba que el producto esté activo y que haya existencias. Al crear un pedido, valida la dirección y el contenido del carrito, guarda el precio vigente como parte del pedido, descuenta el inventario y vacía el carrito. La operación de compra se ejecuta en una transacción para evitar dejar cambios parciales.

El envío cuesta `$99` si el subtotal es menor a `$999`; desde `$999` es gratis. El cliente puede cancelar un pedido pendiente y el sistema devuelve las unidades al inventario. El administrador puede cambiar estados permitidos y, si cancela un pedido, también se restituye el stock.

## Base de datos

La base y sus archivos viven en SQL Server, fuera del repositorio. El código fuente contiene la configuración para crear el esquema y cargar datos de ejemplo; no contiene la base local ni sus archivos `.mdf`/`.ldf`.

Actualmente el inicio usa `EnsureCreated`, que crea la base y las tablas cuando no existen. No se han configurado migraciones de Entity Framework. `EnsureCreated` no actualiza una base ya creada cuando cambia el modelo; para cambios de esquema habrá que preparar migraciones o recrear la base local de desarrollo con cuidado.

Para revisar las tablas y filas, abre SQL Server Management Studio, conéctate a la misma instancia de la cadena de conexión y expande `Databases > SteamVerdeDb > Tables`. Las tablas se pueden consultar con clic derecho y **Select Top 1000 Rows**.

## API y rutas

Las rutas protegidas requieren `Authorization: Bearer <token>`. Las rutas de administración también requieren el rol `Administrador`. La API devuelve JSON. Los errores de validación suelen responder con `400`; las operaciones protegidas pueden responder `401` sin sesión o `403` sin permisos.

| Método | Ruta | Acceso | Función |
|---|---|---|---|
| `GET` | `/api/health` | Público | Estado de la API. |
| `POST` | `/api/auth/registro` | Público | Crear cuenta de cliente e iniciar sesión. |
| `POST` | `/api/auth/login` | Público | Validar credenciales y emitir JWT. |
| `GET` | `/api/auth/perfil` | Usuario | Consultar el perfil de la sesión. |
| `PUT` | `/api/auth/perfil` | Usuario | Actualizar datos del perfil. |
| `GET` | `/api/categorias` | Público | Listar categorías activas. |
| `POST` | `/api/categorias` | Administrador | Crear categoría. |
| `PUT` | `/api/categorias/{id}` | Administrador | Editar categoría. |
| `DELETE` | `/api/categorias/{id}` | Administrador | Desactivar categoría. |
| `GET` | `/api/productos?categoriaId=&buscar=` | Público | Listar y filtrar productos activos. |
| `GET` | `/api/productos/{id}` | Público | Consultar producto por identificador. |
| `POST` | `/api/productos` | Administrador | Crear producto. |
| `PUT` | `/api/productos/{id}` | Administrador | Editar producto. |
| `DELETE` | `/api/productos/{id}` | Administrador | Desactivar producto. |
| `GET`, `POST` | `/api/direcciones` | Usuario | Listar y registrar direcciones propias. |
| `GET`, `PUT`, `DELETE` | `/api/direcciones/{id}` | Usuario | Consultar, editar o eliminar una dirección propia. |
| `GET` | `/api/carrito` | Usuario | Ver carrito, subtotal, envío y total. |
| `POST` | `/api/carrito/items` | Usuario | Agregar `{ "productoId": 1, "cantidad": 1 }`. |
| `PUT` | `/api/carrito/items/{id}` | Usuario | Cambiar cantidad con `{ "cantidad": 2 }`. |
| `DELETE` | `/api/carrito/items/{id}` | Usuario | Quitar un producto del carrito. |
| `GET` | `/api/pedidos` | Usuario | Consultar los pedidos propios. |
| `GET` | `/api/pedidos/{id}` | Usuario | Ver un pedido propio. |
| `POST` | `/api/pedidos` | Usuario | Crear pedido con `direccionId` y `metodoPago`. |
| `PUT` | `/api/pedidos/{id}/cancelar` | Usuario | Cancelar pedido pendiente. |
| `GET` | `/api/admin/pedidos?estado=` | Administrador | Consultar pedidos y filtrar por estado. |
| `PUT` | `/api/admin/pedidos/{id}/estado` | Administrador | Cambiar estado de pedido. |
| `GET` | `/api/admin/resumen` | Administrador | Consultar ventas, pedidos y productos con poco stock. |

Los valores aceptados para el método de pago son `Tarjeta`, `Transferencia` y `ContraEntrega`. Los estados posibles son `Pendiente`, `Pagado`, `Enviado`, `Entregado` y `Cancelado`; la API aplica transiciones permitidas.

## Frontend: funciones y estado actual

La aplicación tiene rutas para `/` (tienda), `/juego/:productId` (detalle), `/carrito`, `/iniciar-sesion`, `/registro` y una página para rutas no encontradas. Incluye búsqueda, filtro por categoría, orden por nombre o precio y catálogo adaptable con 15 juegos, entre ellos ARC Raiders, HELLDIVERS 2 y Resident Evil 2, 3 y 4.

El catálogo y los formularios de inicio de sesión y registro se comunican con la API. El carrito que se ve en el frontend todavía es de demostración y mantiene estado local; las rutas de carrito, compra, direcciones, pedidos y administración existen en el backend, pero sus pantallas aún no están conectadas a ellas. Por eso, algunas operaciones disponibles en la API no se pueden realizar todavía desde la interfaz.

## Comandos útiles

Desde la raíz del proyecto:

```powershell
npm run dev       # Inicia el servidor de desarrollo de Vite
npm run build     # Genera la versión de producción en dist/
npm run preview   # Sirve localmente la compilación de dist/
npm run lint      # Revisa el código frontend con ESLint
```

Para ejecutar la API:

```powershell
dotnet run --project backend/SteamVerde.Api --launch-profile http
```

## Solución de problemas

- **`dotnet` no encuentra el framework o no compila:** instala el .NET 10 SDK y desde la raíz ejecuta `dotnet restore backend/SteamVerde.Api` antes de iniciar.
- **La API muestra `Configura Jwt:Secret`:** primero inicia con `dotnet run --project backend/SteamVerde.Api --launch-profile http`, que activa `Development` y usa la clave local de desarrollo. Si el mensaje continúa (por ejemplo, si tu copia todavía no incluye ese ajuste), desde la raíz del repositorio crea el archivo de configuración local y vuelve a iniciar la API:

  ```powershell
  Copy-Item backend/SteamVerde.Api/appsettings.Development.example.json backend/SteamVerde.Api/appsettings.Development.json
  dotnet run --project backend/SteamVerde.Api --launch-profile http
  ```

  `appsettings.Development.json` está excluido de Git porque es configuración local; no lo subas al repositorio. Fuera del perfil `Development`, configura `Jwt__Secret` mediante una variable de entorno segura.
- **No conecta a SQL Server o aparece un error al iniciar la API:** confirma que SQL Server Express está instalado y ejecutándose, que `ConnectionStrings:DefaultConnection` coincide con la instancia y que puedes conectarte a ella desde SSMS. La API necesita una base disponible porque crea el esquema y carga los datos al arrancar.
- **La API no está en el puerto esperado:** arráncala con `dotnet run --project backend/SteamVerde.Api --launch-profile http` y comprueba `http://localhost:5155/api/health`. Si ese puerto está ocupado, cierra la otra aplicación que lo usa.
- **Vite indica que el puerto 5173 está ocupado:** cierra el proceso que lo ocupa y vuelve a ejecutar `npm run dev`. El proyecto no usa otro puerto automáticamente porque ese cambio requiere actualizar CORS y `VITE_API_URL`.
- **El navegador muestra un error de red o CORS:** verifica que `http://localhost:5155/api/health` responda y que abras el frontend en `http://localhost:5173`. Si configuraste un `.env`, revisa que `VITE_API_URL=http://localhost:5155` y reinicia Vite.
- **Cambiaste `.env` y sigue usando el valor anterior:** detén Vite con `Ctrl+C` y vuelve a ejecutar `npm run dev`; Vite lee las variables al iniciar.
- **No aparecen juegos:** comprueba que `VITE_DEMO_MODE=false`, que la URL de API sea correcta y que SQL Server esté disponible. También puedes revisar `GET /api/health` y `GET /api/productos`.
- **Falla el inicio de sesión de administrador:** revisa el email y contraseña definidos en la configuración local de desarrollo; esa cuenta se carga en la base durante el inicio de la API.
- **La base ya existía antes de agregar el seed:** detén la API, revisa los datos en SSMS y vuelve a iniciarla. No borres la base si contiene información que quieras conservar.
