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

El login, registro, checkout, pedidos, direcciones y panel de administración requieren completar la integración con la API descrita en el documento de requisitos.

## Comandos

```bash
npm run dev
npm run build
npm run lint
```
