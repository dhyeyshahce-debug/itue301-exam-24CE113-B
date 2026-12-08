import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Redirecting before rendering prevents protected pages from flashing for signed-out visitors.
export default function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth()
  if (!token) return <Navigate to="/" replace />
  if (role && user?.role !== role) {
    return <Navigate to={user?.role === 'doctor' ? '/doctor' : '/book'} replace />
  }
  return children
}
