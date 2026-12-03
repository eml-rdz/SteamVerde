# Steam Verde

Tienda de videojuegos construida con React y Vite. El sitio y la API viven en el mismo proyecto y dominio de Vercel: Vercel sirve el frontend estático y ejecuta la API mediante funciones Node.js bajo `/api`. La API usa PostgreSQL para guardar cuentas, catálogo, existencias, carritos y pedidos.

> La base PostgreSQL necesita un proveedor conectado a Vercel, como Neon. Vercel ejecuta la tienda y las funciones de API; el servicio PostgreSQL guarda los datos.

## Requisitos

- Git y Node.js LTS con npm.
- Para desplegar, una cuenta de Vercel y PostgreSQL conectado al proyecto (por ejemplo, Neon).
- .NET 10 SDK solo si se quiere ejecutar localmente la API ASP.NET existente o usar la herramienta de copia desde SQL Server.
- pgAdmin es opcional para consultar una base PostgreSQL.

## Clonar y ejecutar localmente

```powershell
git clone https://github.com/eml-rdz/SteamVerde.git
cd SteamVerde
npm ci
npm run dev
```

Con `npm run dev`, el frontend de Vite usa la API ASP.NET local en `http://localhost:5155`. En otra terminal, configura PostgreSQL en el archivo ignorado `backend/SteamVerde.Api/appsettings.Development.json` y ejecuta:

```powershell
dotnet restore .\backend\SteamVerde.Api\SteamVerde.Api.csproj
dotnet run --project .\backend\SteamVerde.Api\SteamVerde.Api.csproj --launch-profile http
```

Abre `http://localhost:5173`. La API aplica las migraciones al arrancar. Si creas una base local nueva, crea primero `SteamVerdeDb` en pgAdmin. La contraseña de PostgreSQL va solo en `appsettings.Development.json`, que `.gitignore` excluye.

Para probar localmente la función Node de Vercel en lugar de la API ASP.NET, configura en la terminal `POSTGRES_URL` y `JWT_SECRET` y ejecuta `npx vercel dev` desde la raíz. Requiere iniciar sesión en Vercel. La variable `SEED_ADMIN_JAHIR_PASSWORD` habilita el sembrado local del administrador cuando no exista.

## Desplegar todo desde un proyecto Vercel

1. Sube el repositorio a GitHub y en Vercel selecciona **Add New → Project** para importar `SteamVerde`.
2. Deja el directorio raíz como raíz del repositorio. `vercel.json` define `npm run build`, el directorio `dist` y la reescritura SPA para que funcionen las rutas del frontend.
3. Conecta PostgreSQL desde Vercel Marketplace/Neon. Asegúrate de que la cadena de conexión esté disponible como `POSTGRES_URL` (también se acepta `DATABASE_URL`). Usa la cadena pooled recomendada por el proveedor.
4. En **Settings → Environment Variables**, configura:

   | Variable | Uso |
   |---|---|
   | `POSTGRES_URL` | Conexión TLS a PostgreSQL; mantenla como secreto. |
   | `JWT_SECRET` | Secreto aleatorio de al menos 32 caracteres para firmar tokens. |
   | `SEED_ADMIN_JAHIR_PASSWORD` | Contraseña para crear `jahir@administrador.com` si no existe en la base. |

   `SEED_ADMIN_JAHIR_EMAIL` es opcional y por defecto vale `jahir@administrador.com`. `JWT_ISSUER` y `JWT_AUDIENCE` también son opcionales; usan los valores `SteamVerde.Api` y `SteamVerde.Client`.

5. Guarda las variables y despliega. La primera solicitud a la API crea las tablas que falten y carga categorías/juegos solo si el catálogo está vacío. Comprueba `https://TU-PROYECTO.vercel.app/api/health`, el catálogo en `/api/productos`, y después inicia sesión.

La API y el frontend comparten el dominio de Vercel: en producción el navegador usa rutas relativas `/api/...`; no hay que configurar una URL de Render ni CORS entre dominios. Vercel ejecuta las funciones Node, mientras el proveedor PostgreSQL mantiene los datos. Tras conectar GitHub, cada push a la rama de producción puede desplegar el proyecto automáticamente.

### Conservar la base local existente

Si se quiere usar en Neon la base PostgreSQL local que ya contiene juegos, existencias y la cuenta de Jahir, exporta `SteamVerdeDb` desde pgAdmin e impórtala en la base Neon antes de desplegar. Comprueba que el respaldo incluya esquema y datos. La API crea tablas faltantes, no borra el contenido existente y solo agrega el administrador si ese correo no está ya registrado. No pongas credenciales en Git.

Si partes de la antigua base SQL Server, primero usa `backend/SteamVerde.DataMigration` para copiar sus registros a una PostgreSQL vacía; después exporta/restaura esa base en el PostgreSQL conectado a Vercel.

## Cuentas de administrador

- Local ASP.NET: `admin@steamverde.local` / `SteamVerdeAdmin2026!`.
- Jahir: `jahir@administrador.com` / define `jahiradmin` como `SEED_ADMIN_JAHIR_PASSWORD` para una base nueva de demostración. En una base existente se conserva el hash de contraseña guardado.

El sembrado no sustituye contraseñas de cuentas existentes. En un despliegue público elige una contraseña segura y guárdala como variable secreta de Vercel.

## Rutas de API

Las funciones en `api/[...path].js` implementan los endpoints que consume el frontend:

- `/api/health`
- `/api/auth/registro`, `/api/auth/login`, `/api/auth/perfil`
- `/api/productos` y `/api/categorias`
- `/api/carrito` y `/api/carrito/items`
- `/api/direcciones`
- `/api/pedidos` y `/api/admin/pedidos`
- `/api/admin/resumen`

Las rutas protegidas validan JWT. Las operaciones de administrador requieren el rol `Administrador`. Las compras se guardan en transacción, descuentan inventario y vacían el carrito; cancelar un pedido permitido devuelve las existencias. El pago es simulado.

## Base de datos e inventario

El sembrado en `lib/vercel-db.js` conserva los 15 juegos y el inventario actual: ARC Raiders, HELLDIVERS 2, Resident Evil 2–4, Elden Ring, Cyberpunk 2077, Baldur's Gate 3, Hades, Hollow Knight, Stardew Valley, Red Dead Redemption 2, The Witcher 3, God of War e It Takes Two.

En pgAdmin, abre el Query Tool y consulta:

```sql
SELECT "Id", "Nombre", "Stock"
FROM "Productos"
ORDER BY "Id";
```

También se puede importar `postman/Steam-Verde.postman_collection.json` para revisar endpoints. En local la URL base es `http://localhost:5155`; en Vercel es el dominio del proyecto.

## Estructura

```text
src/                              React, vistas, componentes y estilos
src/services/                     Consumo HTTP de la API
api/[...path].js                  Función serverless con endpoints de tienda
lib/vercel-db.js                  PostgreSQL, esquema y datos iniciales
lib/vercel-security.js            Hash de contraseñas y JWT
backend/SteamVerde.Api/           API ASP.NET conservada para desarrollo local
backend/SteamVerde.DataMigration/ Herramienta de copia de datos SQL Server a PostgreSQL
postman/                          Colección y entorno Postman
vercel.json                       Construcción y rutas SPA en Vercel
```

## Comprobaciones

```powershell
npm run lint
npm run build
dotnet build .\backend\SteamVerde.Api\SteamVerde.Api.csproj
```

Para revisar formato de sintaxis de las funciones Node:

```powershell
node --check ".\api\[...path].js"
node --check .\lib\vercel-db.js
node --check .\lib\vercel-security.js
```

## Solución de problemas

- **La tienda no conecta con la API publicada:** confirma que el deploy incluya `api/[...path].js` y que `/api/health` responda.
- **Error de conexión a PostgreSQL:** revisa `POSTGRES_URL`, TLS y que la base permita conexiones desde las funciones de Vercel.
- **No aparece la cuenta de Jahir:** define `SEED_ADMIN_JAHIR_PASSWORD` y confirma que la base no tenga ya ese correo. El sembrado no restablece cuentas existentes.
- **No aparece el catálogo en una base vacía:** revisa los logs de la función de Vercel; la primera llamada inicializa el esquema y siembra los productos.
- **No se puede iniciar sesión con la contraseña de demostración tras importar una base:** define la contraseña correspondiente a la cuenta existente; los hashes no se reemplazan al desplegar.

## Seguridad

No subas `appsettings.Development.json`, credenciales PostgreSQL ni `JWT_SECRET`. Las variables de producción se guardan en Vercel. Los archivos `node_modules`, `dist`, `bin`, `obj` y `.vercel` son generados o locales y están ignorados por Git.
