const mongoose = require('mongoose')

const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']

// Reject malformed booking input before any appointment or doctor database query runs.
module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body
  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'A valid doctorId is required' })
  }

  const parsedDate = new Date(date)
  if (!date || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'A valid appointment date is required' })
  }
  // Compare UTC calendar midnights so all visitors apply the same no-past-date rule.
  const normalizedDate = new Date(Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()))
  const now = new Date()
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  if (normalizedDate < todayUtc) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' })
  }
  if (!timeSlots.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'A valid timeSlot is required' })
  }
  if (visitType !== undefined && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' })
  }
  return next()
}
