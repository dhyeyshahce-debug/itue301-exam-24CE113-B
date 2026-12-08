const appointmentEvents = require('../events/appointmentEvents')

// Handle booking reminders asynchronously so response delivery is not delayed by reminder work.
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, timeSlot }) => {
  try {
    console.log(`[REMINDER] start | Appointment: ${appointmentNo} | Doctor: ${doctorName} | Slot: ${timeSlot} | ${new Date().toISOString()}`)
    await new Promise((resolve) => setTimeout(resolve, 2000))
    console.log(`[REMINDER] done | Appointment: ${appointmentNo} | ${new Date().toISOString()}`)
  } catch (error) {
    console.error('[REMINDER] failed', error)
  }
})
