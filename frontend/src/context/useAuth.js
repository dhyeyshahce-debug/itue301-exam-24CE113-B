import { useContext } from 'react'
import { AuthContext } from './AuthContext'

// This hook keeps consumers type-simple and fails clearly if rendered outside the provider.
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
