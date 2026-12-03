import { randomBytes } from 'node:crypto'
import { db, ready } from '../lib/vercel-db.js'
import { createToken, hashPassword, readToken, verifyPassword } from '../lib/vercel-security.js'

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const fail = (status, message) => { throw new HttpError(status, message) }
const trim = value => typeof value === 'string' ? value.trim() : ''
const emailOf = value => trim(value).toLowerCase()
const idOf = value => /^\d+$/.test(String(value)) ? Number(value) : NaN
const ok = (res, status, value) => { res.statusCode = status; if (status === 204) return res.end(); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(value)) }
const noContent = res => ok(res, 204)

async function bodyOf(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  if (typeof req[Symbol.asyncIterator] !== 'function') return {}
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

function requireFields(body, fields) {
  for (const [key, { label, min = 1, max = Infinity }] of Object.entries(fields)) {
    const value = body[key]
    if (typeof value !== 'string' || value.trim().length < min || value.length > max) fail(400, `${label} no es válido.`)
  }
}

function authenticated(req, role) {
  const user = readToken(req)
  if (!user) fail(401, 'Inicia sesión para continuar.')
  if (role && user.role !== role) fail(403, 'No tienes permisos para realizar esta acción.')
  return user
}

const usuarioDto = row => ({ id: row.Id, nombre: row.Nombre, apellidos: row.Apellidos, email: row.Email, telefono: row.Telefono, rol: row.Rol, fechaRegistro: row.FechaRegistro, activo: row.Activo })
const categoriaDto = row => ({ id: row.Id, nombre: row.Nombre, descripcion: row.Descripcion, activa: row.Activa })
const productoDto = row => ({ id: row.Id, nombre: row.Nombre, descripcion: row.Descripcion, precio: Number(row.Precio), stock: row.Stock, imagenUrl: row.ImagenUrl, categoriaId: row.CategoriaId, activo: row.Activo, fechaAlta: row.FechaAlta })
const direccionDto = row => ({ id: row.Id, usuarioId: row.UsuarioId, calle: row.Calle, numeroExterior: row.NumeroExterior, numeroInterior: row.NumeroInterior, colonia: row.Colonia, ciudad: row.Ciudad, estado: row.Estado, codigoPostal: row.CodigoPostal, referencias: row.Referencias, predeterminada: row.Predeterminada })

async function productById(id, includeInactive = true) {
  const { rows } = await db().query(`SELECT p.* FROM "Productos" p JOIN "Categorias" c ON c."Id"=p."CategoriaId" WHERE p."Id"=$1 ${includeInactive ? '' : 'AND p."Activo" AND c."Activa"'}`, [id])
  return rows[0] || null
}

async function ensureCart(userId, client = db()) {
  const { rows } = await client.query('INSERT INTO "Carritos" ("UsuarioId","FechaActualizacion") VALUES ($1,now()) ON CONFLICT ("UsuarioId") DO UPDATE SET "UsuarioId"=EXCLUDED."UsuarioId" RETURNING *', [userId])
  return rows[0]
}

async function cartDto(userId) {
  const cart = await ensureCart(userId)
  const { rows } = await db().query(`SELECT d."Id",d."CarritoId",d."ProductoId",d."Cantidad",p."Nombre",p."Descripcion",p."Precio",p."Stock",p."ImagenUrl",p."CategoriaId",p."Activo",p."FechaAlta" FROM "DetallesCarrito" d JOIN "Productos" p ON p."Id"=d."ProductoId" WHERE d."CarritoId"=$1 ORDER BY d."Id"`, [cart.Id])
  const items = rows.map(row => ({ id: row.Id, carritoId: row.CarritoId, productoId: row.ProductoId, cantidad: row.Cantidad, producto: productoDto({ Id: row.ProductoId, Nombre: row.Nombre, Descripcion: row.Descripcion, Precio: row.Precio, Stock: row.Stock, ImagenUrl: row.ImagenUrl, CategoriaId: row.CategoriaId, Activo: row.Activo, FechaAlta: row.FechaAlta }) }))
  const subtotal = items.reduce((sum, item) => sum + item.producto.precio * item.cantidad, 0)
  const costoEnvio = !subtotal || subtotal >= 999 ? 0 : 99
  return { id: cart.Id, usuarioId: userId, fechaActualizacion: cart.FechaActualizacion, items, subtotal, costoEnvio, total: subtotal + costoEnvio }
}

async function orderDto(orderId, userId = null) {
  const params = userId === null ? [orderId] : [orderId, userId]
  const userFilter = userId === null ? '' : 'AND p."UsuarioId"=$2'
  const { rows } = await db().query(`SELECT p.*, a."Id" AS a_id,a."UsuarioId" AS a_usuarioid,a."Calle" AS a_calle,a."NumeroExterior" AS a_numeroexterior,a."NumeroInterior" AS a_numerointerior,a."Colonia" AS a_colonia,a."Ciudad" AS a_ciudad,a."Estado" AS a_estado,a."CodigoPostal" AS a_codigopostal,a."Referencias" AS a_referencias,a."Predeterminada" AS a_predeterminada FROM "Pedidos" p JOIN "Direcciones" a ON a."Id"=p."DireccionId" WHERE p."Id"=$1 ${userFilter}`, params)
  const row = rows[0]
  if (!row) return null
  const lines = await db().query(`SELECT d.*, p."Nombre" AS "NombreProducto" FROM "DetallesPedido" d LEFT JOIN "Productos" p ON p."Id"=d."ProductoId" WHERE d."PedidoId"=$1 ORDER BY d."Id"`, [orderId])
  return {
    id: row.Id, folio: row.Folio, usuarioId: row.UsuarioId, direccionId: row.DireccionId, fecha: row.Fecha,
    subtotal: Number(row.Subtotal), costoEnvio: Number(row.CostoEnvio), total: Number(row.Total), metodoPago: row.MetodoPago, estado: row.Estado,
    direccion: direccionDto({ Id: row.a_id, UsuarioId: row.a_usuarioid, Calle: row.a_calle, NumeroExterior: row.a_numeroexterior, NumeroInterior: row.a_numerointerior, Colonia: row.a_colonia, Ciudad: row.a_ciudad, Estado: row.a_estado, CodigoPostal: row.a_codigopostal, Referencias: row.a_referencias, Predeterminada: row.a_predeterminada }),
    items: lines.rows.map(item => ({ id: item.Id, pedidoId: item.PedidoId, productoId: item.ProductoId, cantidad: item.Cantidad, precioUnitario: Number(item.PrecioUnitario), subtotal: Number(item.Subtotal), nombreProducto: item.NombreProducto || 'Producto' })),
  }
}

async function ordersFor(userId = null, status = '') {
  const params = []
  let where = ''
  if (userId !== null) { params.push(userId); where = 'WHERE "UsuarioId"=$1' }
  if (status) { params.push(status); where += `${where ? ' AND' : 'WHERE'} "Estado"=$${params.length}` }
  const { rows } = await db().query(`SELECT "Id" FROM "Pedidos" ${where} ORDER BY "Fecha" DESC`, params)
  return Promise.all(rows.map(row => orderDto(row.Id)))
}

function validateProduct(body) {
  requireFields(body, { nombre: { label: 'Nombre', min: 2, max: 140 }, descripcion: { label: 'Descripción', min: 5, max: 4000 } })
  if (!Number.isFinite(Number(body.precio)) || Number(body.precio) < 0.01 || Number(body.precio) > 1_000_000_000) fail(400, 'El precio no es válido.')
  if (!Number.isInteger(body.stock) || body.stock < 0 || body.stock > 1_000_000) fail(400, 'El stock no es válido.')
  if (!Number.isInteger(body.categoriaId) || body.categoriaId < 1) fail(400, 'Selecciona una categoría válida.')
  if (typeof body.imagenUrl !== 'string' || body.imagenUrl.length > 1000 || (body.imagenUrl && !/^https?:\/\//i.test(body.imagenUrl))) fail(400, 'La URL de imagen no es válida.')
}

function validateAddress(body) {
  requireFields(body, {
    calle: { label: 'Calle', max: 120 }, numeroExterior: { label: 'Número exterior', max: 20 },
    colonia: { label: 'Colonia', max: 100 }, ciudad: { label: 'Ciudad', max: 100 },
    estado: { label: 'Estado', max: 100 }, codigoPostal: { label: 'Código postal', max: 10, min: 5 },
  })
  if (!/^\d{5}$/.test(body.codigoPostal)) fail(400, 'El código postal debe tener 5 dígitos.')
}

async function handler(req, res) {
  const pathname = new URL(req.url, 'http://vercel.local').pathname.replace(/\/+$/, '') || '/'
  const routeParam = req.query?.path
  const path = (Array.isArray(routeParam) ? routeParam.join('/') : routeParam || (pathname.startsWith('/api/') ? pathname.slice(5) : pathname.replace(/^\//, ''))).replace(/^\/+|\/+$/g, '')
  const method = req.method || 'GET'
  const query = new URL(req.url, 'http://vercel.local').searchParams
  const segments = path.split('/').filter(Boolean)
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await bodyOf(req) : {}

  if (path === 'health' && method === 'GET') return ok(res, 200, { status: 'ok', service: 'Steam Verde API' })

  if (path === 'auth/registro' && method === 'POST') {
    requireFields(body, { nombre: { label: 'Nombre', min: 2, max: 80 }, apellidos: { label: 'Apellidos', min: 2, max: 120 }, email: { label: 'Correo', max: 254 }, telefono: { label: 'Teléfono', max: 25 }, password: { label: 'Contraseña', min: 8, max: 100 }, confirmarPassword: { label: 'Confirmación de contraseña' } })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) fail(400, 'El correo electrónico no es válido.')
    if (!/^\+?[\d\s().-]{7,25}$/.test(body.telefono)) fail(400, 'El teléfono no es válido.')
    if (body.password !== body.confirmarPassword) fail(400, 'Las contraseñas no coinciden.')
    const email = emailOf(body.email)
    const client = await db().connect()
    try {
      await client.query('BEGIN')
      const inserted = await client.query('INSERT INTO "Usuarios" ("Nombre","Apellidos","Email","PasswordHash","Telefono","Rol","FechaRegistro","Activo") VALUES ($1,$2,$3,$4,$5,$6,now(),true) RETURNING *', [trim(body.nombre), trim(body.apellidos), email, hashPassword(body.password), trim(body.telefono), 'Cliente'])
      await client.query('INSERT INTO "Carritos" ("UsuarioId","FechaActualizacion") VALUES ($1,now())', [inserted.rows[0].Id])
      await client.query('COMMIT')
      const user = inserted.rows[0]
      return ok(res, 200, { token: createToken(user), usuario: usuarioDto(user) })
    } catch (error) { await client.query('ROLLBACK'); if (error.code === '23505') fail(409, 'Ese correo ya está registrado.'); throw error }
    finally { client.release() }
  }

  if (path === 'auth/login' && method === 'POST') {
    if (!body.email || !body.password) fail(400, 'Correo y contraseña son obligatorios.')
    const { rows } = await db().query('SELECT * FROM "Usuarios" WHERE "Email"=$1 AND "Activo"=true', [emailOf(body.email)])
    const user = rows[0]
    if (!user || !verifyPassword(body.password, user.PasswordHash)) fail(401, 'Correo o contraseña incorrectos.')
    return ok(res, 200, { token: createToken(user), usuario: usuarioDto(user) })
  }

  if (path === 'auth/perfil' && method === 'GET') {
    const user = authenticated(req)
    const result = await db().query('SELECT * FROM "Usuarios" WHERE "Id"=$1 AND "Activo"=true', [user.id])
    if (!result.rows[0]) fail(404, 'No se encontró la cuenta.')
    return ok(res, 200, usuarioDto(result.rows[0]))
  }

  if (path === 'auth/perfil' && method === 'PUT') {
    const user = authenticated(req)
    requireFields(body, { nombre: { label: 'Nombre', min: 2, max: 80 }, apellidos: { label: 'Apellidos', min: 2, max: 120 }, email: { label: 'Correo', max: 254 }, telefono: { label: 'Teléfono', max: 25 } })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || !/^\+?[\d\s().-]{7,25}$/.test(body.telefono)) fail(400, 'Correo o teléfono no válido.')
    const result = await db().query('UPDATE "Usuarios" SET "Nombre"=$1,"Apellidos"=$2,"Email"=$3,"Telefono"=$4 WHERE "Id"=$5 AND "Activo"=true RETURNING *', [trim(body.nombre), trim(body.apellidos), emailOf(body.email), trim(body.telefono), user.id])
    if (!result.rows[0]) fail(404, 'No se encontró la cuenta.')
    return ok(res, 200, usuarioDto(result.rows[0]))
  }

  if (path === 'categorias' && method === 'GET') {
    const include = query.get('incluirInactivas') === 'true'
    if (include) authenticated(req, 'Administrador')
    const result = await db().query(`SELECT * FROM "Categorias" ${include ? '' : 'WHERE "Activa"=true'} ORDER BY "Nombre"`)
    return ok(res, 200, result.rows.map(categoriaDto))
  }
  if (path === 'categorias' && method === 'POST') {
    authenticated(req, 'Administrador')
    requireFields(body, { nombre: { label: 'Nombre', min: 2, max: 60 } })
    if (typeof body.descripcion !== 'string' || body.descripcion.length > 250) fail(400, 'La descripción no es válida.')
    const { rows } = await db().query('INSERT INTO "Categorias" ("Nombre","Descripcion","Activa") VALUES ($1,$2,$3) RETURNING *', [trim(body.nombre), trim(body.descripcion), body.activa !== false])
    return ok(res, 201, categoriaDto(rows[0]))
  }
  if (segments[0] === 'categorias' && /^\d+$/.test(segments[1] || '')) {
    authenticated(req, 'Administrador')
    const id = idOf(segments[1])
    if (method === 'PUT') {
      requireFields(body, { nombre: { label: 'Nombre', min: 2, max: 60 } })
      if (typeof body.descripcion !== 'string' || body.descripcion.length > 250) fail(400, 'La descripción no es válida.')
      const { rows } = await db().query('UPDATE "Categorias" SET "Nombre"=$1,"Descripcion"=$2,"Activa"=$3 WHERE "Id"=$4 RETURNING *', [trim(body.nombre), trim(body.descripcion), body.activa !== false, id])
      if (!rows[0]) fail(404, 'No se encontró la categoría.')
      return ok(res, 200, categoriaDto(rows[0]))
    }
    if (method === 'DELETE') {
      const { rowCount } = await db().query('UPDATE "Categorias" SET "Activa"=false WHERE "Id"=$1', [id])
      if (!rowCount) fail(404, 'No se encontró la categoría.')
      return noContent(res)
    }
  }

  if (path === 'productos' && method === 'GET') {
    const include = query.get('incluirInactivos') === 'true'
    if (include) authenticated(req, 'Administrador')
    const params = []
    let where = include ? '' : 'WHERE p."Activo"=true AND c."Activa"=true'
    if (Number(query.get('categoriaId')) > 0) { params.push(Number(query.get('categoriaId'))); where += `${where ? ' AND' : 'WHERE'} p."CategoriaId"=$${params.length}` }
    if (query.get('buscar')?.trim()) { params.push(`%${query.get('buscar').trim()}%`); where += `${where ? ' AND' : 'WHERE'} p."Nombre" ILIKE $${params.length}` }
    const { rows } = await db().query(`SELECT p.* FROM "Productos" p JOIN "Categorias" c ON c."Id"=p."CategoriaId" ${where} ORDER BY p."Id"`, params)
    return ok(res, 200, rows.map(productoDto))
  }
  if (segments[0] === 'productos' && segments.length === 1 && method === 'POST') {
    authenticated(req, 'Administrador')
    validateProduct(body)
    const category = await db().query('SELECT 1 FROM "Categorias" WHERE "Id"=$1 AND "Activa"=true', [body.categoriaId])
    if (!category.rowCount) fail(400, 'Selecciona una categoría activa.')
    const { rows } = await db().query('INSERT INTO "Productos" ("Nombre","Descripcion","Precio","Stock","ImagenUrl","CategoriaId","Activo","FechaAlta") VALUES ($1,$2,$3,$4,$5,$6,$7,now()) RETURNING *', [trim(body.nombre), trim(body.descripcion), body.precio, body.stock, trim(body.imagenUrl), body.categoriaId, body.activo !== false])
    return ok(res, 201, productoDto(rows[0]))
  }
  if (segments[0] === 'productos' && /^\d+$/.test(segments[1] || '')) {
    const id = idOf(segments[1])
    if (segments.length === 2 && method === 'GET') {
      const include = query.get('incluirInactivo') === 'true'
      if (include) authenticated(req, 'Administrador')
      const row = await productById(id, include)
      if (!row) fail(404, 'No se encontró el producto.')
      return ok(res, 200, productoDto(row))
    }
    authenticated(req, 'Administrador')
    if (segments.length === 2 && method === 'PUT') {
      validateProduct(body)
      const category = await db().query('SELECT 1 FROM "Categorias" WHERE "Id"=$1 AND "Activa"=true', [body.categoriaId])
      if (!category.rowCount) fail(400, 'Selecciona una categoría activa.')
      const { rows } = await db().query('UPDATE "Productos" SET "Nombre"=$1,"Descripcion"=$2,"Precio"=$3,"Stock"=$4,"ImagenUrl"=$5,"CategoriaId"=$6,"Activo"=$7 WHERE "Id"=$8 RETURNING *', [trim(body.nombre), trim(body.descripcion), body.precio, body.stock, trim(body.imagenUrl), body.categoriaId, body.activo !== false, id])
      if (!rows[0]) fail(404, 'No se encontró el producto.')
      return ok(res, 200, productoDto(rows[0]))
    }
    if (segments.length === 2 && method === 'DELETE') {
      const { rowCount } = await db().query('UPDATE "Productos" SET "Activo"=false WHERE "Id"=$1', [id])
      if (!rowCount) fail(404, 'No se encontró el producto.')
      return noContent(res)
    }
  }

  if (path === 'direcciones' && method === 'GET') {
    const user = authenticated(req)
    const { rows } = await db().query('SELECT * FROM "Direcciones" WHERE "UsuarioId"=$1 ORDER BY "Predeterminada" DESC,"Id"', [user.id])
    return ok(res, 200, rows.map(direccionDto))
  }
  if (segments[0] === 'direcciones' && method === 'GET' && /^\d+$/.test(segments[1] || '')) {
    const user = authenticated(req)
    const { rows } = await db().query('SELECT * FROM "Direcciones" WHERE "Id"=$1 AND "UsuarioId"=$2', [idOf(segments[1]), user.id])
    if (!rows[0]) fail(404, 'No se encontró la dirección.')
    return ok(res, 200, direccionDto(rows[0]))
  }
  if (path === 'direcciones' && method === 'POST') {
    const user = authenticated(req)
    validateAddress(body)
    const client = await db().connect()
    try {
      await client.query('BEGIN')
      const existing = await client.query('SELECT 1 FROM "Direcciones" WHERE "UsuarioId"=$1 AND "Predeterminada"=true', [user.id])
      const isDefault = Boolean(body.predeterminada || !existing.rowCount)
      if (isDefault) await client.query('UPDATE "Direcciones" SET "Predeterminada"=false WHERE "UsuarioId"=$1', [user.id])
      const { rows } = await client.query('INSERT INTO "Direcciones" ("UsuarioId","Calle","NumeroExterior","NumeroInterior","Colonia","Ciudad","Estado","CodigoPostal","Referencias","Predeterminada") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *', [user.id, trim(body.calle), trim(body.numeroExterior), trim(body.numeroInterior) || null, trim(body.colonia), trim(body.ciudad), trim(body.estado), trim(body.codigoPostal), trim(body.referencias) || null, isDefault])
      await client.query('COMMIT')
      return ok(res, 201, direccionDto(rows[0]))
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  }
  if (segments[0] === 'direcciones' && /^\d+$/.test(segments[1] || '')) {
    const user = authenticated(req)
    const id = idOf(segments[1])
    if (method === 'PUT') {
      validateAddress(body)
      const client = await db().connect()
      try {
        await client.query('BEGIN')
        const current = await client.query('SELECT * FROM "Direcciones" WHERE "Id"=$1 AND "UsuarioId"=$2 FOR UPDATE', [id, user.id])
        if (!current.rows[0]) fail(404, 'No se encontró la dirección.')
        const row = current.rows[0]
        if (body.predeterminada) await client.query('UPDATE "Direcciones" SET "Predeterminada"=false WHERE "UsuarioId"=$1 AND "Id"<>$2', [user.id, id])
        else if (row.Predeterminada) {
          const replacement = await client.query('SELECT "Id" FROM "Direcciones" WHERE "UsuarioId"=$1 AND "Id"<>$2 ORDER BY "Id" LIMIT 1', [user.id, id])
          if (replacement.rows[0]) await client.query('UPDATE "Direcciones" SET "Predeterminada"=true WHERE "Id"=$1', [replacement.rows[0].Id])
        }
        const { rows } = await client.query('UPDATE "Direcciones" SET "Calle"=$1,"NumeroExterior"=$2,"NumeroInterior"=$3,"Colonia"=$4,"Ciudad"=$5,"Estado"=$6,"CodigoPostal"=$7,"Referencias"=$8,"Predeterminada"=$9 WHERE "Id"=$10 RETURNING *', [trim(body.calle), trim(body.numeroExterior), trim(body.numeroInterior) || null, trim(body.colonia), trim(body.ciudad), trim(body.estado), trim(body.codigoPostal), trim(body.referencias) || null, Boolean(body.predeterminada), id])
        await client.query('COMMIT')
        return ok(res, 200, direccionDto(rows[0]))
      } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    }
    if (method === 'DELETE') {
      const client = await db().connect()
      try {
        await client.query('BEGIN')
        const current = await client.query('SELECT * FROM "Direcciones" WHERE "Id"=$1 AND "UsuarioId"=$2 FOR UPDATE', [id, user.id])
        if (!current.rows[0]) fail(404, 'No se encontró la dirección.')
        const used = await client.query('SELECT 1 FROM "Pedidos" WHERE "DireccionId"=$1', [id])
        if (used.rowCount) fail(409, 'No se puede eliminar una dirección asociada a un pedido.')
        await client.query('DELETE FROM "Direcciones" WHERE "Id"=$1', [id])
        if (current.rows[0].Predeterminada) {
          const replacement = await client.query('SELECT "Id" FROM "Direcciones" WHERE "UsuarioId"=$1 ORDER BY "Id" LIMIT 1', [user.id])
          if (replacement.rows[0]) await client.query('UPDATE "Direcciones" SET "Predeterminada"=true WHERE "Id"=$1', [replacement.rows[0].Id])
        }
        await client.query('COMMIT')
        return noContent(res)
      } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    }
  }

  if (path === 'carrito' && method === 'GET') {
    const user = authenticated(req)
    return ok(res, 200, await cartDto(user.id))
  }
  if (path === 'carrito/items' && method === 'POST') {
    const user = authenticated(req)
    if (!Number.isInteger(body.productoId) || body.productoId < 1 || !Number.isInteger(body.cantidad) || body.cantidad < 1 || body.cantidad > 1000) fail(400, 'Producto o cantidad no válidos.')
    const client = await db().connect()
    try {
      await client.query('BEGIN')
      const product = await client.query('SELECT p.* FROM "Productos" p JOIN "Categorias" c ON c."Id"=p."CategoriaId" WHERE p."Id"=$1 AND p."Activo" AND c."Activa" FOR UPDATE OF p', [body.productoId])
      if (!product.rows[0]) fail(404, 'El producto no existe o está inactivo.')
      if (product.rows[0].Stock <= 0) fail(409, 'El producto está agotado.')
      const cart = await ensureCart(user.id, client)
      const line = await client.query('SELECT * FROM "DetallesCarrito" WHERE "CarritoId"=$1 AND "ProductoId"=$2 FOR UPDATE', [cart.Id, body.productoId])
      const quantity = (line.rows[0]?.Cantidad || 0) + body.cantidad
      if (quantity > product.rows[0].Stock) fail(409, 'La cantidad supera el stock disponible.')
      if (line.rows[0]) await client.query('UPDATE "DetallesCarrito" SET "Cantidad"=$1 WHERE "Id"=$2', [quantity, line.rows[0].Id])
      else await client.query('INSERT INTO "DetallesCarrito" ("CarritoId","ProductoId","Cantidad") VALUES ($1,$2,$3)', [cart.Id, body.productoId, body.cantidad])
      await client.query('UPDATE "Carritos" SET "FechaActualizacion"=now() WHERE "Id"=$1', [cart.Id])
      await client.query('COMMIT')
      return ok(res, 200, await cartDto(user.id))
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  }
  if (segments[0] === 'carrito' && segments[1] === 'items' && /^\d+$/.test(segments[2] || '')) {
    const user = authenticated(req)
    const itemId = idOf(segments[2])
    const cart = await ensureCart(user.id)
    if (method === 'PUT') {
      if (!Number.isInteger(body.cantidad) || body.cantidad < 1 || body.cantidad > 1000) fail(400, 'La cantidad no es válida.')
      const { rows } = await db().query('SELECT d."Id",p."Stock",p."Activo" FROM "DetallesCarrito" d JOIN "Productos" p ON p."Id"=d."ProductoId" WHERE d."Id"=$1 AND d."CarritoId"=$2', [itemId, cart.Id])
      if (!rows[0]) fail(404, 'No se encontró el artículo del carrito.')
      if (!rows[0].Activo || rows[0].Stock < body.cantidad) fail(409, 'La cantidad supera el stock disponible o el producto está inactivo.')
      await db().query('UPDATE "DetallesCarrito" SET "Cantidad"=$1 WHERE "Id"=$2', [body.cantidad, itemId])
      await db().query('UPDATE "Carritos" SET "FechaActualizacion"=now() WHERE "Id"=$1', [cart.Id])
      return ok(res, 200, await cartDto(user.id))
    }
    if (method === 'DELETE') {
      const { rowCount } = await db().query('DELETE FROM "DetallesCarrito" WHERE "Id"=$1 AND "CarritoId"=$2', [itemId, cart.Id])
      if (!rowCount) fail(404, 'No se encontró el artículo del carrito.')
      await db().query('UPDATE "Carritos" SET "FechaActualizacion"=now() WHERE "Id"=$1', [cart.Id])
      return noContent(res)
    }
  }

  if (path === 'pedidos' && method === 'GET') {
    const user = authenticated(req)
    return ok(res, 200, await ordersFor(user.id))
  }
  if (segments[0] === 'pedidos' && /^\d+$/.test(segments[1] || '') && segments.length === 2 && method === 'GET') {
    const user = authenticated(req)
    const order = await orderDto(idOf(segments[1]), user.id)
    if (!order) fail(404, 'No se encontró el pedido.')
    return ok(res, 200, order)
  }
  if (path === 'pedidos' && method === 'POST') {
    const user = authenticated(req)
    if (!Number.isInteger(body.direccionId) || body.direccionId < 1 || !['Tarjeta', 'Transferencia', 'ContraEntrega'].includes(body.metodoPago)) fail(400, 'Dirección o método de pago no válido.')
    const client = await db().connect()
    try {
      await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
      const address = await client.query('SELECT * FROM "Direcciones" WHERE "Id"=$1 AND "UsuarioId"=$2', [body.direccionId, user.id])
      if (!address.rows[0]) fail(400, 'Selecciona una de tus direcciones.')
      const cart = await client.query('SELECT * FROM "Carritos" WHERE "UsuarioId"=$1 FOR UPDATE', [user.id])
      if (!cart.rows[0]) fail(400, 'Tu carrito está vacío.')
      const lines = await client.query('SELECT d."Id" AS "DetalleId",d."ProductoId",d."Cantidad",p."Nombre",p."Precio",p."Stock",p."Activo",c."Activa" FROM "DetallesCarrito" d JOIN "Productos" p ON p."Id"=d."ProductoId" JOIN "Categorias" c ON c."Id"=p."CategoriaId" WHERE d."CarritoId"=$1 FOR UPDATE OF p', [cart.rows[0].Id])
      if (!lines.rowCount) fail(400, 'Tu carrito está vacío.')
      for (const line of lines.rows) if (!line.Activo || !line.Activa || line.Cantidad > line.Stock) fail(409, `No hay stock suficiente de ${line.Nombre}. Actualiza tu carrito.`)
      const subtotal = lines.rows.reduce((sum, line) => sum + Number(line.Precio) * line.Cantidad, 0)
      const shipping = subtotal >= 999 ? 0 : 99
      const folio = `SV-${new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}-${cryptoRandomId()}`
      const orderResult = await client.query('INSERT INTO "Pedidos" ("Folio","UsuarioId","DireccionId","Fecha","Subtotal","CostoEnvio","Total","MetodoPago","Estado") VALUES ($1,$2,$3,now(),$4,$5,$6,$7,$8) RETURNING *', [folio, user.id, body.direccionId, subtotal, shipping, subtotal + shipping, body.metodoPago, 'Pendiente'])
      const order = orderResult.rows[0]
      for (const line of lines.rows) {
        const changed = await client.query('UPDATE "Productos" SET "Stock"="Stock"-$1 WHERE "Id"=$2 AND "Stock">=$1', [line.Cantidad, line.ProductoId])
        if (!changed.rowCount) fail(409, `No hay stock suficiente de ${line.Nombre}. Actualiza tu carrito.`)
        await client.query('INSERT INTO "DetallesPedido" ("PedidoId","ProductoId","Cantidad","PrecioUnitario","Subtotal") VALUES ($1,$2,$3,$4,$5)', [order.Id, line.ProductoId, line.Cantidad, line.Precio, Number(line.Precio) * line.Cantidad])
      }
      await client.query('DELETE FROM "DetallesCarrito" WHERE "CarritoId"=$1', [cart.rows[0].Id])
      await client.query('UPDATE "Carritos" SET "FechaActualizacion"=now() WHERE "Id"=$1', [cart.rows[0].Id])
      await client.query('COMMIT')
      return ok(res, 201, await orderDto(order.Id, user.id))
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  }
  if (segments[0] === 'pedidos' && /^\d+$/.test(segments[1] || '') && segments[2] === 'cancelar' && method === 'PUT') {
    const user = authenticated(req)
    const id = idOf(segments[1])
    const client = await db().connect()
    try {
      await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
      const order = await client.query('SELECT * FROM "Pedidos" WHERE "Id"=$1 AND "UsuarioId"=$2 FOR UPDATE', [id, user.id])
      if (!order.rows[0]) fail(404, 'No se encontró el pedido.')
      if (order.rows[0].Estado !== 'Pendiente') fail(409, 'Solo puedes cancelar pedidos pendientes.')
      const lines = await client.query('SELECT * FROM "DetallesPedido" WHERE "PedidoId"=$1', [id])
      for (const item of lines.rows) await client.query('UPDATE "Productos" SET "Stock"="Stock"+$1 WHERE "Id"=$2', [item.Cantidad, item.ProductoId])
      await client.query('UPDATE "Pedidos" SET "Estado"=$1 WHERE "Id"=$2', ['Cancelado', id])
      await client.query('COMMIT')
      return ok(res, 200, await orderDto(id, user.id))
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  }

  if (path === 'admin/resumen' && method === 'GET') {
    authenticated(req, 'Administrador')
    const count = await db().query('SELECT count(*)::int AS count FROM "Pedidos"')
    const sales = await db().query('SELECT COALESCE(sum("Total"),0) AS total FROM "Pedidos" WHERE "Estado" IN (\'Pagado\',\'Enviado\',\'Entregado\')')
    const low = await db().query('SELECT * FROM "Productos" WHERE "Activo" AND "Stock"<=5 ORDER BY "Stock","Nombre"')
    return ok(res, 200, { totalPedidos: count.rows[0].count, ventasTotales: Number(sales.rows[0].total), productosStockBajo: low.rows.map(productoDto) })
  }
  if (path === 'admin/pedidos' && method === 'GET') {
    authenticated(req, 'Administrador')
    const status = query.get('estado') || ''
    if (status && !['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado'].includes(status)) fail(400, 'El estado indicado no existe.')
    return ok(res, 200, await ordersFor(null, status))
  }
  if (segments[0] === 'admin' && segments[1] === 'pedidos' && /^\d+$/.test(segments[2] || '') && segments[3] === 'estado' && method === 'PUT') {
    authenticated(req, 'Administrador')
    const id = idOf(segments[2])
    const next = body.estado
    if (!['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado'].includes(next)) fail(400, 'El estado indicado no existe.')
    const client = await db().connect()
    try {
      await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
      const found = await client.query('SELECT * FROM "Pedidos" WHERE "Id"=$1 FOR UPDATE', [id])
      if (!found.rows[0]) fail(404, 'No se encontró el pedido.')
      const current = found.rows[0].Estado
      const valid = (current === 'Pendiente' && ['Pagado', 'Cancelado'].includes(next)) || (current === 'Pagado' && ['Enviado', 'Cancelado'].includes(next)) || (current === 'Enviado' && next === 'Entregado')
      if (!valid) fail(409, `No se puede cambiar un pedido de ${current} a ${next}.`)
      if (next === 'Cancelado') {
        const lines = await client.query('SELECT * FROM "DetallesPedido" WHERE "PedidoId"=$1', [id])
        for (const item of lines.rows) await client.query('UPDATE "Productos" SET "Stock"="Stock"+$1 WHERE "Id"=$2', [item.Cantidad, item.ProductoId])
      }
      await client.query('UPDATE "Pedidos" SET "Estado"=$1 WHERE "Id"=$2', [next, id])
      await client.query('COMMIT')
      return ok(res, 200, await orderDto(id))
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  }

  fail(404, 'No se encontró el endpoint solicitado.')
}

function cryptoRandomId() { return randomBytes(8).toString('hex') }

export default async function api(req, res) {
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end() }
  try {
    await ready()
    return await handler(req, res)
  } catch (error) {
    const status = error instanceof HttpError ? error.status : error.code === '23505' ? 409 : 500
    const message = error instanceof HttpError ? error.message : error.code === '23505' ? 'Ya existe un registro con esos datos.' : 'Ocurrió un error al procesar la solicitud.'
    if (status === 500) console.error(error)
    return ok(res, status, { message })
  }
}
