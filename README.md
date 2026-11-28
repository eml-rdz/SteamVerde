# Steam Verde

Frontend de la tienda de videojuegos Steam Verde, construido con React, Vite y React Router.

## Iniciar en modo demostración

```bash
npm install
npm run dev
```

La tienda usa el catálogo de demostración cuando `VITE_DEMO_MODE=true` o no hay una URL de API. Los juegos de muestra están aislados en `src/data/demoProducts.js` y respetan los nombres de campos de la entidad `Producto` del proyecto.

## Conectar la API

Copia `.env.example` a `.env` y configura:

```dotenv
VITE_API_URL=https://tu-api-publicada.com
VITE_DEMO_MODE=false
```

El servicio consulta `GET /api/productos?categoriaId=&buscar=` y `GET /api/categorias`. Las peticiones viven en `src/services`; la URL no está escrita en los componentes.

## Incluido en esta primera etapa

- Catálogo adaptable con ARC Raiders, HELLDIVERS 2, Resident Evil 2, 3 y 4, y diez juegos más.
- Búsqueda, filtro por categoría, orden por nombre o precio y detalle de cada producto.
- Carrito de demostración con cantidades limitadas por stock, subtotal y envío de $99 debajo de $999.
- Rutas para la tienda, el detalle, el carrito, inicio de sesión y página 404.
- Mensajes de carga, error y catálogo vacío.

El login y el registro ya llaman a la API, guardan el JWT en el navegador y conservan la sesión al recargar. El checkout, pedidos, direcciones y panel de administración aún requieren conectar sus pantallas a la API.

## Comandos

```bash
npm run dev
npm run build
npm run lint
```

## Backend (.NET 10 y SQL Server)

El backend está en `backend/SteamVerde.Api`. Requiere una instancia SQL Server accesible. La configuración local apunta a `.\SQLEXPRESS`.

1. Copia `backend/SteamVerde.Api/appsettings.Development.example.json` como `appsettings.Development.json` y configura una clave JWT y una contraseña local para el administrador.
2. Ajusta `ConnectionStrings:DefaultConnection` en `appsettings.json` si tu instancia no se llama `SQLEXPRESS`.
3. Inicia la API desde la raíz del proyecto:

   ```powershell
   dotnet run --project backend/SteamVerde.Api
   ```

   La API se inicia en `http://localhost:5155`. Al arrancar crea las tablas si aún no existen y carga seis categorías, los 15 juegos y el administrador configurado.
4. En otra terminal ejecuta `npm run dev`. El `.env` local apunta a esta API y desactiva el catálogo de demostración.

### Rutas implementadas

- Autenticación y perfil: `/api/auth/registro`, `/api/auth/login`, `/api/auth/perfil`.
- Catálogo y categorías: `/api/productos`, `/api/categorias`, con edición administrativa protegida por rol.
- Direcciones y carrito del cliente: `/api/direcciones`, `/api/carrito`.
- Pedidos: `/api/pedidos` y las rutas administrativas bajo `/api/admin`.
- Estado de servicio: `/api/health`.

El JWT se envía como `Authorization: Bearer <token>`. Los estados, el stock, el precio al momento de comprar y el envío ($99 debajo de $999; gratis desde $999) se validan en la API. La base de datos local se crea con `EnsureCreated`; para cambios futuros de esquema conviene generar migraciones de EF Core.
