import { useState } from 'react'
import { login } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { getCurrentUser } from '../api/user'
import logo from '../assets/logo/logo.png'

function LoginPage() {
  const {
    saveAuth,
    setCurrentUser,
  } = useAuth()

  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    setError('')
    setIsLoading(true)

    try {
      const data = await login({
        name,
        password,
      })

      const user = await getCurrentUser(
        data.token,
      )

      saveAuth(data.token, data.id)
      setCurrentUser(user)
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="page auth-page">
      <section className="auth-card">
        <header className="auth-header">
          <img
            src={logo}
            alt="Smart Pantry"
            className="auth-logo"
          />
          <span className="eyebrow">
            Smart Pantry
          </span>

          <h1>Welcome back</h1>

          <p>
            Log in to manage your household,
            inventory and shopping lists.
          </p>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">
              Username
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              disabled={isLoading}
              autoComplete="username"
              placeholder="Enter your username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(
                  event.target.value,
                )
              }
              disabled={isLoading}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <p className="error-message">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="button-primary auth-submit"
            disabled={isLoading}
          >
            {isLoading
              ? 'Logging in...'
              : 'Login'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default LoginPage
