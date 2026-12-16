import type {
  AuthCredentials,
  AuthResponse,
  ErrorResponse,
} from '../types'
import { API_URL } from '../config'
import { waitForSessionRefresh } from './session'

export async function endSession(): Promise<void> {
  await waitForSessionRefresh()
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Logout failed')
  }
}

export async function login(
  credentials: AuthCredentials,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',       // Include cookies in the request
    body: JSON.stringify(credentials),
  })

  const data: AuthResponse | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error((data as ErrorResponse).error)
  }

  return data as AuthResponse
}

export async function register(
  credentials: AuthCredentials,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(credentials),
  })

  const data: AuthResponse | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error((data as ErrorResponse).error)
  }

  return data as AuthResponse
}
