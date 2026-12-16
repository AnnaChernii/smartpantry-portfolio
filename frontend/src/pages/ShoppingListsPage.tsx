import { useEffect, useState } from 'react'

import { getUserShoppingLists } from '../api/user'
import { getShoppingList } from '../api/shoppingList'

import { useAuth } from '../context/AuthContext'

import type {
  ShoppingListSummary,
} from '../types'

type ShoppingListsPageProps = {
  onBack: () => void
  onCreate: () => void
  onOpenList: (
    shoppingListId: number,
  ) => void
}

function ShoppingListsPage({
  onBack,
  onCreate,
  onOpenList,
}: ShoppingListsPageProps) {
  const { token } = useAuth()

  const [
    shoppingLists,
    setShoppingLists,
  ] =
    useState<ShoppingListSummary[]>([])

  const [
    shoppingListInventoryNames,
    setShoppingListInventoryNames,
  ] =
    useState<
      Record<number, string | null>
    >({})

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    if (!token) {
      return
    }

    const accessToken = token

    let cancelled = false

    async function loadShoppingLists() {
      try {
        const data =
          await getUserShoppingLists(
            accessToken,
          )

        if (cancelled) {
          return
        }

        setShoppingLists(data)

        const details =
          await Promise.all(
            data.map(
              async (shoppingList) => {
                const fullList =
                  await getShoppingList(
                    accessToken,
                    shoppingList.id,
                  )

                return {
                  id: shoppingList.id,

                  inventoryName:
                    fullList.inventory
                      ?.name ?? null,
                }
              },
            ),
          )

        if (cancelled) {
          return
        }

        const inventoryNames =
          Object.fromEntries(
            details.map((item) => [
              item.id,
              item.inventoryName,
            ]),
          )

        setShoppingListInventoryNames(
          inventoryNames,
        )

        setError('')
      } catch (error) {
        if (
          !cancelled &&
          error instanceof Error
        ) {
          setError(error.message)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadShoppingLists()

    return () => {
      cancelled = true
    }
  }, [token])

  if (isLoading) {
    return (
      <main className="page">
        <div className="loading-state">
          Loading shopping lists...
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="page-header">
        <button
          type="button"
          className="button-text"
          onClick={onBack}
        >
          ← Back
        </button>

        <h1>Shopping Lists</h1>
      </header>

      {shoppingLists.length > 0 && (
        <div className="inventory-actions">
          <button
            type="button"
            className="button-primary"
            onClick={onCreate}
          >
            + Create Shopping List
          </button>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {shoppingLists.length === 0 ? (
        <section className="empty-state card">
          <h2>No shopping lists yet</h2>

          <p>
            Create your first shopping list
            to start planning your purchases.
          </p>

          <button
            type="button"
            className="button-primary"
            onClick={onCreate}
          >
            Create Shopping List
          </button>
        </section>
      ) : (
        <div className="product-grid">
          {shoppingLists.map(
            (shoppingList) => {
              const inventoryName =
                shoppingListInventoryNames[
                  shoppingList.id
                ]

              return (
                <article
                  key={shoppingList.id}
                  className="product-card"
                >
                  <span className="eyebrow">
                    Shopping List
                  </span>

                  <h2>
                    {shoppingList.name}
                  </h2>

                  <p className="shopping-list-card-inventory">
                    {inventoryName
                      ? `Inventory: ${inventoryName}`
                      : 'Independent list'}
                  </p>

                  <p className="helper-text">
                    {shoppingList.size}{' '}
                    {shoppingList.size === 1
                      ? 'item'
                      : 'items'}
                  </p>

                  <div className="product-card-actions">
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() =>
                        onOpenList(
                          shoppingList.id,
                        )
                      }
                    >
                      Open List →
                    </button>
                  </div>
                </article>
              )
            },
          )}
        </div>
      )}
    </main>
  )
}

export default ShoppingListsPage
