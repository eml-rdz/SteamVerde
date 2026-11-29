import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getProfile } from '../services/authService'
import { addCartItem, getCart, removeCartItem, updateCartItem } from '../services/storeService'
import { clearSession, readSession, saveSession } from '../services/sessionStorage'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [session, setSession] = useState(() => readSession())
  const [cart, setCart] = useState(null)
  const [loadingSession, setLoadingSession] = useState(() => Boolean(readSession()?.token))
  const [cartError, setCartError] = useState('')
  const sessionToken = session?.token

  const refreshCart = useCallback(async () => {
    if (!readSession()?.token) return null
    setCartError('')
    try {
      const nextCart = await getCart()
      setCart(nextCart)
      return nextCart
    } catch (error) {
      setCartError(error.message)
      throw error
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!sessionToken) return () => { active = false }
    getProfile()
      .then(async (usuario) => {
        if (!active) return
        const refreshed = { ...readSession(), usuario }
        saveSession(refreshed)
        setSession(refreshed)
        const currentCart = await getCart()
        if (active) setCart(currentCart)
      })
      .catch((error) => {
        if (active) setCartError(error.message || 'No se pudo cargar tu carrito.')
      })
      .finally(() => { if (active) setLoadingSession(false) })
    return () => { active = false }
  }, [sessionToken])

  const authenticate = useCallback((nextSession) => {
    saveSession(nextSession)
    setCart(null)
    setLoadingSession(false)
    setSession(nextSession)
  }, [])

  const addItem = useCallback(async (productId, quantity = 1) => {
    const nextCart = await addCartItem(productId, quantity)
    setCart(nextCart)
    return nextCart
  }, [])

  const changeItemQuantity = useCallback(async (itemId, quantity) => {
    const nextCart = await updateCartItem(itemId, quantity)
    setCart(nextCart)
    return nextCart
  }, [])

  const removeItem = useCallback(async (itemId) => {
    await removeCartItem(itemId)
    return refreshCart()
  }, [refreshCart])

  const signOut = useCallback(() => {
    clearSession()
    setSession(null)
    setCart(null)
    setCartError('')
    setLoadingSession(false)
  }, [])

  const value = useMemo(() => ({
    user: session?.usuario || null,
    session,
    cart,
    cartCount: cart?.items?.reduce((sum, item) => sum + item.cantidad, 0) || 0,
    loadingSession,
    cartError,
    authenticate,
    addItem,
    changeItemQuantity,
    removeItem,
    signOut,
    refreshCart,
    setCart,
  }), [session, cart, loadingSession, cartError, authenticate, addItem, changeItemQuantity, removeItem, signOut, refreshCart])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore debe usarse dentro de StoreProvider.')
  return store
}
