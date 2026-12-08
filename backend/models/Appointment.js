const mongoose = require('mongoose')

// Appointment links patient and doctor records and validates each persisted booking choice.
const appointmentSchema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true }, // A human-readable reference returned to the patient.
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // The patient who owns this appointment.
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true }, // The doctor reserved for this visit.
  date: { type: Date, required: true }, // The appointment calendar day normalized to UTC midnight.
  timeSlot: { type: String, required: true, enum: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'] }, // One of the clinic's defined half-hour slot starts.
  visitType: { type: String, enum: ['in-person', 'video'], default: 'in-person' }, // The delivery method for the consultation.
  fee: { type: Number, min: 0 }, // The final server-calculated fee charged for the selected visit type.
  status: { type: String, enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'], default: 'booked' }, // Current step in the appointment workflow.
}, { timestamps: true })

// This lookup index supports doctor-slot conflict checks; the patient index supports dated history pages.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 })
appointmentSchema.index({ patientId: 1, date: 1 })

module.exports = mongoose.model('Appointment', appointmentSchema)
