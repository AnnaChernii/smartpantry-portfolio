import { useAuth } from '../context/AuthContext'

type SetupWelcomePageProps = {
  onCreateHousehold: () => void
}

function SetupWelcomePage({
  onCreateHousehold,
}: SetupWelcomePageProps) {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return (
    <main className="page setup-welcome">
      <h1>Hello, {user.name}!</h1>

      <h2>Welcome to Smart Pantry</h2>

      <p>
        Create a household to start managing your inventory and shopping lists.
      </p>

      <section className="setup-welcome-actions" aria-label="Next step">
        <button
          type="button"
          className="button-primary"
          onClick={onCreateHousehold}
        >
          Create Household →
        </button>

        <button
          type="button"
          className="button-secondary"
          disabled
        >
          Continue without Household
          <span className="setup-coming-soon">Coming soon</span>
        </button>
      </section>
    </main>
  )
}

export default SetupWelcomePage
