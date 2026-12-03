import { getToken } from './sessionStorage'

const localApi = import.meta.env.DEV && window.location.port === '5173' ? 'http://localhost:5155' : ''
const API_URL = (import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || localApi)).replace(/\/$/, '')

export async function apiRequest(path, options = {}) {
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
