const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'auth_user'

function hasWindow() {
  return typeof window !== 'undefined'
}

export function getAuthToken(): string | null {
  return hasWindow() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null
}

export function setAuthToken(token: string): void {
  if (hasWindow()) localStorage.setItem(ACCESS_TOKEN_KEY, token)
}

export function getRefreshToken(): string | null {
  return hasWindow() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null
}

export function setRefreshToken(token: string): void {
  if (hasWindow()) localStorage.setItem(REFRESH_TOKEN_KEY, token)
}

export function getUser<T = any>(): T | null {
  if (!hasWindow()) return null
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw) as T
  } catch {
    localStorage.removeItem(USER_KEY)
    return null
  }
}

export function setUser(user: unknown): void {
  if (hasWindow()) localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function removeAuthToken(): void {
  if (!hasWindow()) return
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
