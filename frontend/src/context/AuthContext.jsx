import { createContext, useCallback, useMemo, useState } from 'react'

export const AuthContext = createContext(null)

// Authentication state is mirrored in localStorage so a page refresh preserves the signed-in session.
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('medislot.token') || '')
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('medislot.user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  // Save the API response in one place so all pages observe the same account and token.
  const login = useCallback((nextUser, nextToken) => {
    localStorage.setItem('medislot.token', nextToken)
    localStorage.setItem('medislot.user', JSON.stringify(nextUser))
    setUser(nextUser)
    setToken(nextToken)
  }, [])

  // Clear both in-memory and persisted credentials when the user signs out or a token expires.
  const logout = useCallback(() => {
    localStorage.removeItem('medislot.token')
    localStorage.removeItem('medislot.user')
    setUser(null)
    setToken('')
  }, [])

  const value = useMemo(
    () => ({ user, token, role: user?.role, login, logout }),
    [user, token, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

