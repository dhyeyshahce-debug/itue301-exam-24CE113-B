const mongoose = require('mongoose')

// User stores login identity and authorization role; timestamps keep account history auditable.
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // A display name, trimmed to avoid accidental surrounding whitespace.
  email: { type: String, required: true, unique: true, lowercase: true, trim: true }, // A normalized unique login identifier.
  password: { type: String, required: true, select: false }, // A password hash excluded from ordinary queries.
  phone: { type: String, required: true, match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'] }, // A ten-digit contact number.
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' }, // The allowed permission group; public registration forces patient.
}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)
