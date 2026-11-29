import { Link } from 'react-router-dom'

export default function Header({ search, onSearch, cartCount, user, onCartOpen, onSignIn, onSignOut }) {
  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Steam Verde, inicio"><span className="brand-mark">S<span>V</span></span><span className="brand-name">steam<span>verde</span><small>GAMES & GOOD TIMES</small></span></Link>
      <nav className="primary-nav" aria-label="Navegación principal"><Link className="nav-active" to="/#catalogo">Tienda</Link><a href="/#catalogo">Explorar</a>{user && <Link to="/pedidos">Mis pedidos</Link>}{user && <Link to="/perfil">Mi cuenta</Link>}{user?.rol === 'Administrador' && <Link to="/admin">Admin</Link>}</nav>
      <label className="search-box"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Busca tu próximo juego" aria-label="Buscar juegos" /><kbd>⌘ K</kbd></label>
      <div className="header-actions">{user ? <><span className="user-greeting">Hola, {user.nombre}</span><button className="login-button" onClick={onSignOut}>Cerrar sesión</button></> : <button className="login-button" onClick={onSignIn}>Iniciar sesión</button>}<button className="cart-button" onClick={onCartOpen} aria-label={`Abrir carrito, ${cartCount} juegos`}><span>♧</span><b>Carrito</b>{cartCount > 0 && <i>{cartCount}</i>}</button></div>
    </header>
  )
}
