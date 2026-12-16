import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getInventory } from '../api/inventory'
import logo from '../assets/logo/logo.png'
import HouseholdSelectorModal from '../components/HouseholdSelectorModal'

import type {
  Household,
  HouseholdSummary,
} from '../types'

type HomePageProps = {
  household: Household | null
  households: HouseholdSummary[]

  onSelectHousehold: (
    householdId: number,
  ) => void

  onCreateHousehold: () => void
  onOpenInventory: () => void
  onOpenShoppingLists: () => void
}

function HomePage({
  household,
  households,
  onSelectHousehold,
  onCreateHousehold,
  onOpenInventory,
  onOpenShoppingLists,
}: HomePageProps) {
  const { user, token, logout } = useAuth()
  const [logoutStatus, setLogoutStatus] = useState<'idle' | 'pending' | 'error'>('idle')

  async function handleLogout() {
    setLogoutStatus('pending')
    try {
      await logout()
    } catch {
      setLogoutStatus('error')
    }
  }

  const [showHouseholdSelector, setShowHouseholdSelector] =
    useState(false)

  const [inventorySummary, setInventorySummary] = useState<{
    inventoryId: number
    count: number | null
    error: boolean
  } | null>(null)
  const [countAttempt, setCountAttempt] = useState(0)
  const currentSummary = inventorySummary?.inventoryId === household?.inventory.id
    ? inventorySummary : null
  const inventoryProductCount = currentSummary?.count ?? null

  useEffect(() => {
    if (!token || !household) {
      return
    }

    let cancelled = false

    getInventory(token, household.inventory.id)
      .then((inventory) => {
        if (!cancelled) {
          setInventorySummary({ inventoryId: household.inventory.id, count: inventory.products.length, error: false })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInventorySummary({ inventoryId: household.inventory.id, count: null, error: true })
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, household, countAttempt])

  if (!user) {
    return null
  }

  return (
    <main className="page">
      <header className="page-header home-header">
        <div>
          <div className="home-brand">
            <img
              src={logo}
              alt=""
              className="home-brand-logo"
            />

            <span className="eyebrow">
              Smart Pantry
            </span>
          </div>

          <h1>Home</h1>

          <p className="page-subtitle">
            Welcome, {user.name}
          </p>
        </div>
      </header>

      {household ? (
        <>
          <section className="card active-household-card">
            <h2>Your Pantry</h2>

            <div className="active-household-header">
              
              <div className="active-household-title-row">
                <span className="eyebrow">
                  Active household
                </span>

                 {households.length > 0 && (
                  <button
                    type="button"
                    className="button-text household-change-button"
                    onClick={() => {
                      setShowHouseholdSelector(true)
                    }}
                  >
                    Change ▾
                  </button>
                )}
                </div>
                
                  <h3 className="active-household-name">{household.name}</h3>

                  {household.state && (
                    <p className="helper-text">
                      {household.state}
                    </p>
                  )}

            </div>

            {household.description && (
              <p>{household.description}</p>
            )}

            {showHouseholdSelector && (
              <HouseholdSelectorModal
                households={households}
                activeHouseholdId={household.id}
                onSelect={onSelectHousehold}
                onAddHousehold={onCreateHousehold}
                onClose={() => {
                  setShowHouseholdSelector(false)
                }}
              />
            )}

            <div className="household-divider" />

            <div className="active-inventory">
              <span className="eyebrow">
                Inventory
              </span>
 

              <p className="helper-text">
                {inventoryProductCount === null
                  ? 'Products'
                  : `${inventoryProductCount} ${
                      inventoryProductCount === 1
                        ? 'product'
                        : 'products'
                    }`}
              </p>

              {currentSummary?.error && (
                <div>
                  <p role="alert" className="error-message">Could not load the inventory summary.</p>
                  <button type="button" className="button-secondary" onClick={() => {
                    setInventorySummary(null)
                    setCountAttempt((attempt) => attempt + 1)
                  }}>Retry inventory summary</button>
                </div>
              )}

              <button
                type="button"
                className="button-primary home-section-button"
                onClick={onOpenInventory}
              >
                Open Inventory
              </button>
            </div>
          </section>

          <section className="page-section">

            <div className="product-grid">

              <article className="product-card">
                <span className="eyebrow">
                  Shopping
                </span>

                <h2>Shopping Lists</h2>

                <p>
                  Create and manage products
                  you need to buy.
                </p>

                <div className="product-card-actions">
                  <button
                    type="button"
                    className="button-primary home-section-button"
                    onClick={onOpenShoppingLists}
                  >
                    Open Shopping Lists
                  </button>
                </div>
              </article>

              <article className="product-card">
                <span className="eyebrow">
                  Deals
                </span>

                <h2>Offers</h2>

                <p>
                  Discover current offers from
                  your selected stores.
                </p>

                <div className="product-card-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    disabled
                  >
                    Coming soon
                  </button>
                </div>
              </article>


              <article className="product-card">
                <span className="eyebrow">
                  Inspiration
                </span>

                <h2>Recipes</h2>

                <p>
                  Get recipe ideas based on
                  products available in your pantry.
                </p>

                <div className="product-card-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    disabled
                  >
                    Coming soon
                  </button>
                </div>
              </article>

              <article className="product-card">
                <span className="eyebrow">
                  Account
                </span>

                <h2>Profile</h2>

                <p>
                  Manage your preferences,
                  allergies and account settings.
                </p>

                <div className="product-card-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    disabled
                  >
                    Coming soon
                  </button>
                </div>
              </article>

            </div>
          </section>
        </>
      ) : (
        <section className="empty-state card">
          <h2>No Household</h2>

          <p>
            Create a household to start using
            Inventory and Shopping Lists.
          </p>

          <button
            type="button"
            className="button-primary"
            onClick={onCreateHousehold}
          >
            Create Household
          </button>
        </section>
      )}

      <div className="actions">
        <button
          type="button"
          className="button-secondary"
          disabled={logoutStatus === 'pending'}
          onClick={handleLogout}
        >
          {logoutStatus === 'pending' ? 'Logging out…' : 'Logout'}
        </button>
        {logoutStatus === 'error' && (
          <p role="alert" className="error-message">
            Could not confirm logout. Please try again.
          </p>
        )}
      </div>
    </main>
  )
}

export default HomePage
