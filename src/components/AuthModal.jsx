import { useState } from 'react'
import { login, register } from '../services/authService'

export default function AuthModal({ mode, onModeChange, onClose, onAuthenticated }) {
  const [nombre, setNombre] = useState('')
  const [apellidos, setApellidos] = useState('')
  const [telefono, setTelefono] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const registering = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (registering && password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setSubmitting(true)
    try {
      const session = registering
        ? await register({ nombre, apellidos, telefono, email, password, confirmarPassword })
        : await login(email, password)
      onAuthenticated(session)
    } catch (cause) {
      setError(cause.message || 'No pudimos iniciar sesión. Inténtalo de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="auth-modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-label={registering ? 'Crear cuenta' : 'Iniciar sesión'}>
        <button type="button" className="close-button modal-close" onClick={onClose} aria-label="Cerrar">×</button>
        <div className="brand-mark auth-mark">S<span>V</span></div>
        <span className="eyebrow">{registering ? 'ÚNETE A LA COMUNIDAD' : 'QUÉ BUENO VERTE'}</span>
        <h2>{registering ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
        <p>{registering ? 'Crea tu cuenta para guardar tu carrito y descubrir nuevos juegos.' : 'Entra a tu cuenta para continuar tu aventura.'}</p>
        {registering && <>
          <label>Nombre<input value={nombre} onChange={(event) => setNombre(event.target.value)} autoComplete="given-name" minLength={2} maxLength={80} required /></label>
          <label>Apellidos<input value={apellidos} onChange={(event) => setApellidos(event.target.value)} autoComplete="family-name" minLength={2} maxLength={120} required /></label>
          <label>Teléfono<input value={telefono} onChange={(event) => setTelefono(event.target.value)} autoComplete="tel" type="tel" maxLength={25} required /></label>
        </>}
        <label>Correo electrónico<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" placeholder="hola@ejemplo.com" required /></label>
        <label>Contraseña<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required /></label>
        {registering && <label>Confirma tu contraseña<input value={confirmarPassword} onChange={(event) => setConfirmarPassword(event.target.value)} type="password" autoComplete="new-password" minLength={8} required /></label>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="checkout-button" type="submit" disabled={submitting}>{submitting ? (registering ? 'Creando cuenta…' : 'Iniciando sesión…') : (registering ? 'Crear cuenta' : 'Entrar')} <span>→</span></button>
        <small>{registering ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'} <button type="button" className="auth-switch" onClick={() => { setError(''); onModeChange(registering ? 'login' : 'register') }}>{registering ? 'Inicia sesión' : 'Regístrate'}</button></small>
      </form>
    </div>
  )
}
