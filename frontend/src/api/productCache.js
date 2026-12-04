import api from './client'

const CACHE_TTL_MS = 30_000
let cachedProducts = null
let cachedAt = 0
let inflightPromise = null

export const getProductsCached = async (force = false) => {
  const now = Date.now()
  if (!force && cachedProducts && now - cachedAt < CACHE_TTL_MS) {
    return cachedProducts
  }
  if (!force && inflightPromise) {
    return inflightPromise
  }
  inflightPromise = api
    .get('/products/')
    .then((res) => {
      cachedProducts = Array.isArray(res.data) ? res.data : []
      cachedAt = Date.now()
      return cachedProducts
    })
    .finally(() => {
      inflightPromise = null
    })
  return inflightPromise
}

export const invalidateProductsCache = () => {
  cachedProducts = null
  cachedAt = 0
}
