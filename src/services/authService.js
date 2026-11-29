import { apiRequest } from './api'

export function login(email, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function register(fields) {
  return apiRequest('/api/auth/registro', {
    method: 'POST',
    body: JSON.stringify(fields),
  })
}

export function getProfile() {
  return apiRequest('/api/auth/perfil')
}

export function updateProfile(profile) {
  return apiRequest('/api/auth/perfil', {
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}
