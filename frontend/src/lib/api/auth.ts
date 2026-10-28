const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'auth_user'
const SESSION_KEY = 'auth_session'
const sessionListeners = new Set<() => void>()
let sessionRevision = 0
let observedSession: string | undefined
let observingStorage = false
let pendingSessionChange = false

function storedSession(): string {
  let identity: unknown = null
  try { identity = JSON.parse(localStorage.getItem(USER_KEY) || 'null')?.id ?? null } catch { /* Invalid users are unauthenticated. */ }
  return JSON.stringify([localStorage.getItem(SESSION_KEY), identity, !!localStorage.getItem(ACCESS_TOKEN_KEY), !!localStorage.getItem(REFRESH_TOKEN_KEY)])
}

function observeStorage(): void {
  if (!hasWindow()) return
  observedSession ??= storedSession()
  if (observingStorage || typeof window.addEventListener !== 'function') return
  observingStorage = true
  window.addEventListener('storage', event => {
    if (event.storageArea && event.storageArea !== localStorage) return
    if (event.key === null || [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY, SESSION_KEY].includes(event.key)) synchronizeSession()
  })
}

// Read storage before using credentials: storage events can arrive after a request starts.
export function synchronizeSession(): boolean {
  if (!hasWindow()) return false
  observeStorage()
  const session = storedSession()
  if (session === observedSession) return false
  observedSession = session
  pendingSessionChange = false
  sessionRevision++
  sessionListeners.forEach(listener => listener())
  return true
}

export function getSessionRevision(): number { synchronizeSession(); return sessionRevision }

export function subscribeSessionChanges(listener: () => void): () => void {
  observeStorage()
  sessionListeners.add(listener)
  return () => { sessionListeners.delete(listener) }
}

export function normalizeAuthDigits(value: string): string {
  return value.replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

export function safeInternalRedirect(value: string | null, fallback = '/profile'): string {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]|%2f|%5c|%0[0-9a-f]/i.test(value)) return fallback
  try {
    const parsed = new URL(value, 'https://lila.invalid')
    if (parsed.origin !== 'https://lila.invalid' || parsed.pathname.startsWith('/auth/')) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch { return fallback }
}

type AuthError = { response?: { status?: number; data?: Record<string, unknown>; headers?: Record<string, unknown> } }

export function authRetryDelay(error: unknown, now = Date.now()): number {
  const response = (error as AuthError)?.response
  const header = response?.headers?.['retry-after']
  if (header != null) {
    const seconds = Number(header)
    const delay = Number.isFinite(seconds) ? seconds : (Date.parse(String(header)) - now) / 1000
    if (Number.isFinite(delay)) return Math.max(0, Math.ceil(delay))
  }
  return response?.status === 429 ? 60 : 0
}

export function authErrorMessage(error: unknown, fallback: string): string {
  const response = (error as AuthError)?.response
  if (response?.status === 429) return 'درخواست‌های زیادی ارسال شده؛ پس از پایان زمان انتظار دوباره تلاش کنید.'
  if (response?.status === 503) return 'سرویس ارسال پیامک در دسترس نیست. کمی بعد دوباره تلاش کنید.'
  const data = response?.data
  for (const key of ['mobile', 'code', 'otp_code', 'non_field_errors', 'error', 'message', 'detail']) {
    const value = data?.[key]
    const message = Array.isArray(value) ? value[0] : value
    if (typeof message === 'string' && /[\u0600-\u06ff]/.test(message)) return message
  }
  return fallback
}

function hasWindow() {
  return typeof window !== 'undefined'
}

export function getAuthToken(): string | null {
  synchronizeSession()
  return hasWindow() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null
}

export function setAuthToken(token: string): void {
  if (hasWindow()) {
    synchronizeSession()
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
    observedSession = storedSession()
  }
}

export function getRefreshToken(): string | null {
  synchronizeSession()
  return hasWindow() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null
}

export function setRefreshToken(token: string, rotation = false): void {
  if (hasWindow()) {
    synchronizeSession()
    if (!rotation && localStorage.getItem(REFRESH_TOKEN_KEY) !== token) {
      sessionRevision++
      pendingSessionChange = true
      // A login starts a new session; refresh rotation leaves this marker intact.
      localStorage.setItem(SESSION_KEY, crypto.randomUUID())
    }
    localStorage.setItem(REFRESH_TOKEN_KEY, token)
    observedSession = storedSession()
  }
}

export function getUser<T = unknown>(): T | null {
  if (!hasWindow()) return null
  synchronizeSession()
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
  if (hasWindow()) {
    synchronizeSession()
    const before = storedSession()
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    observedSession = storedSession()
    if (pendingSessionChange || before !== observedSession) {
      if (!pendingSessionChange) sessionRevision++
      pendingSessionChange = false
      sessionListeners.forEach(listener => listener())
    }
  }
}

export function removeAuthToken(): void {
  if (!hasWindow()) return
  sessionRevision++
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem('auth-storage')
  observedSession = storedSession()
  pendingSessionChange = false
  sessionListeners.forEach(listener => listener())
}
