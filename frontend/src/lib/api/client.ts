import axios from 'axios'
import { getAuthToken, getRefreshToken, setAuthToken, removeAuthToken } from './auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1'

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true
      const refresh = getRefreshToken()

      if (refresh) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh/`, { refresh })
          const access = response.data.access
          if (access) {
            setAuthToken(access)
            originalRequest.headers = originalRequest.headers || {}
            originalRequest.headers.Authorization = `Bearer ${access}`
            return apiClient(originalRequest)
          }
        } catch {
          removeAuthToken()
        }
      }
    }

    return Promise.reject(error)
  },
)

export default apiClient
