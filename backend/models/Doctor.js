const mongoose = require('mongoose')

// Doctor holds the public clinic directory entry and its bookable status.
const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // The doctor's display name shown to patients.
  specialization: { type: String, required: true, trim: true }, // The clinical field used to identify the doctor.
  consultationFee: { type: Number, required: true, min: 100, max: 5000 }, // The base fee constrained to the assignment's accepted range.
  isAvailable: { type: Boolean, default: true }, // Whether new appointments may be booked with this doctor.
}, { timestamps: true })

module.exports = mongoose.model('Doctor', doctorSchema)
