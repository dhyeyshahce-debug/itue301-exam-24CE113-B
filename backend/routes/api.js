const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const NodeCache = require('node-cache')
const User = require('../models/User')
const Doctor = require('../models/Doctor')
const Appointment = require('../models/Appointment')
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const validateAppointment = require('../middleware/validateAppointment')
const appointmentEvents = require('../events/appointmentEvents')

const router = express.Router()
const doctorCache = new NodeCache({ stdTTL: 60 })
const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']
const forwardStatuses = ['booked', 'checked-in', 'in-consultation', 'completed']

// Register a patient account; never trust a public request to assign an elevated role.
router.post('/auth/register', async (req, res) => {
  const { name, email, password, phone } = req.body
  const passwordHash = await bcrypt.hash(password, 10)
  const user = await User.create({ name, email, password: passwordHash, phone, role: 'patient' })
  const safeUser = user.toObject()
  delete safeUser.password
  return res.status(201).json({ success: true, user: safeUser })
})

// Authenticate an email/password pair and issue a one-hour role-bearing JWT.
router.post('/auth/login', async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password')
  const passwordMatches = user && await bcrypt.compare(req.body.password || '', user.password)
  if (!passwordMatches) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' })
  }
  const token = jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' })
  return res.status(200).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  })
})

// Serve the doctor directory from a short-lived in-memory cache to reduce repeated reads.
router.get('/doctors', async (req, res) => {
  const cachedDoctors = doctorCache.get('doctors:all')
  if (cachedDoctors) {
    res.set('X-Cache', 'HIT')
    return res.status(200).json({ success: true, doctors: cachedDoctors })
  }
  const doctors = await Doctor.find()
  doctorCache.set('doctors:all', doctors)
  res.set('X-Cache', 'MISS')
  return res.status(200).json({ success: true, doctors })
})

// Let doctors toggle their public bookability and invalidate the cached directory on change.
router.patch('/doctors/:id', authGuard, authorize('doctor'), async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' })
  doctor.isAvailable = !doctor.isAvailable
  await doctor.save()
  doctorCache.del('doctors:all')
  return res.status(200).json({ success: true, doctor })
})

// Validate first, then reserve a doctor's date/slot and calculate the fee on the trusted server.
router.post('/appointments', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  const { doctorId, date, timeSlot } = req.body
  const visitType = req.body.visitType || 'in-person'
  const parsedDate = new Date(date)
  const normalizedDate = new Date(Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()))

  const doctor = await Doctor.findById(doctorId)
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor not found or unavailable' })
  }
  // Exclude cancelled records so a previously released slot can be booked again.
  const conflictingAppointment = await Appointment.findOne({
    doctorId,
    date: normalizedDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  })
  if (conflictingAppointment) {
    return res.status(409).json({ success: false, message: 'This appointment slot is already booked' })
  }

  const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee
  const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`
  const appointment = await Appointment.create({
    appointmentNo,
    patientId: req.user.id,
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType,
    fee,
  })
  appointmentEvents.emit('appointment-booked', {
    appointmentNo,
    doctorName: doctor.name,
    timeSlot,
  })
  return res.status(201).json({ success: true, appointment })
})

// Return the current patient's appointment history with display-ready doctor details.
router.get('/appointments/my', authGuard, authorize('patient'), async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization')
  return res.status(200).json({ success: true, appointments })
})

// Cancel only a booked appointment owned by the caller, accepting its visible appointment number.
router.patch('/appointments/:id/cancel', authGuard, authorize('patient'), async (req, res) => {
  const appointment = await Appointment.findOne({ appointmentNo: req.params.id })
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You do not own this appointment' })
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' })
  }
  appointment.status = 'cancelled'
  await appointment.save()
  await appointment.populate('doctorId', 'name specialization')
  return res.status(200).json({ success: true, appointment })
})

// Return all appointments, populated for doctor scheduling and workflow updates.
router.get('/appointments/all', authGuard, authorize('doctor'), async (req, res) => {
  const appointments = await Appointment.find()
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name email phone')
    .populate('doctorId', 'name specialization')
  return res.status(200).json({ success: true, appointments })
})

// Permit only the exact next non-cancelled state in the appointment's forward-only workflow.
router.patch('/appointments/:id/status', authGuard, authorize('doctor'), async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
  const currentIndex = forwardStatuses.indexOf(appointment.status)
  const nextIndex = forwardStatuses.indexOf(req.body.status)
  if (currentIndex < 0 || nextIndex !== currentIndex + 1) {
    return res.status(400).json({ success: false, message: 'Appointment status must advance by exactly one step' })
  }
  appointment.status = req.body.status
  await appointment.save()
  await appointment.populate('patientId', 'name email phone')
  await appointment.populate('doctorId', 'name specialization')
  return res.status(200).json({ success: true, appointment })
})

module.exports = { router, doctorCache }
