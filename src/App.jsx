import { useEffect, useMemo, useState } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Header from './components/Header'
import AuthModal from './components/AuthModal'
import ProductCard from './components/ProductCard'
import { StoreProvider, useStore } from './context/StoreContext'
import { ProtectedPage, CartPage, AddressesPage, CheckoutPage, OrdersPage, ProfilePage, AdminPage, NotFoundPage } from './pages/AccountPages'
import { getCategories, getProducts } from './services/productService'
import './App.css'

const peso = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 })

function Storefront() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, cartCount, authenticate, signOut, addItem } = useStore()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState([])
  const [toast, setToast] = useState('')
  const selectedRoute = location.pathname.match(/^\/juego\/(\d+)$/)
  const selected = selectedRoute ? products.find((product) => String(product.id) === selectedRoute[1]) : null
  const authOpen = location.pathname === '/iniciar-sesion' || location.pathname === '/registro'
  const authMode = location.pathname === '/registro' ? 'register' : 'login'
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (!active) return null
      setLoading(true)
      setError('')
      return Promise.all([getProducts({ search, categoryId }), getCategories()])
    })
      .then((result) => { if (active && result) { const [items, groups] = result; setProducts(items); setCategories(groups) } })
      .catch((cause) => { if (active) setError(cause.message || 'No fue posible cargar la tienda.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [search, categoryId])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.querySelector('.search-box input')?.focus()
      }
      if (event.key === 'Escape') navigate('/')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const visibleProducts = useMemo(() => [...products].sort((a, b) => {
    if (sortBy === 'price-low') return a.precio - b.precio
    if (sortBy === 'price-high') return b.precio - a.precio
    if (sortBy === 'name') return a.nombre.localeCompare(b.nombre, 'es')
    return a.id - b.id
  }), [products, sortBy])

  async function addToCart(product) {
    if (!user) { setToast('Inicia sesión para guardar productos en tu carrito.'); navigate('/iniciar-sesion'); return }
    try { await addItem(product.id); setToast(`${product.nombre} se agregó a tu carrito`) }
    catch (cause) { setToast(cause.message || 'No se pudo agregar el juego.') }
  }

  function openSignIn() { navigate('/iniciar-sesion') }
  function handleAuthenticated(session) {
    authenticate(session)
    navigate('/')
    setToast(`¡Hola, ${session.usuario.nombre}! Ya iniciaste sesión.`)
  }
  function handleSignOut() {
    signOut()
    setToast('Cerraste sesión.')
  }
  function changeAuthMode(mode) { navigate(mode === 'register' ? '/registro' : '/iniciar-sesion') }
  function openProduct(product) { navigate(`/juego/${product.id}`) }
  function closeProduct() { navigate('/') }
  function closeAuth() { navigate('/') }

  const categoryName = (id) => categories.find((category) => String(category.id) === String(id))?.nombre || 'Videojuego'

  return (
    <div className="store-shell" id="inicio">
      <div className="announcement"><span className="announcement-dot" /> JUEGA MÁS. PAGA MENOS. <a href="#catalogo">Descubre la colección <span>↗</span></a></div>
      <Header search={search} onSearch={setSearch} cartCount={cartCount} user={user} onCartOpen={() => navigate('/carrito')} onSignIn={openSignIn} onSignOut={handleSignOut} />
      <main>
        <section className="hero-section">
          <div className="hero-copy"><div className="eyebrow"><span>✳</span> TU PRÓXIMA AVENTURA EMPIEZA AQUÍ</div><h1>Elige tu<br /><em>siguiente</em> mundo.</h1><p>Grandes historias, mundos increíbles y precios que se sienten bien. Encuentra tu próximo favorito.</p><a className="hero-cta" href="#catalogo">Explorar juegos <span>↘</span></a><div className="hero-footnote"><span className="mini-avatars"><i>J</i><i>M</i><i>A</i></span><span>Una comunidad de <b>gamers</b><br />que sabe lo que le gusta</span></div></div>
          <div className="hero-art" aria-label="Arte destacado de videojuegos"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-spark spark-one">✳</div><div className="hero-spark spark-two">✦</div><div className="hero-float-card float-top"><span className="float-icon">↗</span><span>UNIVERSOS<br /><b>POR DESCUBRIR</b></span></div><div className="hero-poster"><img src="https://cdn.akamai.steamstatic.com/steam/apps/1245620/library_600x900_2x.jpg" alt="Arte de Elden Ring" /><span className="poster-index">01 / 15</span></div><div className="hero-float-card float-bottom"><span className="online-dot" /><span>JUEGO DESTACADO<br /><b>ELDEN RING</b></span><span className="float-arrow">↗</span></div></div>
          <div className="hero-index">SV<span>—</span>2026</div>
        </section>

        <section className="benefits" aria-label="Beneficios"><div><span className="benefit-icon">✳</span><span><b>Compra con confianza</b><small>Pago seguro, siempre</small></span></div><div><span className="benefit-icon">↗</span><span><b>Tu juego, al instante</b><small>Entrega digital rápida</small></span></div><div><span className="benefit-icon">♡</span><span><b>Gamers ayudando gamers</b><small>Estamos para ayudarte</small></span></div><div className="benefit-promo"><span>ENVÍO GRATIS</span><b>En compras de $999+</b><small>La diversión va por nuestra cuenta</small></div></section>

        <section className="catalog-section" id="catalogo">
          <div className="section-heading"><div><div className="eyebrow"><span>✳</span> SELECCIÓN STEAM VERDE</div><h2>Tu biblioteca <em>empieza aquí.</em></h2></div><a className="text-link" href="#catalogo">Ver toda la tienda <span>↗</span></a></div>
          <div className="catalog-toolbar"><div className="category-tabs" role="group" aria-label="Filtrar por categoría"><button className={!categoryId ? 'tab-active' : ''} onClick={() => setCategoryId('')}>Todo <span>{products.length}</span></button>{categories.map((category) => <button key={category.id} className={String(categoryId) === String(category.id) ? 'tab-active' : ''} onClick={() => setCategoryId(String(category.id))}>{category.nombre}</button>)}</div><label className="sort-select"><span>Ordenar:</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="featured">Destacados</option><option value="price-low">Menor precio</option><option value="price-high">Mayor precio</option><option value="name">Nombre A–Z</option></select></label></div>
          {loading ? <div className="catalog-state"><span className="spinner" /><p>Buscando tu próximo juego favorito...</p></div> : error ? <div className="catalog-state state-error"><b>No pudimos abrir la tienda</b><p>{error}</p><button onClick={() => setSearch((value) => value)}>Intentar de nuevo</button></div> : visibleProducts.length === 0 ? <div className="catalog-state"><span className="empty-icon">⌕</span><b>No encontramos juegos con ese filtro.</b><p>Prueba otra búsqueda o explora todas las categorías.</p><button onClick={() => { setSearch(''); setCategoryId('') }}>Limpiar filtros</button></div> : <><div className="product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} category={categoryName(product.categoriaId)} onOpen={openProduct} onAdd={addToCart} saved={saved.includes(product.id)} onToggleSaved={(id) => setSaved((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])} />)}</div><div className="catalog-end"><span /> MOSTRANDO {visibleProducts.length} JUEGOS <span /></div></>}
        </section>
        <section className="newsletter"><div><div className="eyebrow"><span>✳</span> EL CLUB DE LOS QUE JUEGAN</div><h2>Buenas ofertas.<br /><em>Cero spam.</em></h2></div><div className="newsletter-action"><p>Recibe novedades y descuentos hechos para gamers. Solo lo bueno, de vez en cuando.</p><form onSubmit={(event) => { event.preventDefault(); setToast('¡Listo! Ya estás en la lista de Steam Verde.') }}><input type="email" placeholder="Tu correo electrónico" required aria-label="Tu correo electrónico" /><button type="submit">Quiero enterarme <span>↗</span></button></form><small>Al registrarte aceptas recibir novedades. Puedes darte de baja cuando quieras.</small></div><div className="newsletter-stamp">SV<br /><span>GG</span></div></section>
      </main>
      <footer className="footer"><a className="brand footer-brand" href="#inicio"><span className="brand-mark">S<span>V</span></span><span className="brand-name">steam<span>verde</span><small>GAMES & GOOD TIMES</small></span></a><span>Hecho por gamers, para gamers. © 2026 Steam Verde.</span><a href="#inicio">Volver arriba ↑</a></footer>

      {selected && <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && closeProduct()}><section className="detail-modal" role="dialog" aria-modal="true" aria-label={`Detalle de ${selected.nombre}`}><button className="close-button modal-close" onClick={closeProduct} aria-label="Cerrar detalle">×</button><div className="detail-cover"><img src={selected.imagenUrl} alt={`Portada de ${selected.nombre}`} onError={(event) => { event.currentTarget.style.display = 'none' }} /></div><div className="detail-copy"><span className="eyebrow">{categoryName(selected.categoriaId)} · PC</span><h2>{selected.nombre}</h2><p className="detail-developer">Desarrollado por {selected.developer || 'Steam Verde'}</p><p className="detail-description">{selected.descripcion}</p><div className="detail-stock"><span className="online-dot" /> {selected.stock > 0 ? `${selected.stock} disponibles` : 'Agotado'}</div><div className="detail-purchase"><strong>{peso.format(selected.precio)}</strong><button className="checkout-button" disabled={selected.stock <= 0} onClick={() => { addToCart(selected); closeProduct() }}>Agregar al carrito <span>＋</span></button></div><small>Licencia digital · Entrega rápida</small></div></section></div>}

      {authOpen && <AuthModal mode={authMode} onModeChange={changeAuthMode} onClose={closeAuth} onAuthenticated={handleAuthenticated} />}
      {toast && <div className="toast" role="status"><span>✓</span> {toast}</div>}
    </div>
  )
}

export default function App() {
  return <StoreProvider><Routes>
    <Route path="/" element={<Storefront />} />
    <Route path="/juego/:productId" element={<Storefront />} />
    <Route path="/iniciar-sesion" element={<Storefront />} />
    <Route path="/registro" element={<Storefront />} />
    <Route path="/carrito" element={<ProtectedPage><CartPage /></ProtectedPage>} />
    <Route path="/checkout" element={<ProtectedPage><CheckoutPage /></ProtectedPage>} />
    <Route path="/direcciones" element={<ProtectedPage><AddressesPage /></ProtectedPage>} />
    <Route path="/pedidos" element={<ProtectedPage><OrdersPage /></ProtectedPage>} />
    <Route path="/perfil" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />
    <Route path="/admin" element={<ProtectedPage admin><AdminPage /></ProtectedPage>} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes></StoreProvider>
}
