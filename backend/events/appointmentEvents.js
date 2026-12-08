const EventEmitter = require('events')

// This process-local emitter decouples booking responses from lightweight reminder work.
class AppointmentEmitter extends EventEmitter {}

module.exports = new AppointmentEmitter()
