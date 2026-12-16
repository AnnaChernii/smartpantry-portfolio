import { useState } from 'react'

import {
  createShoppingList,
} from '../api/shoppingList'

import {
  createInventoryShoppingList,
} from '../api/inventory'

import { useAuth } from '../context/AuthContext'

type CreateShoppingListPageProps = {
  inventoryId?: number
  householdName?: string

  onBack: () => void

  onCreated: (
    shoppingListId: number,
  ) => void
}

type ShoppingListMode =
  | 'independent'
  | 'inventory'

function CreateShoppingListPage({
  inventoryId,
  householdName,
  onBack,
  onCreated,
}: CreateShoppingListPageProps) {
  const { token } = useAuth()

  const [name, setName] =
    useState('')

  const [description, setDescription] =
    useState('')

  const [mode, setMode] =
    useState<ShoppingListMode>(
      'independent',
    )

  const [error, setError] =
    useState('')

  const [isSaving, setIsSaving] =
    useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    setError('')

    if (!token) {
      setError(
        'No access token available',
      )
      return
    }

    if (!name.trim()) {
      setError(
        'Shopping list name is required',
      )
      return
    }

    if (
      mode === 'inventory' &&
      !inventoryId
    ) {
      setError(
        'No inventory is available',
      )
      return
    }

    setIsSaving(true)

    try {
      const listData = {
        name: name.trim(),

        ...(description.trim()
          ? {
              description:
                description.trim(),
            }
          : {}),
      }

      const created =
        mode === 'inventory' &&
        inventoryId
          ? await createInventoryShoppingList(
              token,
              inventoryId,
              listData,
            )
          : await createShoppingList(
              token,
              listData,
            )

      onCreated(created.id)
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <button
          type="button"
          className="button-text"
          onClick={onBack}
          disabled={isSaving}
        >
          ← Back
        </button>

        <h1>Create Shopping List</h1>
      </header>

      <p className="page-subtitle">
        Create a list for your shopping needs.
      </p>

      <form onSubmit={handleSubmit}>
        <section className="card">
          <div className="form-group">
            <label htmlFor="shopping-list-name">
              List name *
            </label>

            <input
              id="shopping-list-name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(
                  event.target.value,
                )
              }
              placeholder="e.g. Weekend Shopping"
              disabled={isSaving}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="shopping-list-description">
              Description
            </label>

            <textarea
              id="shopping-list-description"
              value={description}
              onChange={(event) =>
                setDescription(
                  event.target.value,
                )
              }
              placeholder="Optional"
              disabled={isSaving}
            />
          </div>
        </section>

        <section className="card page-section">
          <h2>List type</h2>

          <div className="shopping-list-mode-options">
            <label className="shopping-list-mode-card">
              <input
                type="radio"
                name="shopping-list-mode"
                value="independent"
                checked={
                  mode === 'independent'
                }
                onChange={() =>
                  setMode('independent')
                }
                disabled={isSaving}
              />

              <span>
                <strong>
                  Independent shopping list
                </strong>

                <small>
                  Manage this list separately
                  from your household inventory.
                </small>
              </span>
            </label>

            {inventoryId && (
              <label className="shopping-list-mode-card">
                <input
                  type="radio"
                  name="shopping-list-mode"
                  value="inventory"
                  checked={
                    mode === 'inventory'
                  }
                  onChange={() =>
                    setMode('inventory')
                  }
                  disabled={isSaving}
                />

                <span>
                  <strong>
                    Link to Inventory
                  </strong>

                  <small>
                    {householdName
                      ? `Active household: ${householdName}`
                      : 'Use the active household inventory'}
                  </small>
                </span>
              </label>
            )}
          </div>

          {mode === 'inventory' && (
            <p className="helper-text">
              Products that are empty or running
              low can automatically be added to
              this shopping list.
            </p>
          )}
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
            onClick={onBack}
            disabled={isSaving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="button-primary"
            disabled={isSaving}
          >
            {isSaving
              ? 'Creating...'
              : 'Create Shopping List'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default CreateShoppingListPage
