import axios from 'axios'

// One configured client keeps the API base URL consistent across all screens.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
})

export default api
