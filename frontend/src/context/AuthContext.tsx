import type { AuthResponse, User } from '../types'
import { endSession } from '../api/auth'
import { getCurrentUser } from '../api/user'
import { refreshAccessToken, SessionExpiredError, storeSessionToken, subscribeSession } from '../api/session'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react'

type AuthContextType = {
  token: string | null
  userId: number | null
  user: User | null
  isRestoringSession: boolean
  sessionError: string
  retrySession: () => void
  needsSetup: boolean
  completeRegistration: (auth: AuthResponse, user: User) => void
  finishSetup: () => void
  saveAuth: (token: string, userId: number) => void
  setCurrentUser: (user: User) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(null)
  const [userId, setUserId] = useState<number | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [isRestoringSession, setIsRestoringSession] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  useEffect(() => subscribeSession((nextToken) => {
    setToken(nextToken)
    if (!nextToken) {
      setUserId(null)
      setUser(null)
      setNeedsSetup(false)
    }
  }), [])

  useEffect(() => {
    let cancelled = false
    async function restore() {
      try {
        const auth = await refreshAccessToken()
        const savedUser = await getCurrentUser(auth.token)
        if (!cancelled) {
          setToken(auth.token)
          setUserId(auth.id)
          setUser(savedUser)
        }
      } catch (error) {
        if (!cancelled && !(error instanceof SessionExpiredError)) {
          setSessionError('Could not restore your session. Check your connection and try again.')
        }
      } finally {
        if (!cancelled) setIsRestoringSession(false)
      }
    }
    void restore()
    return () => { cancelled = true }
  }, [restoreAttempt])

  function retrySession() {
    setSessionError('')
    setIsRestoringSession(true)
    setRestoreAttempt((attempt) => attempt + 1)
  }

  function completeRegistration(auth: AuthResponse, savedUser: User) {
    storeSessionToken(auth.token)
    setNeedsSetup(true)
    setToken(auth.token)
    setUserId(auth.id)
    setUser(savedUser)
  }

  function finishSetup() {
    setNeedsSetup(false)
  }

  function saveAuth(newToken: string, newUserId: number) {
    storeSessionToken(newToken)
    setToken(newToken)
    setUserId(newUserId)
  }

  function setCurrentUser(currentUser: User) {
    setUser(currentUser)
  }

  async function logout() {
    await endSession()
    storeSessionToken(null)
    setToken(null)
    setUserId(null)
    setUser(null)
    setNeedsSetup(false)
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        userId,
        user,
        isRestoringSession,
        sessionError,
        retrySession,
        needsSetup,
        completeRegistration,
        finishSetup,
        saveAuth,
        setCurrentUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
