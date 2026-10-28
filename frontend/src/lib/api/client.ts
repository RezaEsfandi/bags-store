import axios, { type InternalAxiosRequestConfig } from 'axios'
import { getAuthToken, getRefreshToken, getSessionRevision, setAuthToken, setRefreshToken, removeAuthToken, synchronizeSession } from './auth'

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '')
const apiClient = axios.create({ baseURL: API_URL, timeout: 15000, headers: { 'Content-Type': 'application/json' } })
type AuthRequest = InternalAxiosRequestConfig & { _retry?: boolean; _session?: number }
const isCredentialEndpoint = (url = '') => /\/auth\/(?:send-otp|verify-otp|refresh|logout)\/?(?:\?|$)/.test(url)
let refreshFlight: { token: string; promise: Promise<string> } | null = null

apiClient.interceptors.request.use((config: AuthRequest) => {
  if (synchronizeSession()) throw new Error('Session changed before request')
  const token = getAuthToken()
  if (config._session !== undefined && config._session !== getSessionRevision()) throw new Error('Session changed before retry')
  config._session ??= getSessionRevision()
  if (token && !isCredentialEndpoint(config.url)) config.headers.Authorization = `Bearer ${token}`
  else if (!/\/auth\/logout\//.test(config.url || '')) delete config.headers.Authorization
  return config
})

function refreshAccess(refresh: string): Promise<string> {
  if (refreshFlight?.token === refresh) return refreshFlight.promise
  const flight = { token: refresh, promise: Promise.resolve('') }
  const revision = getSessionRevision()
  flight.promise = axios.post(`${API_URL}/auth/refresh/`, { refresh }, { timeout: 15000 })
    .then(response => {
      if (getSessionRevision() !== revision || getRefreshToken() !== refresh) throw new Error('Session changed during refresh')
      const access = response.data.access
      if (typeof access !== 'string' || !access) { removeAuthToken(); throw new Error('Invalid refresh response') }
      setAuthToken(access)
      if (typeof response.data.refresh === 'string') setRefreshToken(response.data.refresh, true)
      return access
    }).catch(error => {
      // A temporary network outage remains recoverable; invalid credentials expire the session.
      if (getSessionRevision() === revision && getRefreshToken() === refresh && (error.response?.status === 400 || error.response?.status === 401)) removeAuthToken()
      throw error
    }).finally(() => { if (refreshFlight === flight) refreshFlight = null })
  refreshFlight = flight
  return flight.promise
}

apiClient.interceptors.response.use(response => {
  const request = response.config as AuthRequest
  if (request.headers.Authorization && !isCredentialEndpoint(request.url) && request._session !== getSessionRevision()) {
    throw new Error('Session changed while receiving private data')
  }
  return response
}, async error => {
  const request: AuthRequest | undefined = error.config
  if (error.response?.status !== 401 || !request || isCredentialEndpoint(request.url)) return Promise.reject(error)
  const refresh = getRefreshToken()
  if (request._session !== getSessionRevision()) return Promise.reject(error)
  if (request._retry || !refresh) { removeAuthToken(); return Promise.reject(error) }
  request._retry = true
  try {
    // A slower 401 may arrive after another request already refreshed the token.
    const current = getAuthToken()
    const access = current && request.headers.Authorization !== `Bearer ${current}` ? current : await refreshAccess(refresh)
    request.headers.Authorization = `Bearer ${access}`
    return apiClient(request)
  } catch (refreshError) { return Promise.reject(refreshError) }
})

export default apiClient
