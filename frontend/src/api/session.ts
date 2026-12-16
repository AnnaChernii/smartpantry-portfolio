import { API_URL } from '../config'
import type { AuthResponse } from '../types'

let currentToken: string | null = null
let sessionVersion = 0
let refreshInFlight: Promise<AuthResponse> | null = null
const listeners = new Set<(token: string | null) => void>()

export class SessionExpiredError extends Error {
  constructor() {
    super('Your session has expired. Please log in again.')
  }
}

export function storeSessionToken(token: string | null) {
  sessionVersion += 1
  currentToken = token
}

export function subscribeSession(listener: (token: string | null) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function publishToken(token: string | null) {
  currentToken = token
  listeners.forEach((listener) => listener(token))
}

// Concurrent requests share one refresh because the cookie is single-use.
export function refreshAccessToken(): Promise<AuthResponse> {
  if (refreshInFlight) return refreshInFlight
  const version = sessionVersion
  refreshInFlight = (async () => {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(15000),
    })
    if (version !== sessionVersion) throw new Error('Session changed. Please retry.')
    if (response.status === 401) {
      publishToken(null)
      throw new SessionExpiredError()
    }
    if (!response.ok) throw new Error('Could not restore your session. Please try again.')
    const auth: AuthResponse = await response.json()
    publishToken(auth.token)
    return auth
  })().finally(() => { refreshInFlight = null })
  return refreshInFlight
}

export async function waitForSessionRefresh() {
  // Logout must run after any cookie rotation already in progress.
  try { await refreshInFlight } catch { /* Logout can still clear the cookie. */ }
}

export async function authFetch(url: string, options: RequestInit): Promise<Response> {
  const version = sessionVersion
  const headers = new Headers(options.headers)
  const sentToken = currentToken ?? headers.get('Authorization')?.replace(/^Bearer /, '')
  if (sentToken) headers.set('Authorization', `Bearer ${sentToken}`)
  const response = await fetch(url, { ...options, headers, credentials: 'include' })
  if (response.status !== 401) return response
  if (version !== sessionVersion) throw new Error('Session changed. Please retry.')

  // Another request might already have completed a refresh.
  const token = currentToken && currentToken !== sentToken
    ? currentToken
    : (await refreshAccessToken()).token
  if (version !== sessionVersion) throw new Error('Session changed. Please retry.')
  headers.set('Authorization', `Bearer ${token}`)
  const retry = await fetch(url, { ...options, headers, credentials: 'include' })
  if (retry.status === 401 && currentToken === token) publishToken(null)
  return retry
}
