import { useState } from 'react'
import { register } from '../api/auth'
import {
  getCurrentUser,
  updateCurrentUser,
} from '../api/user'
import { useAuth } from '../context/AuthContext'
import type { AuthResponse } from '../types'
import logo from '../assets/logo/logo.png'

function RegisterPage() {
  const { completeRegistration } = useAuth()
  const [registeredAuth, setRegisteredAuth] = useState<AuthResponse | null>(null)

  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] =
    useState('')

  const [vegetarian, setVegetarian] =
    useState(false)

  const [vegan, setVegan] =
    useState(false)

  const [additive, setAdditive] =
    useState(false)

  const [alcohol, setAlcohol] =
    useState(false)

  const [welfareTier, setWelfareTier] =
    useState('1')

  const [allergy, setAllergy] =
    useState('')

  const [error, setError] =
    useState('')

  const [isLoading, setIsLoading] =
    useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (
      !registeredAuth && (
        !name.trim() ||
        !password ||
        !repeatPassword
      )
    ) {
      setError(
        'Please fill in all required fields',
      )
      return
    }

    if (!registeredAuth && password !== repeatPassword) {
      setError('Passwords do not match')
      return
    }

    setIsLoading(true)

    try {
      let authData = registeredAuth
      if (!authData) {
        authData = await register({ name: name.trim(), password })
        setRegisteredAuth(authData)
        setPassword('')
        setRepeatPassword('')
      }

      const currentUser =
        await getCurrentUser(
          authData.token,
        )

      const updatedUser = {
        name: currentUser.name,
        additive,
        allergy: allergy.trim(),
        alcohol,
        vegetarian,
        vegan,
        welfare_tier:
          Number(welfareTier),
        product_display:
          currentUser.product_display,

        ...(currentUser.budget !== null
          ? {
              budget:
                currentUser.budget,
            }
          : {}),
      }

      await updateCurrentUser(
        authData.token,
        updatedUser,
      )

      const savedUser =
        await getCurrentUser(
          authData.token,
        )

      completeRegistration(authData, savedUser)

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

          <h1>Create Account</h1>

          <p>
            Create your account and set your
            basic food preferences.
          </p>
        </header>

        <form onSubmit={handleSubmit}>
          <section>
            <h2>Account</h2>

            <div className="form-group">
              <label htmlFor="register-name">
                Username *
              </label>

              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                disabled={isLoading || registeredAuth !== null}
                autoComplete="username"
                placeholder="Enter username"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="register-password">
                Password *
              </label>

              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value,
                  )
                }
                disabled={isLoading || registeredAuth !== null}
                autoComplete="new-password"
                placeholder="Enter password"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="repeat-password">
                Repeat password *
              </label>

              <input
                id="repeat-password"
                type="password"
                value={repeatPassword}
                onChange={(event) =>
                  setRepeatPassword(
                    event.target.value,
                  )
                }
                disabled={isLoading || registeredAuth !== null}
                autoComplete="new-password"
                placeholder="Repeat password"
                required
              />
            </div>
          </section>

          <section className="page-section">
            <h2>Preferences</h2>

            <div className="filter-options">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={vegetarian}
                  onChange={(event) =>
                    setVegetarian(
                      event.target.checked,
                    )
                  }
                  disabled={isLoading}
                />

                Vegetarian
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={vegan}
                  onChange={(event) =>
                    setVegan(
                      event.target.checked,
                    )
                  }
                  disabled={isLoading}
                />

                Vegan
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={additive}
                  onChange={(event) =>
                    setAdditive(
                      event.target.checked,
                    )
                  }
                  disabled={isLoading}
                />

                Avoid additives
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={alcohol}
                  onChange={(event) =>
                    setAlcohol(
                      event.target.checked,
                    )
                  }
                  disabled={isLoading}
                />

                Include alcohol products
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="welfare-tier">
                Preferred welfare tier
              </label>

              <select
                id="welfare-tier"
                value={welfareTier}
                onChange={(event) =>
                  setWelfareTier(
                    event.target.value,
                  )
                }
                disabled={isLoading}
              >
                <option value="1">
                  Tier 1
                </option>

                <option value="2">
                  Tier 2
                </option>

                <option value="3">
                  Tier 3
                </option>

                <option value="4">
                  Tier 4
                </option>

                <option value="5">
                  Tier 5 (bio)
                </option>
              </select>

              <span className="helper-text">
                Select the preferred animal welfare level
                for relevant products.
              </span>
            </div>
          </section>

          <section className="page-section">
            <h2>Allergies</h2>

            <div className="form-group">
              <label htmlFor="allergy">
                Allergies
              </label>

              <input
                id="allergy"
                type="text"
                value={allergy}
                onChange={(event) =>
                  setAllergy(
                    event.target.value,
                  )
                }
                disabled={isLoading}
                placeholder="Optional"
              />
            </div>
          </section>

          {registeredAuth && (
            <p role="status">
              Your account has been created. Complete saving your preferences below.
            </p>
          )}

          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="button-primary auth-submit"
            disabled={isLoading}
          >
            {isLoading
              ? 'Saving account...'
              : registeredAuth ? 'Retry saving profile' : 'Create Account'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default RegisterPage
