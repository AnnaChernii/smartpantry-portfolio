import { useState } from 'react'
import { createHousehold, getHousehold } from '../api/household'
import { useAuth } from '../context/AuthContext'
import type { Household } from '../types'

type CreateHouseholdPageProps = {
  onCancel: () => void
  onHouseholdCreated: (household: Household) => void
}

const germanStates = [
  'Baden-Württemberg',
  'Bayern',
  'Berlin',
  'Brandenburg',
  'Bremen',
  'Hamburg',
  'Hessen',
  'Mecklenburg-Vorpommern',
  'Niedersachsen',
  'Nordrhein-Westfalen',
  'Rheinland-Pfalz',
  'Saarland',
  'Sachsen',
  'Sachsen-Anhalt',
  'Schleswig-Holstein',
  'Thüringen',
]

function CreateHouseholdPage({
  onCancel,
  onHouseholdCreated,
}: CreateHouseholdPageProps) {
  const { token } = useAuth()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [state, setState] = useState('')

  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('No access token available')
      return
    }

    if (!name.trim()) {
      setError('Household name is required')
      return
    }

    setIsLoading(true)

    try {
      const created = await createHousehold(token, {
        name: name.trim(),

        ...(description.trim()
          ? { description: description.trim() }
          : {}),

        ...(state
          ? { state }
          : {}),

        users: [],
        discounters: [],
      })

      const household = await getHousehold(
        token,
        created.id,
      )

      onHouseholdCreated(household)
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <button
          type="button"
          className="button-text"
          onClick={onCancel}
          disabled={isLoading}
        >
          ← Back
        </button>

        <h1>Create Household</h1>
      </header>

      <p className="page-subtitle">
        Create a household to manage your inventory,
        shopping lists and regional food warnings.
      </p>

      <form onSubmit={handleSubmit}>
        <section className="card">
          <div className="form-group">
            <label htmlFor="household-name">
              Household name *
            </label>

            <input
              id="household-name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              disabled={isLoading}
              placeholder="e.g. My Home"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="household-description">
              Description
            </label>

            <textarea
              id="household-description"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              disabled={isLoading}
              placeholder="Optional description"
            />
          </div>

          <div className="form-group">
            <label htmlFor="household-state">
              Federal state
            </label>

            <select
              id="household-state"
              value={state}
              onChange={(event) =>
                setState(event.target.value)
              }
              disabled={isLoading}
            >
              <option value="">
                Nationwide / not specified
              </option>

              {germanStates.map((stateName) => (
                <option
                  key={stateName}
                  value={stateName}
                >
                  {stateName}
                </option>
              ))}
            </select>

            <span className="helper-text">
              Food warnings can be filtered automatically
              for this federal state.
            </span>
          </div>
        </section>

        {error && (
          <p className="error-message">
            {error}
          </p>
        )}

        <div className="actions">
          <button
            type="button"
            className="button-secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="button-primary"
            disabled={isLoading}
          >
            {isLoading
              ? 'Creating household...'
              : 'Create Household'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default CreateHouseholdPage
