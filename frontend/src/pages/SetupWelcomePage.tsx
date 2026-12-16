import { useAuth } from '../context/AuthContext'

type SetupWelcomePageProps = {
  onCreateHousehold: () => void
  onContinueWithoutHousehold: () => void
}

function SetupWelcomePage({
  onCreateHousehold,
  onContinueWithoutHousehold,
}: SetupWelcomePageProps) {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return (
    <main>
      <h1>Hello, {user.name}!</h1>

      <h2>Welcome to Smart Pantry</h2>

      <p>
        Set up your household or continue without one
      </p>

      <section>
        <button
          type="button"
          onClick={onCreateHousehold}
        >
          Create Household →
        </button>

        <button
          type="button"
          onClick={onContinueWithoutHousehold}
        >
          Continue without Household →
        </button>
      </section>
    </main>
  )
}

export default SetupWelcomePage
