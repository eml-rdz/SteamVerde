import { apiRequest } from './api'

export const getCart = () => apiRequest('/api/carrito')
export const addCartItem = (productoId, cantidad = 1) => apiRequest('/api/carrito/items', { method: 'POST', body: JSON.stringify({ productoId, cantidad }) })
export const updateCartItem = (id, cantidad) => apiRequest(`/api/carrito/items/${id}`, { method: 'PUT', body: JSON.stringify({ cantidad }) })
export const removeCartItem = (id) => apiRequest(`/api/carrito/items/${id}`, { method: 'DELETE' })

export const getAddresses = () => apiRequest('/api/direcciones')
export const createAddress = (address) => apiRequest('/api/direcciones', { method: 'POST', body: JSON.stringify(address) })
export const updateAddress = (id, address) => apiRequest(`/api/direcciones/${id}`, { method: 'PUT', body: JSON.stringify(address) })
export const deleteAddress = (id) => apiRequest(`/api/direcciones/${id}`, { method: 'DELETE' })

export const getOrders = () => apiRequest('/api/pedidos')
export const getOrder = (id) => apiRequest(`/api/pedidos/${id}`)
export const createOrder = (direccionId, metodoPago) => apiRequest('/api/pedidos', { method: 'POST', body: JSON.stringify({ direccionId, metodoPago }) })
export const cancelOrder = (id) => apiRequest(`/api/pedidos/${id}/cancelar`, { method: 'PUT' })

export const getAdminSummary = () => apiRequest('/api/admin/resumen')
export const getAdminOrders = (estado = '') => apiRequest(`/api/admin/pedidos${estado ? `?estado=${encodeURIComponent(estado)}` : ''}`)
export const setOrderStatus = (id, estado) => apiRequest(`/api/admin/pedidos/${id}/estado`, { method: 'PUT', body: JSON.stringify({ estado }) })
export const getAdminProducts = () => apiRequest('/api/productos?incluirInactivos=true')
export const createProduct = (product) => apiRequest('/api/productos', { method: 'POST', body: JSON.stringify(product) })
export const updateProduct = (id, product) => apiRequest(`/api/productos/${id}`, { method: 'PUT', body: JSON.stringify(product) })
export const disableProduct = (id) => apiRequest(`/api/productos/${id}`, { method: 'DELETE' })
export const getAdminCategories = () => apiRequest('/api/categorias?incluirInactivas=true')
export const createCategory = (category) => apiRequest('/api/categorias', { method: 'POST', body: JSON.stringify(category) })
export const updateCategory = (id, category) => apiRequest(`/api/categorias/${id}`, { method: 'PUT', body: JSON.stringify(category) })
export const disableCategory = (id) => apiRequest(`/api/categorias/${id}`, { method: 'DELETE' })
