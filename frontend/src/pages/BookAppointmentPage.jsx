import { useEffect, useMemo, useState } from 'react'
import api from '../lib/api'
import { useAuth } from '../context/useAuth'

const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']

// This page loads available doctors and submits a validated appointment request for the signed-in patient.
export default function BookAppointmentPage() {
  const { token } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('10:00')
  const [visitType, setVisitType] = useState('in-person')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Load the cacheable public directory once when the booking screen mounts.
  useEffect(() => {
    api.get('/doctors')
      .then(({ data }) => setDoctors(data.doctors.filter((doctor) => doctor.isAvailable)))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load doctors.'))
  }, [])

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId)
  // The price is derived from current form selections so changing visit type updates it immediately.
  const payableFee = useMemo(
    () => selectedDoctor ? (visitType === 'video' ? Math.round(selectedDoctor.consultationFee * 0.8) : selectedDoctor.consultationFee) : 0,
    [selectedDoctor, visitType],
  )

  // Submit only booking choices; the server computes the authoritative fee and detects slot conflicts.
  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      const { data } = await api.post(
        '/appointments',
        { doctorId, date, timeSlot, visitType },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setMessage(`Appointment booked successfully. Reference: ${data.appointment.appointmentNo}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to book your appointment.')
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <p className="eyebrow">PLAN YOUR VISIT</p>
        <h1>Book an appointment</h1>
        <p className="muted">Choose a specialist and a time that fits your day.</p>
      </div>
      <div className="panel booking-panel">
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>Choose a doctor
            <select required value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
              <option value="">Select a specialist</option>
              {doctors.map((doctor) => <option value={doctor._id} key={doctor._id}>{doctor.name} · {doctor.specialization}</option>)}
            </select>
          </label>
          {selectedDoctor && <p className="form-hint">Consultation fee: ₹{selectedDoctor.consultationFee}</p>}
          <label>Appointment date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <label>Time slot
            <select required value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)}>
              {timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
          <label>Visit type
            <select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video consultation</option>
            </select>
          </label>
          <div className="fee-summary"><span>Payable fee</span><strong>₹{payableFee}</strong></div>
          {message && <p className="success-message" role="status">{message}</p>}
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={!doctors.length}>Confirm appointment</button>
        </form>
      </div>
    </section>
  )
}
