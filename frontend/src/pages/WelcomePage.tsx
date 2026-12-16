import logo from '../assets/logo/logo.png'

type WelcomePageProps = {
  onStart: () => void
}

function WelcomePage({
  onStart,
}: WelcomePageProps) {
  return (
    <main className="welcome-page">
      <div className="welcome-content">
        <img
          src={logo}
          alt="Smart Pantry"
          className="welcome-logo"
        />

        <div className="welcome-brand">
          <h1>Smart Pantry</h1>

          <p className="welcome-title">
            Shopping Assistant
          </p>
        </div>

        <p className="welcome-description">
          Manage your pantry, plan your shopping,
          and keep track of product warnings —
          all in one place.
        </p>

        <button
          type="button"
          className="button-primary welcome-start-button"
          onClick={onStart}
        >
          Start
        </button>
      </div>

      <div
        className="welcome-background"
        aria-hidden="true"
      />
    </main>
  )
}

export default WelcomePage
