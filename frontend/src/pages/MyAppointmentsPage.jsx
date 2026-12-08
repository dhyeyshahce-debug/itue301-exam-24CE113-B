import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppointmentCard from '../components/AppointmentCard'
import api from '../lib/api'
import { useAuth } from '../context/useAuth'

// The patient history screen fetches once and keeps status and visit-type filtering entirely client-side.
export default function MyAppointmentsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [visitFilter, setVisitFilter] = useState('All')

  // Load the user's appointments with the bearer token and always stop the loading indicator.
  useEffect(() => {
    async function loadAppointments() {
      try {
        const { data } = await api.get('/appointments/my', { headers: { Authorization: `Bearer ${token}` } })
        setAppointments(data.appointments)
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          logout()
          navigate('/', { replace: true })
        } else {
          setError('Unable to load your appointments. Please try again.')
        }
      } finally {
        setLoading(false)
      }
    }
    loadAppointments()
  }, [token, logout, navigate])

  // Combine both filters without requesting duplicate data from the server.
  const filteredAppointments = useMemo(
    () => appointments.filter((appointment) =>
      (statusFilter === 'All' || appointment.status === statusFilter)
      && (visitFilter === 'All' || appointment.visitType === visitFilter)),
    [appointments, statusFilter, visitFilter],
  )

  // Cancel by appointment reference and replace only the matching card from the API response.
  async function cancelAppointment(appointmentNo) {
    try {
      const { data } = await api.patch(
        `/appointments/${encodeURIComponent(appointmentNo)}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setAppointments((current) => current.map((item) =>
        item.appointmentNo === appointmentNo ? data.appointment : item))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to cancel this appointment.')
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <p className="eyebrow">YOUR CARE AT A GLANCE</p>
        <h1>My appointments</h1>
        <p className="muted">Review upcoming visits and your appointment history.</p>
      </div>
      <div className="filter-row">
        <label>Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label>Visit type
          <select value={visitFilter} onChange={(event) => setVisitFilter(event.target.value)}>
            {['All', 'in-person', 'video'].map((visit) => <option key={visit}>{visit}</option>)}
          </select>
        </label>
      </div>
      {loading ? <div className="loader">Loading appointments...</div> : null}
      {error && <p className="error-message" role="alert">{error}</p>}
      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="empty-state"><span className="empty-icon">✳</span><h2>No appointments found</h2><p>Try changing a filter or book your next visit.</p></div>
      )}
      <div className="appointment-grid">
        {filteredAppointments.map((appointment) => (
          <AppointmentCard
            key={appointment._id}
            appointmentNo={appointment.appointmentNo}
            doctorName={appointment.doctorId?.name || 'Doctor'}
            date={appointment.date}
            timeSlot={appointment.timeSlot}
            visitType={appointment.visitType}
            status={appointment.status}
            fee={appointment.fee}
            onCancel={cancelAppointment}
          />
        ))}
      </div>
    </section>
  )
}
