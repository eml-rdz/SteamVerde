import { getToken } from './sessionStorage'

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5155' : '')).replace(/\/$/, '')
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true' || !API_URL

export async function apiRequest(path, options = {}) {
  if (!API_URL) throw new Error('Configura VITE_API_URL para conectar con la API.')
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error('No pudimos conectarnos con la API. Inicia el backend e inténtalo de nuevo.')
  }
  if (!response.ok) {
    let message = `Ocurrió un error (${response.status}).`
    try {
      const body = await response.json()
      const validationMessage = Object.values(body.errors || {}).flat().find(Boolean)
      message = body.message || body.title || validationMessage || message
    } catch { /* La respuesta puede no incluir JSON. */ }
    throw new Error(message)
  }
  if (response.status === 204) return null
  return response.json()
}
