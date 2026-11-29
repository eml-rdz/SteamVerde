import { apiRequest } from './api'

export async function getProducts({ search = '', categoryId = '' } = {}) {
  const params = new URLSearchParams()
  if (categoryId) params.set('categoriaId', categoryId)
  if (search.trim()) params.set('buscar', search.trim())
  const result = await apiRequest(`/api/productos${params.size ? `?${params}` : ''}`)
  return Array.isArray(result) ? result : result.items ?? []
}

export async function getCategories() {
  const result = await apiRequest('/api/categorias')
  return Array.isArray(result) ? result : result.items ?? []
}
