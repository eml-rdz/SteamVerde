const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true' || !API_URL

export async function apiRequest(path, options = {}) {
  if (!API_URL) throw new Error('Configura VITE_API_URL para conectar con la API.')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!response.ok) {
    let message = `Ocurrió un error (${response.status}).`
    try {
      const body = await response.json()
      message = body.message || body.title || message
    } catch { /* La respuesta puede no incluir JSON. */ }
    throw new Error(message)
  }
  if (response.status === 204) return null
  return response.json()
}
