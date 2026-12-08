import { useCallback, useEffect, useState } from 'react'
import api from '../lib/api'
import { useAuth } from '../context/useAuth'

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

// Build the authorization header from the active session token for protected API requests.
function getAuthHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

// The doctor workspace manages the signed-in doctor's availability and advances appointment statuses.
export default function DoctorPanel() {
  const { token, user } = useAuth()
  const [doctor, setDoctor] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [error, setError] = useState('')
  // Fetch the doctor's profile and appointment list together when this lazy-loaded page becomes active.
  const loadPanel = useCallback(async () => {
    try {
      const [{ data: doctorsData }, { data: appointmentsData }] = await Promise.all([
        api.get('/doctors'),
        api.get('/appointments/all', { headers: getAuthHeaders(token) }),
      ])
      setDoctor(doctorsData.doctors.find((item) => item.name === user?.name) || null)
      setAppointments(appointmentsData.appointments)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load the doctor panel.')
    }
  }, [token, user?.name])

  useEffect(() => {
    const timer = setTimeout(loadPanel, 0)
    return () => clearTimeout(timer)
  }, [loadPanel])

  // Toggle availability through the protected API so other clients see the updated value.
  async function toggleAvailability() {
    if (!doctor) return
    try {
      const { data } = await api.patch(`/doctors/${doctor._id}`, {}, { headers: getAuthHeaders(token) })
      setDoctor(data.doctor)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update availability.')
    }
  }

  // Advance exactly one allowed workflow step and update the changed appointment in place.
  async function advanceAppointment(appointmentId) {
    const appointment = appointments.find((item) => item._id === appointmentId)
    if (!appointment) return
    try {
      const { data } = await api.patch(
        `/appointments/${appointmentId}/status`,
        { status: nextStatus[appointment.status] },
        { headers: getAuthHeaders(token) },
      )
      setAppointments((current) => current.map((item) => item._id === appointmentId ? data.appointment : item))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update appointment status.')
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <p className="eyebrow">PRACTICE OVERVIEW</p>
        <h1>Doctor panel</h1>
        <p className="muted">Welcome, {user?.name}. Manage your availability and patient visits.</p>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="panel availability-panel">
        <div><p className="eyebrow">YOUR STATUS</p><h2>{doctor?.name || 'Doctor profile'}</h2><p className="muted">{doctor?.specialization || 'No matching doctor profile found.'}</p></div>
        <button className={`button ${doctor?.isAvailable ? 'button-outline' : 'button-primary'}`} disabled={!doctor} onClick={toggleAvailability}>
          {doctor?.isAvailable ? 'Set unavailable' : 'Set available'}
        </button>
      </div>
      <div className="section-title-row"><div><p className="eyebrow">PATIENT SCHEDULE</p><h2>Appointments</h2></div><span className="count-badge">{appointments.length} total</span></div>
      <div className="panel table-panel">
        {appointments.length === 0 ? <p className="muted">No appointments to display.</p> : (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Reference</th><th>Patient</th><th>Date & time</th><th>Visit</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {appointments.map((appointment) => (
                  <tr key={appointment._id}>
                    <td className="appointment-number">{appointment.appointmentNo}</td>
                    <td>{appointment.patientId?.name || 'Patient'}</td>
                    <td>{new Date(appointment.date).toLocaleDateString('en-GB', { timeZone: 'UTC' })} · {appointment.timeSlot}</td>
                    <td>{appointment.visitType}</td>
                    <td><span className="status-pill status-blue">{appointment.status}</span></td>
                    <td>{nextStatus[appointment.status] && <button className="button button-outline button-small" onClick={() => advanceAppointment(appointment._id)}>Mark {nextStatus[appointment.status]}</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
