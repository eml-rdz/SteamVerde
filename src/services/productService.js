import { demoCategories, demoProducts } from '../data/demoProducts'
import { apiRequest, DEMO_MODE } from './api'

const waitForDemo = () => new Promise((resolve) => setTimeout(resolve, 260))

export async function getProducts({ search = '', categoryId = '' } = {}) {
  if (DEMO_MODE) {
    await waitForDemo()
    const query = search.trim().toLocaleLowerCase('es-MX')
    return demoProducts.filter((product) => product.activo)
      .filter((product) => !categoryId || String(product.categoriaId) === String(categoryId))
      .filter((product) => !query || product.nombre.toLocaleLowerCase('es-MX').includes(query))
  }
  const params = new URLSearchParams()
  if (categoryId) params.set('categoriaId', categoryId)
  if (search.trim()) params.set('buscar', search.trim())
  const result = await apiRequest(`/api/productos${params.size ? `?${params}` : ''}`)
  return Array.isArray(result) ? result : result.items ?? []
}

export async function getCategories() {
  if (DEMO_MODE) {
    await waitForDemo()
    return demoCategories.filter((category) => category.activa)
  }
  const result = await apiRequest('/api/categorias')
  return Array.isArray(result) ? result : result.items ?? []
}
