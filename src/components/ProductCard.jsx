import { useState } from 'react'

const peso = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 })

export default function ProductCard({ product, category, onOpen, onAdd, saved, onToggleSaved }) {
  const [imageFailed, setImageFailed] = useState(false)
  const outOfStock = product.stock <= 0
  return (
    <article className="game-card">
      <button className="cover-button" onClick={() => onOpen(product)} aria-label={`Ver ${product.nombre}`}>
        <div className="cover-art" style={{ '--cover-color': product.color || '#52695c' }}>
          {!imageFailed ? <img src={product.imagenUrl} alt={`Portada de ${product.nombre}`} loading="lazy" onError={() => setImageFailed(true)} /> : <div className="cover-fallback"><span>STEAM<br />VERDE</span><b>{product.nombre}</b></div>}
          {product.badge && <span className="game-badge">{product.badge}</span>}
          <span className="cover-shade" />
        </div>
      </button>
      <div className="game-info">
        <div className="game-meta"><span>{category}</span><button className={`save-button ${saved ? 'is-saved' : ''}`} onClick={() => onToggleSaved(product.id)} aria-label={saved ? 'Quitar de favoritos' : 'Guardar en favoritos'}>{saved ? '♥' : '♡'}</button></div>
        <button className="game-title" onClick={() => onOpen(product)}>{product.nombre}</button>
        <p className="game-developer">{product.developer || 'Steam Verde'}</p>
        <div className="game-buy-row"><span className="game-price">{peso.format(product.precio)}</span><button className="add-button" disabled={outOfStock} onClick={() => onAdd(product)} aria-label={`Agregar ${product.nombre} al carrito`}>{outOfStock ? 'Agotado' : '+'}</button></div>
      </div>
    </article>
  )
}
