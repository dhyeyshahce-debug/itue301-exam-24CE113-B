require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('./models/User')
const Doctor = require('./models/Doctor')
const Appointment = require('./models/Appointment')

const doctorsToSeed = [
  { name: 'Dr. Aarav Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Priya Nair', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
  { name: 'Dr. Rohan Desai', specialization: 'Orthopedics', consultationFee: 600, isAvailable: false },
]

// Replace only this sample dataset so rerunning the seed command produces the same demo state.
async function seedDatabase() {
  await mongoose.connect(process.env.MONGO_URI)
  const [patientSeed, doctorSeed] = await Promise.all([
    User.findOne({ email: 'patient@medislot.com' }).select('_id'),
    User.findOne({ email: 'doctor@medislot.com' }).select('_id'),
  ])
  const doctorSeeds = await Doctor.find({ name: { $in: doctorsToSeed.map((doctor) => doctor.name) } }).select('_id')
  const patientIds = [patientSeed?._id, doctorSeed?._id].filter(Boolean)
  const doctorIds = doctorSeeds.map((doctor) => doctor._id)
  if (patientIds.length || doctorIds.length) {
    await Appointment.deleteMany({
      $or: [
        ...(patientIds.length ? [{ patientId: { $in: patientIds } }] : []),
        ...(doctorIds.length ? [{ doctorId: { $in: doctorIds } }] : []),
      ],
    })
  }
  await User.deleteMany({ email: { $in: ['patient@medislot.com', 'doctor@medislot.com'] } })
  await Doctor.deleteMany({ name: { $in: doctorsToSeed.map((doctor) => doctor.name) } })

  const doctors = await Doctor.insertMany(doctorsToSeed)
  const [doctorUser, patientUser] = await Promise.all([
    User.create({
      name: 'Dr. Aarav Mehta',
      email: 'doctor@medislot.com',
      password: await bcrypt.hash('Doctor@123', 10),
      phone: '9876543210',
      role: 'doctor',
    }),
    User.create({
      name: 'Param Vadhadiya',
      email: 'patient@medislot.com',
      password: await bcrypt.hash('Patient@123', 10),
      phone: '9123456780',
      role: 'patient',
    }),
  ])
  const tomorrow = new Date()
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const appointmentDate = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate()))
  await Appointment.create({
    appointmentNo: `MS${Date.now()}100`,
    patientId: patientUser._id,
    doctorId: doctors[0]._id,
    date: appointmentDate,
    timeSlot: '10:00',
    visitType: 'in-person',
    fee: 500,
    status: 'booked',
  })
  console.log(`Seeded ${doctors.length} doctors, 2 users, and 1 appointment. Doctor account: ${doctorUser.email}`)
}

seedDatabase()
  .catch((error) => {
    console.error('Database seeding failed:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
