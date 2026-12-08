require('dotenv').config()
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const requestLogger = require('./middleware/requestLogger')
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler')
const { router } = require('./routes/api')
require('./listeners/reminderListener')

const app = express()

// Install observability and JSON parsing before API routes so every request is logged and readable.
app.use(cors())
app.use(express.json())
app.use(requestLogger)
app.use('/api/v1', router)
app.use(notFoundHandler)
app.use(globalErrorHandler)

// Start listening only after MongoDB is ready so the API does not accept unusable requests.
async function startServer() {
  await mongoose.connect(process.env.MONGO_URI)
  const port = Number(process.env.PORT) || 5000
  app.listen(port, () => console.log(`MediSlot API listening on port ${port}`))
}

startServer().catch((error) => {
  console.error('Unable to start MediSlot API:', error.message)
  process.exitCode = 1
})
