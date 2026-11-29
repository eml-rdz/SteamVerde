import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import { useStore } from '../context/StoreContext'
import { updateProfile } from '../services/authService'
import {
  cancelOrder, createAddress, createCategory, createOrder, createProduct, deleteAddress,
  disableCategory, disableProduct, getAddresses, getAdminCategories, getAdminOrders,
  getAdminProducts, getAdminSummary, getOrder, getOrders, setOrderStatus, updateAddress,
  updateCategory, updateProduct,
} from '../services/storeService'

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const orderStates = ['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado']
const emptyAddress = { calle: '', numeroExterior: '', numeroInterior: '', colonia: '', ciudad: '', estado: '', codigoPostal: '', referencias: '', predeterminada: false }
const emptyProduct = { nombre: '', descripcion: '', precio: '', stock: '', imagenUrl: '', categoriaId: '', activo: true }

function useLoad(loader) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setData(await loader()) } catch (cause) { setError(cause.message || 'No fue posible cargar la información.') }
    finally { setLoading(false) }
  }, [loader])
  useEffect(() => { Promise.resolve().then(reload) }, [reload])
  return { data, setData, loading, error, reload }
}

function LoadState({ loading, error, empty, children }) {
  if (loading) return <div className="account-state" role="status">Cargando…</div>
  if (error) return <div className="account-state account-error" role="alert"><b>No se pudo completar la solicitud</b><p>{error}</p></div>
  if (empty) return <div className="account-state">{empty}</div>
  return children
}

function PageFrame({ title, description, children }) {
  const navigate = useNavigate()
  const { user, cartCount, signOut } = useStore()
  return <div className="store-shell account-shell">
    <div className="announcement"><span className="announcement-dot" /> STEAM VERDE · TU SIGUIENTE AVENTURA</div>
    <Header search="" onSearch={() => {}} cartCount={cartCount} user={user} onCartOpen={() => navigate(user ? '/carrito' : '/iniciar-sesion')} onSignIn={() => navigate('/iniciar-sesion')} onSignOut={() => { signOut(); navigate('/') }} />
    <main className="account-main">
      <nav className="account-nav" aria-label="Mi cuenta"><Link to="/">Tienda</Link><Link to="/carrito">Carrito</Link><Link to="/direcciones">Direcciones</Link><Link to="/pedidos">Mis pedidos</Link><Link to="/perfil">Perfil</Link>{user?.rol === 'Administrador' && <Link to="/admin">Administración</Link>}</nav>
      <div className="account-heading"><span className="eyebrow">{user?.rol === 'Administrador' ? 'STEAM VERDE · ADMIN' : 'STEAM VERDE · MI CUENTA'}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children}
    </main>
    <footer className="footer"><Link className="brand footer-brand" to="/"><span className="brand-mark">S<span>V</span></span><span className="brand-name">steam<span>verde</span><small>GAMES & GOOD TIMES</small></span></Link><span>Hecho por gamers, para gamers. © 2026 Steam Verde.</span><Link to="/">Volver a la tienda ↑</Link></footer>
  </div>
}

function RequireSignIn({ children }) {
  const { user, loadingSession } = useStore()
  const navigate = useNavigate()
  useEffect(() => { if (!loadingSession && !user) navigate('/iniciar-sesion', { replace: true }) }, [loadingSession, user, navigate])
  if (loadingSession || !user) return <div className="account-state">{loadingSession ? 'Verificando tu sesión…' : 'Redirigiendo al inicio de sesión…'}</div>
  return children
}

export function ProtectedPage({ children, admin = false }) {
  const { user, loadingSession } = useStore()
  const navigate = useNavigate()
  useEffect(() => {
    if (!loadingSession && !user) navigate('/iniciar-sesion', { replace: true })
    else if (!loadingSession && admin && user?.rol !== 'Administrador') navigate('/', { replace: true })
  }, [loadingSession, user, admin, navigate])
  if (loadingSession || !user || (admin && user.rol !== 'Administrador')) return <div className="account-state">{loadingSession ? 'Verificando acceso…' : 'Redirigiendo…'}</div>
  return children
}

export function CartPage() {
  const { cart, refreshCart, changeItemQuantity, removeItem, cartError } = useStore()
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  useEffect(() => { if (!cart) refreshCart().catch(() => {}) }, [cart, refreshCart])
  async function update(item, quantity) {
    setBusyId(item.id); setError('')
    try { if (quantity < 1) await removeItem(item.id); else await changeItemQuantity(item.id, quantity) }
    catch (cause) { setError(cause.message) } finally { setBusyId(null) }
  }
  const items = cart?.items || []
  return <PageFrame title="Tu carrito" description="Los artículos se guardan en tu cuenta y se conservan entre sesiones.">
    <LoadState loading={!cart && !cartError} error={cartError} empty={cart && items.length === 0 ? 'Tu carrito está vacío. Explora la tienda para agregar juegos.' : null}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="account-columns"><section className="account-panel">
        {items.map((item) => <article className="cart-row" key={item.id}><img src={item.producto.imagenUrl} alt={`Portada de ${item.producto.nombre}`} /><div className="cart-row-copy"><b>{item.producto.nombre}</b><small>{item.producto.stock > 0 ? `${item.producto.stock} disponibles` : 'Sin existencias'}</small><div className="quantity-control"><button disabled={busyId === item.id} onClick={() => update(item, item.cantidad - 1)} aria-label="Restar uno">−</button><span>{item.cantidad}</span><button disabled={busyId === item.id || item.cantidad >= item.producto.stock} onClick={() => update(item, item.cantidad + 1)} aria-label="Sumar uno">+</button><button className="text-button" disabled={busyId === item.id} onClick={() => update(item, 0)}>Eliminar</button></div></div><strong>{money.format(item.producto.precio * item.cantidad)}</strong></article>)}
      </section><aside className="account-panel order-summary"><h2>Resumen</h2><p><span>Subtotal</span><b>{money.format(cart?.subtotal || 0)}</b></p><p><span>Envío</span><b>{(cart?.costoEnvio || 0) === 0 ? 'Gratis' : money.format(cart.costoEnvio)}</b></p><p className="summary-total"><span>Total</span><b>{money.format(cart?.total || 0)}</b></p><Link className="checkout-button" to="/checkout">Continuar al checkout <span>→</span></Link></aside></div>
    </LoadState>
  </PageFrame>
}

export function AddressesPage() {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyAddress)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const { data: addresses, loading, error, reload } = useLoad(getAddresses)
  function edit(address) { setEditing(address?.id || null); setForm(address ? { ...address } : emptyAddress); setMessage('') }
  async function submit(event) {
    event.preventDefault(); setSaving(true); setMessage('')
    try { editing ? await updateAddress(editing, form) : await createAddress(form); edit(null); await reload() }
    catch (cause) { setMessage(cause.message) } finally { setSaving(false) }
  }
  async function remove(address) {
    if (!window.confirm(`¿Eliminar la dirección de ${address.calle}?`)) return
    try { await deleteAddress(address.id); await reload() } catch (cause) { setMessage(cause.message) }
  }
  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))
  return <PageFrame title="Direcciones de envío" description="Administra tus domicilios; puedes marcar uno como predeterminado.">
    <div className="account-columns address-columns"><section className="account-panel"><h2>{editing ? 'Editar dirección' : 'Agregar dirección'}</h2>
      <form className="data-form" onSubmit={submit}>
        {[['calle','Calle'],['numeroExterior','Número exterior'],['numeroInterior','Número interior (opcional)'],['colonia','Colonia'],['ciudad','Ciudad'],['estado','Estado'],['codigoPostal','Código postal'],['referencias','Referencias (opcional)']].map(([name,label]) => <label key={name}>{label}<input name={name} value={form[name] || ''} onChange={updateField} required={!['numeroInterior','referencias'].includes(name)} maxLength={name === 'codigoPostal' ? 5 : undefined} pattern={name === 'codigoPostal' ? '\\d{5}' : undefined} /></label>)}
        <label className="checkbox-field"><input type="checkbox" name="predeterminada" checked={Boolean(form.predeterminada)} onChange={updateField} /> Usar como predeterminada</label>
        {message && <p className="form-error" role="alert">{message}</p>}
        <button className="checkout-button" disabled={saving}>{saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar dirección'}<span>→</span></button>
        {editing && <button className="secondary-button" type="button" onClick={() => edit(null)}>Cancelar edición</button>}
      </form>
    </section><section className="account-panel"><h2>Mis direcciones</h2><LoadState loading={loading} error={error} empty={addresses?.length === 0 ? 'Todavía no tienes direcciones guardadas.' : null}>{addresses?.map((address) => <article className="address-card" key={address.id}><div><b>{address.calle} {address.numeroExterior}{address.numeroInterior ? `, int. ${address.numeroInterior}` : ''}</b>{address.predeterminada && <span className="status-pill">Predeterminada</span>}<p>{address.colonia}, {address.ciudad}, {address.estado}, C.P. {address.codigoPostal}</p>{address.referencias && <small>{address.referencias}</small>}</div><div className="row-actions"><button className="secondary-button" onClick={() => edit(address)}>Editar</button><button className="secondary-button" onClick={() => remove(address)}>Eliminar</button></div></article>)}</LoadState></section></div>
  </PageFrame>
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const { cart, refreshCart, setCart } = useStore()
  const { data: addresses, loading, error } = useLoad(getAddresses)
  const [addressId, setAddressId] = useState('')
  const [method, setMethod] = useState('Tarjeta')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => { if (!cart) refreshCart().catch(() => {}) }, [cart, refreshCart])
  const preferredAddress = addresses?.find((address) => address.predeterminada) || addresses?.[0]
  const selectedAddressId = addressId || (preferredAddress ? String(preferredAddress.id) : '')
  async function submit(event) {
    event.preventDefault(); setSaving(true); setMessage('')
    try { const order = await createOrder(Number(selectedAddressId), method); setCart(null); await refreshCart(); navigate('/pedidos', { state: { createdOrder: order.folio } }) }
    catch (cause) { setMessage(cause.message) } finally { setSaving(false) }
  }
  return <PageFrame title="Checkout" description="Selecciona una dirección y un método de pago simulado para confirmar la compra.">
    <LoadState loading={loading} error={error} empty={addresses?.length === 0 ? <span>Agrega una dirección antes de comprar. <Link to="/direcciones">Configurar direcciones</Link></span> : null}>
      {!cart ? <div className="account-state">Cargando tu carrito…</div> : cart.items.length === 0 ? <div className="account-state">Tu carrito está vacío. <Link to="/">Explora la tienda.</Link></div> : <div className="account-columns"><form className="account-panel data-form" onSubmit={submit}><h2>Entrega y pago</h2><label>Dirección de envío<select required value={selectedAddressId} onChange={(event) => setAddressId(event.target.value)}><option value="">Elige una dirección</option>{addresses?.map((address) => <option key={address.id} value={address.id}>{address.calle} {address.numeroExterior} · {address.ciudad}{address.predeterminada ? ' · Predeterminada' : ''}</option>)}</select></label><Link to="/direcciones">Administrar direcciones</Link><label>Método de pago<select value={method} onChange={(event) => setMethod(event.target.value)}><option value="Tarjeta">Tarjeta (simulado)</option><option value="Transferencia">Transferencia (simulado)</option><option value="ContraEntrega">Contra entrega</option></select></label><p className="info-note">No se procesa ningún pago real. El método solo se guarda en el pedido.</p>{message && <p className="form-error" role="alert">{message}</p>}<button className="checkout-button" disabled={saving || !selectedAddressId}>{saving ? 'Confirmando…' : 'Confirmar pedido'}<span>→</span></button></form><aside className="account-panel order-summary"><h2>Tu compra</h2>{cart.items.map((item) => <p key={item.id}><span>{item.cantidad} × {item.producto.nombre}</span><b>{money.format(item.cantidad * item.producto.precio)}</b></p>)}<p><span>Subtotal</span><b>{money.format(cart.subtotal)}</b></p><p><span>Envío</span><b>{cart.costoEnvio ? money.format(cart.costoEnvio) : 'Gratis'}</b></p><p className="summary-total"><span>Total</span><b>{money.format(cart.total)}</b></p></aside></div>}
    </LoadState>
  </PageFrame>
}

export function OrdersPage() {
  const location = window.history.state?.usr
  const { data: orders, loading, error, reload } = useLoad(getOrders)
  const [details, setDetails] = useState({})
  const [message, setMessage] = useState(location?.createdOrder ? `Pedido ${location.createdOrder} creado correctamente.` : '')
  async function toggle(order) {
    try { if (details[order.id]) setDetails((current) => ({ ...current, [order.id]: null })); else { const result = await getOrder(order.id); setDetails((current) => ({ ...current, [order.id]: result })) } }
    catch (cause) { setMessage(cause.message) }
  }
  async function cancel(id) {
    try { await cancelOrder(id); await reload(); setMessage('Pedido cancelado; el stock fue devuelto.') }
    catch (cause) { setMessage(cause.message) }
  }
  return <PageFrame title="Mis pedidos" description="Consulta el estado, los artículos y el total de tus compras.">
    {message && <p className="info-note" role="status">{message}</p>}
    <section className="account-panel"><LoadState loading={loading} error={error} empty={orders?.length === 0 ? 'Aún no tienes pedidos.' : null}>{orders?.map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><div><span className="eyebrow">{order.folio}</span><h2>{new Date(order.fecha).toLocaleString('es-MX')}</h2></div><span className={`status-pill status-${order.estado.toLowerCase()}`}>{order.estado}</span></div><p>{order.items.length} artículo(s) · Total <b>{money.format(order.total)}</b> · Pago: {order.metodoPago}</p><div className="row-actions"><button className="secondary-button" onClick={() => toggle(order)}>Detalle</button>{order.estado === 'Pendiente' && <button className="secondary-button danger-button" onClick={() => cancel(order.id)}>Cancelar pedido</button>}</div>{details[order.id] && <div className="order-detail">{details[order.id].items.map((item) => <p key={item.id}><span>{item.cantidad} × {item.nombreProducto}</span><b>{money.format(item.subtotal)}</b></p>)}<p><span>Envío</span><b>{money.format(order.costoEnvio)}</b></p><p><span>Entrega</span><b>{order.direccion.calle} {order.direccion.numeroExterior}, {order.direccion.ciudad}</b></p></div>}</article>)}</LoadState></section>
  </PageFrame>
}

export function ProfilePage() {
  const { user, authenticate, session } = useStore()
  const [form, setForm] = useState({ nombre: user?.nombre || '', apellidos: user?.apellidos || '', email: user?.email || '', telefono: user?.telefono || '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    try { const updated = await updateProfile(form); authenticate({ ...session, usuario: updated }); setMessage('Perfil actualizado.') }
    catch (cause) { setMessage(cause.message) } finally { setBusy(false) }
  }
  return <PageFrame title="Mi perfil" description="Consulta y actualiza los datos personales de tu cuenta."><section className="account-panel profile-panel"><form className="data-form" onSubmit={submit}>{[['nombre','Nombre'],['apellidos','Apellidos'],['email','Correo electrónico'],['telefono','Teléfono']].map(([name,label]) => <label key={name}>{label}<input name={name} type={name === 'email' ? 'email' : 'text'} required value={form[name]} onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))} /></label>)}<p>Rol: <b>{user?.rol}</b> · Cuenta activa: <b>{user?.activo ? 'Sí' : 'No'}</b></p>{message && <p className={message.includes('actualizado') ? 'info-note' : 'form-error'} role="status">{message}</p>}<button className="checkout-button" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}<span>→</span></button></form></section></PageFrame>
}

function ProductForm({ categories, initial = emptyProduct, onSave, onCancel }) {
  const [form, setForm] = useState({ ...initial, precio: String(initial.precio ?? ''), stock: String(initial.stock ?? ''), categoriaId: String(initial.categoriaId ?? '') })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try { await onSave({ ...form, precio: Number(form.precio), stock: Number(form.stock), categoriaId: Number(form.categoriaId) }) }
    catch (cause) { setError(cause.message) } finally { setBusy(false) }
  }
  return <form className="data-form admin-form" onSubmit={submit}><label>Nombre<input required minLength={2} maxLength={140} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label><label>Descripción<textarea required minLength={5} maxLength={4000} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></label><div className="form-pair"><label>Precio (MXN)<input type="number" min="0.01" step="0.01" required value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} /></label><label>Stock<input type="number" min="0" step="1" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label></div><label>Imagen (URL)<input type="url" required value={form.imagenUrl} onChange={(e) => setForm({ ...form, imagenUrl: e.target.value })} /></label><label>Categoría<select required value={form.categoriaId} onChange={(e) => setForm({ ...form, categoriaId: e.target.value })}><option value="">Selecciona…</option>{categories.filter((category) => category.activa).map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}</select></label><label className="checkbox-field"><input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} /> Producto activo</label>{error && <p className="form-error" role="alert">{error}</p>}<div className="row-actions"><button className="checkout-button" disabled={busy}>{busy ? 'Guardando…' : 'Guardar producto'}<span>→</span></button><button type="button" className="secondary-button" onClick={onCancel}>Cancelar</button></div></form>
}

export function AdminPage() {
  const [tab, setTab] = useState('Resumen')
  const tabs = ['Resumen', 'Productos', 'Categorías', 'Pedidos']
  return <PageFrame title="Administración" description="Gestiona el catálogo y los pedidos de Steam Verde.">
    <div className="admin-tabs" role="tablist">{tabs.map((item) => <button role="tab" aria-selected={tab === item} className={tab === item ? 'tab-active' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>
    {tab === 'Resumen' && <AdminSummary />}{tab === 'Productos' && <AdminProductPanel />}{tab === 'Categorías' && <AdminCategoryPanel />}{tab === 'Pedidos' && <AdminOrderPanel />}
  </PageFrame>
}

function AdminSummary() {
  const { data, loading, error } = useLoad(getAdminSummary)
  return <LoadState loading={loading} error={error}><div className="summary-grid"><article className="account-panel"><span>Total de pedidos</span><b>{data?.totalPedidos ?? 0}</b></article><article className="account-panel"><span>Ventas acumuladas</span><b>{money.format(data?.ventasTotales ?? 0)}</b></article><article className="account-panel"><span>Productos con stock bajo</span><b>{data?.productosStockBajo?.length ?? 0}</b></article></div><section className="account-panel"><h2>Stock bajo (5 o menos)</h2>{!data?.productosStockBajo?.length ? <p>No hay productos con stock bajo.</p> : data.productosStockBajo.map((product) => <p className="table-row" key={product.id}><span>{product.nombre}</span><b>{product.stock} disponibles</b></p>)}</section></LoadState>
}

function AdminProductPanel() {
  const { data: products, loading, error, reload } = useLoad(getAdminProducts)
  const { data: categories, error: categoryError } = useLoad(getAdminCategories)
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState('')
  async function save(product) {
    if (editing) await updateProduct(editing.id, product); else await createProduct(product)
    setEditing(null); setCreating(false); setMessage('Producto guardado.'); await reload()
  }
  async function disable(product) { try { await disableProduct(product.id); await reload() } catch (cause) { setMessage(cause.message) } }
  return <section className="account-panel"><div className="panel-heading"><h2>Productos</h2><button className="secondary-button" onClick={() => { setEditing(null); setCreating(true) }}>Agregar producto</button></div>{message && <p className="info-note">{message}</p>}{(creating || editing) && <ProductForm key={editing?.id || 'new'} categories={categories || []} initial={editing || emptyProduct} onSave={save} onCancel={() => { setEditing(null); setCreating(false) }} />}{categoryError && <p className="form-error">{categoryError}</p>}<LoadState loading={loading} error={error} empty={products?.length === 0 ? 'No hay productos.' : null}>{products?.map((product) => <article className="admin-list-row" key={product.id}><div><b>{product.nombre}</b><small>{money.format(product.precio)} · Stock {product.stock} · {product.activo ? 'Activo' : 'Inactivo'}</small></div><div className="row-actions"><button className="secondary-button" onClick={() => { setCreating(false); setEditing(product) }}>Editar</button>{product.activo && <button className="secondary-button" onClick={() => disable(product)}>Desactivar</button>}</div></article>)}</LoadState></section>
}

function AdminCategoryPanel() {
  const { data: categories, loading, error, reload } = useLoad(getAdminCategories)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ nombre: '', descripcion: '', activa: true })
  const [message, setMessage] = useState('')
  function start(category = null) { setEditing(category?.id || null); setForm(category ? { nombre: category.nombre, descripcion: category.descripcion, activa: category.activa } : { nombre: '', descripcion: '', activa: true }); setMessage('') }
  async function submit(event) { event.preventDefault(); try { editing ? await updateCategory(editing, form) : await createCategory(form); start(); setMessage('Categoría guardada.'); await reload() } catch (cause) { setMessage(cause.message) } }
  async function disable(id) { try { await disableCategory(id); await reload() } catch (cause) { setMessage(cause.message) } }
  return <section className="account-panel"><div className="panel-heading"><h2>Categorías</h2><button className="secondary-button" onClick={() => start()}>Agregar categoría</button></div><form className="data-form admin-form" onSubmit={submit}><label>Nombre<input required minLength={2} maxLength={60} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label><label>Descripción<textarea maxLength={250} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></label><label className="checkbox-field"><input type="checkbox" checked={form.activa} onChange={(e) => setForm({ ...form, activa: e.target.checked })} /> Activa</label>{message && <p className="info-note" role="status">{message}</p>}<div className="row-actions"><button className="checkout-button">{editing ? 'Guardar cambios' : 'Crear categoría'}<span>→</span></button>{editing && <button type="button" className="secondary-button" onClick={() => start()}>Cancelar</button>}</div></form><LoadState loading={loading} error={error} empty={categories?.length === 0 ? 'No hay categorías.' : null}>{categories?.map((category) => <article className="admin-list-row" key={category.id}><div><b>{category.nombre}</b><small>{category.descripcion} · {category.activa ? 'Activa' : 'Inactiva'}</small></div><div className="row-actions"><button className="secondary-button" onClick={() => start(category)}>Editar</button>{category.activa && <button className="secondary-button" onClick={() => disable(category.id)}>Desactivar</button>}</div></article>)}</LoadState></section>
}

function AdminOrderPanel() {
  const [status, setStatus] = useState('')
  const loader = useCallback(() => getAdminOrders(status), [status])
  const { data: orders, loading, error, reload } = useLoad(loader)
  const [message, setMessage] = useState('')
  async function move(order, next) { try { await setOrderStatus(order.id, next); setMessage(`Pedido ${order.folio}: ${next}.`); await reload() } catch (cause) { setMessage(cause.message) } }
  const allowed = { Pendiente: ['Pagado', 'Cancelado'], Pagado: ['Enviado', 'Cancelado'], Enviado: ['Entregado'] }
  return <section className="account-panel"><div className="panel-heading"><h2>Pedidos</h2><label>Filtrar<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Todos</option>{orderStates.map((item) => <option key={item}>{item}</option>)}</select></label></div>{message && <p className="info-note" role="status">{message}</p>}<LoadState loading={loading} error={error} empty={orders?.length === 0 ? 'No hay pedidos para este filtro.' : null}>{orders?.map((order) => <article className="admin-list-row order-admin-row" key={order.id}><div><b>{order.folio} · {order.usuarioId ? `Cliente #${order.usuarioId}` : ''}</b><small>{new Date(order.fecha).toLocaleString('es-MX')} · {money.format(order.total)} · {order.estado}</small></div><div className="row-actions">{(allowed[order.estado] || []).map((next) => <button className="secondary-button" key={next} onClick={() => move(order, next)}>{next}</button>)}</div></article>)}</LoadState></section>
}

export function NotFoundPage() {
  return <PageFrame title="No encontramos esa página" description="Regresa a la tienda para seguir explorando."><Link className="checkout-button" to="/">Ir a la tienda <span>→</span></Link></PageFrame>
}

export function SignInNotice({ children }) {
  return <RequireSignIn>{children}</RequireSignIn>
}
