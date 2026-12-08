import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// The navigation reflects the signed-in role and uses router links to avoid full-page reloads.
export default function NavBar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // Sign out locally, then return to the public login screen.
  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="topbar">
      <Link className="brand" to={user?.role === 'doctor' ? '/doctor' : user ? '/book' : '/'}>
        <span className="brand-mark">M</span>
        <span>MediSlot</span>
      </Link>
      <nav className="navigation" aria-label="Main navigation">
        {user?.role === 'patient' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {user?.role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
        {user ? (
          <button className="button button-outline button-small" onClick={handleLogout}>Logout</button>
        ) : (
          <Link className="button button-primary button-small" to="/">Sign in</Link>
        )}
      </nav>
    </header>
  )
}
