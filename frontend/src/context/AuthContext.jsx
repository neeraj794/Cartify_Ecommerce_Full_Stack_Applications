import { useEffect, useState } from 'react'
import api, { TOKEN_KEY, USER_KEY } from '../api/client'
import { AuthContext } from './authContext'

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(() => readStoredUser())
  const checkingAuth = false

  const persistSession = (nextToken, nextUser) => {
    if (nextToken && nextUser) {
      localStorage.setItem(TOKEN_KEY, nextToken)
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    } else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
    setToken(nextToken)
    setUser(nextUser)
  }

  useEffect(() => {
    if (!token) return
    let active = true
    api.get('/auth/me/')
      .then((res) => {
        if (active) {
          persistSession(token, res.data)
        }
      })
      .catch((err) => {
        if (active && err?.response?.status === 401) {
          persistSession(null, null)
        }
      })
    return () => {
      active = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = async ({ email, password, portal }) => {
    const res = await api.post('/auth/login/', { email, password, portal })
    persistSession(res.data.token, res.data.user)
    return res.data.user
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register/', payload)
    persistSession(res.data.token, res.data.user)
    return res.data.user
  }

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout/')
      }
    } catch {
      // Clear local session even if server token was already invalidated.
    } finally {
      persistSession(null, null)
    }
  }

  const updateProfile = async (payload) => {
    const res = await api.patch('/auth/me/', payload)
    persistSession(token, res.data)
    return res.data
  }

  const value = {
    token,
    user,
    checkingAuth,
    isAuthenticated: Boolean(token && user),
    isAdmin: Boolean(token && user && user.role === 'admin'),
    login,
    register,
    logout,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
