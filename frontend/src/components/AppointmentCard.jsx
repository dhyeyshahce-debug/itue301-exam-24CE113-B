const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
}

// This presentational card formats a booking consistently and only exposes valid actions for its status.
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  // UTC date parts avoid local timezone shifts when the API date is stored at midnight UTC.
  const appointmentDate = new Date(date)
  const formattedDate = `${String(appointmentDate.getUTCDate()).padStart(2, '0')}/${String(
    appointmentDate.getUTCMonth() + 1,
  ).padStart(2, '0')}/${appointmentDate.getUTCFullYear()}`

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <span className="appointment-number">{appointmentNo}</span>
        <span className={`status-pill status-${statusColors[status] || 'grey'}`}>{status}</span>
      </div>
      <h3>{doctorName}</h3>
      <div className="appointment-details">
        <span>{formattedDate}</span>
        <span>{timeSlot}</span>
        <span>{visitType === 'video' ? 'VIDEO' : 'In-person'}</span>
      </div>
      <div className="appointment-card-bottom">
        <strong>₹{fee}</strong>
        {status === 'booked' && (
          <button className="button button-danger button-small" onClick={() => onCancel(appointmentNo)}>
            Cancel
          </button>
        )}
      </div>
    </article>
  )
}
