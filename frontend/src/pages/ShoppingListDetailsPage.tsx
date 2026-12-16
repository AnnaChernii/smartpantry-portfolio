import {
  useEffect,
  useState,
  useRef,
} from 'react'

import {
  deleteShoppingList,
  getShoppingList,
  removeShoppingListProduct,
  updateShoppingListProduct,
} from '../api/shoppingList'

import {
  applyShoppingListToInventory,
} from '../api/inventory'

import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

import type {
  ShoppingList,
  ShoppingListProduct,
} from '../types'

type ShoppingListDetailsPageProps = {
  shoppingListId: number

  successMessage?: string
  onClearSuccessMessage?: () => void

  onBack: () => void
  onAddItem: () => void
  onDeleted: () => void
}

function ShoppingListDetailsPage({
  shoppingListId,
  successMessage = '',
  onClearSuccessMessage,
  onBack,
  onAddItem,
  onDeleted,
}: ShoppingListDetailsPageProps) {
  const { token } = useAuth()
  const mutationInFlight = useRef(false)
  const loadVersion = useRef(0)
  const [isMutating, setIsMutating] = useState(false)

  const [shoppingList, setShoppingList] =
    useState<ShoppingList | null>(null)

  const [search, setSearch] =
    useState('')

  const [error, setError] =
    useState('')

  const [isLoading, setIsLoading] =
    useState(true)

  const [
    showDeleteConfirmation,
    setShowDeleteConfirmation,
  ] = useState(false)

  const [
    showFinishConfirmation,
    setShowFinishConfirmation,
  ] = useState(false)

  const [
    isFinishingShopping,
    setIsFinishingShopping,
  ] = useState(false)

  const [
    finishMessage,
    setFinishMessage,
  ] = useState('')

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false
    const requestVersion = ++loadVersion.current

    getShoppingList(
      token,
      shoppingListId,
    )
      .then((data) => {
        if (!cancelled && requestVersion === loadVersion.current) {
          setShoppingList(data)
        }
      })
      .catch((error) => {
        if (
          !cancelled && requestVersion === loadVersion.current &&
          error instanceof Error
        ) {
          setError(error.message)
        }
      })
      .finally(() => {
        if (!cancelled && requestVersion === loadVersion.current) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, shoppingListId])

  useEffect(() => {
    if (!successMessage) {
      return
    }

    const timeout = window.setTimeout(
      () => {
        onClearSuccessMessage?.()
      },
      3000,
    )

    return () => {
      window.clearTimeout(timeout)
    }
  }, [
    successMessage,
    onClearSuccessMessage,
  ])

  async function refreshShoppingList() {
    if (!token) {
      return
    }

    const requestVersion = ++loadVersion.current
    const data = await getShoppingList(
      token,
      shoppingListId,
    )

    if (requestVersion === loadVersion.current) setShoppingList(data)
  }

  async function updateItem(
    item: ShoppingListProduct,
    updates: {
      bought?: boolean
      amount?: number
    },
  ) {
    if (!token || mutationInFlight.current) {
      return
    }

    const nextBought =
      updates.bought ??
      item.Shopping_List_Product.bought

    const nextAmount =
      updates.amount ??
      Number(
        item.Shopping_List_Product.amount,
      )

    if (
      Number.isNaN(nextAmount) ||
      nextAmount <= 0
    ) {
      return
    }

    setError('')
    setFinishMessage('')
    mutationInFlight.current = true
    setIsMutating(true)

    try {
      await updateShoppingListProduct(
        token,
        shoppingListId,
        {
          id: item.Data.id,

          Shopping_List_Product: {
            bought: nextBought,
            amount: nextAmount,
          },
        },
      )

      await refreshShoppingList()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      mutationInFlight.current = false
      setIsMutating(false)
    }
  }

  async function handleRemoveProduct(
    productId: number,
  ) {
    if (!token || mutationInFlight.current) {
      return
    }

    setError('')
    setFinishMessage('')
    mutationInFlight.current = true
    setIsMutating(true)

    try {
      await removeShoppingListProduct(
        token,
        shoppingListId,
        productId,
      )

      await refreshShoppingList()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      mutationInFlight.current = false
      setIsMutating(false)
    }
  }

  async function handleDeleteList() {
    if (!token || mutationInFlight.current) {
      return
    }

    setError('')
    mutationInFlight.current = true
    setIsMutating(true)

    try {
      await deleteShoppingList(
        token,
        shoppingListId,
      )

      onDeleted()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      mutationInFlight.current = false
      setIsMutating(false)
    }
  }

  async function handleFinishShopping() {
    if (
      !token ||
      mutationInFlight.current ||
      !shoppingList?.inventory
    ) {
      return
    }

    setError('')
    setFinishMessage('')
    setIsFinishingShopping(true)
    mutationInFlight.current = true
    setIsMutating(true)

    try {
      await applyShoppingListToInventory(
        token,
        shoppingList.inventory.id,
        shoppingListId,
      )

      setShowFinishConfirmation(false)

      setFinishMessage(
        'Shopping completed. Inventory updated.',
      )

      await refreshShoppingList()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsFinishingShopping(false)
      mutationInFlight.current = false
      setIsMutating(false)
    }
  }

  if (!token) {
    return (
      <main className="page">
        <p className="error-message">Please log in to continue.</p>
      </main>
    )
  }

  if (isLoading) {
    return (
      <main className="page">
        <div className="loading-state">
          Loading shopping list...
        </div>
      </main>
    )
  }

  if (!shoppingList) {
    return (
      <main className="page">
        <p className="error-message">
          {error || 'Shopping list not found'}
        </p>

        <button
          type="button"
          className="button-secondary"
          onClick={onBack}
          disabled={isMutating}
        >
          Back
        </button>
      </main>
    )
  }

  const boughtCount =
    shoppingList.products.filter(
      (item) =>
        item.Shopping_List_Product.bought,
    ).length

  const searchQuery =
    search.trim().toLowerCase()

  const filteredProducts =
    shoppingList.products.filter(
      (item) => {
        if (!searchQuery) {
          return true
        }

        return (
          item.Data.name
            .toLowerCase()
            .includes(searchQuery) ||
          (
            item.Data.producer ??
            ''
          )
            .toLowerCase()
            .includes(searchQuery) ||
          item.Data.kind
            .toLowerCase()
            .includes(searchQuery)
        )
      },
    )

  return (
    <main className="page">
      <header className="page-header">
        <button
          type="button"
          className="button-text"
          onClick={onBack}
          disabled={isMutating}
        >
          ← Back
        </button>

        <div>
          <span className="eyebrow">
            Shopping Lists
          </span>

          <h1>{shoppingList.name}</h1>
        </div>
      </header>

      {shoppingList.description && (
        <p className="page-subtitle">
          {shoppingList.description}
        </p>
      )}

      {shoppingList.inventory && (
        <p className="shopping-list-inventory">
          <span>Linked to Inventory:</span>{' '}
          {shoppingList.inventory.name}
        </p>
      )}

      {successMessage && (
        <p className="success-message">
          {successMessage}
        </p>
      )}

      {finishMessage && (
        <p className="success-message">
          {finishMessage}
        </p>
      )}

      <section className="shopping-list-toolbar">
        <div className="search-row">
          <input
            type="text"
            placeholder="Search items"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          {search && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() =>
                setSearch('')
              }
            >
              ×
            </button>
          )}
        </div>
      </section>

      {shoppingList.products.length > 0 && (
        <div className="inventory-actions">
          <button
            type="button"
            className="button-primary"
            onClick={onAddItem}
            disabled={isMutating}
          >
            + Add Item
          </button>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {shoppingList.products.length === 0 ? (
        <section className="empty-state card">
          <h2>
            Your shopping list is empty
          </h2>

          <p>
            Add your first item to start
            planning your shopping.
          </p>

          <button
            type="button"
            className="button-primary"
            onClick={onAddItem}
          >
            Add Item
          </button>
        </section>
      ) : filteredProducts.length === 0 ? (
        <section className="empty-state card">
          <h2>No items found</h2>

          <p>
            No items in this list match
            your search.
          </p>

          <button
            type="button"
            className="button-secondary"
            onClick={() =>
              setSearch('')
            }
          >
            Clear Search
          </button>
        </section>
      ) : (
        <div className="product-grid">
          {filteredProducts.map(
            (item) => {
              const amount = Number(
                item
                  .Shopping_List_Product
                  .amount,
              )

              const isBought =
                item
                  .Shopping_List_Product
                  .bought

              return (
                <article
                  key={item.Data.id}
                  className={
                    isBought
                      ? 'product-card shopping-item-bought'
                      : 'product-card'
                  }
                >
                  <div className="product-card-header">
                    <div>
                      <h2>
                        {item.Data.name}
                      </h2>

                      {item.Data.producer && (
                        <p className="helper-text">
                          {
                            item.Data
                              .producer
                          }
                        </p>
                      )}
                    </div>

                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        disabled={isMutating}
                        checked={isBought}
                        onChange={(event) =>
                          updateItem(
                            item,
                            {
                              bought:
                                event
                                  .target
                                  .checked,
                            },
                          )
                        }
                      />

                      Bought
                    </label>
                  </div>

                  {item.Warnings.length > 0 && (
                    <details className="shopping-item-warnings">
                      <summary>
                        ⚠ Related warning{item.Warnings.some((warning) => warning.new) ? ' · NEW' : ''}
                      </summary>
                      {item.Warnings.map((warning) => (
                        <section key={warning.Data.id} className="page-section">
                          <h3>{warning.Data.title}</h3>
                          <p>{warning.Data.text}</p>
                          {warning.Data.best_before && <p>Best before: {warning.Data.best_before}</p>}
                          {warning.Data.packaging && <p>Packaging: {warning.Data.packaging}</p>}
                          <p>Federal states: {warning.Data.states.length ? warning.Data.states.join(', ') : 'Nationwide'}</p>
                          {/^https?:\/\//i.test(warning.Data.link) && (
                            <a href={warning.Data.link} target="_blank" rel="noopener noreferrer">View official warning ↗</a>
                          )}
                        </section>
                      ))}
                    </details>
                  )}

                  <div className="shopping-quantity">
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() =>
                        updateItem(
                          item,
                          {
                            amount:
                              amount - 1,
                          },
                        )
                      }
                      disabled={
                        isMutating || amount <= 1
                      }
                    >
                      −
                    </button>

                    <strong>
                      {amount}{' '}
                      {formatUnit(
                        item.Data.unit,
                      )}
                    </strong>

                    <button
                      type="button"
                      className="button-secondary"
                      disabled={isMutating}
                      onClick={() =>
                        updateItem(
                          item,
                          {
                            amount:
                              amount + 1,
                          },
                        )
                      }
                    >
                      +
                    </button>
                  </div>

                  <div className="product-card-actions">
                    <button
                      type="button"
                      className="button-danger-outline"
                      disabled={isMutating}
                      onClick={() =>
                        handleRemoveProduct(
                          item.Data.id,
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                </article>
              )
            },
          )}
        </div>
      )}

      {shoppingList.inventory &&
        shoppingList.products.length > 0 && (
          <section className="card page-section">
            <span className="eyebrow">
              Shopping progress
            </span>

            <h2>
              {boughtCount} of{' '}
              {shoppingList.products.length}{' '}
              bought
            </h2>

            <p className="helper-text">
              Finish shopping to transfer
              purchased products to the linked
              inventory.
            </p>

            <button
              type="button"
              className="button-primary"
              onClick={() =>
                setShowFinishConfirmation(
                  true,
                )
              }
              disabled={
                isMutating || boughtCount === 0
              }
            >
              Finish Shopping
            </button>
          </section>
        )}

      <div className="actions">
        <button
          type="button"
          className="button-danger-outline"
          disabled={isMutating}
          onClick={() =>
            setShowDeleteConfirmation(true)
          }
        >
          Delete Shopping List
        </button>
      </div>

      {showFinishConfirmation && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!isFinishingShopping) {
              setShowFinishConfirmation(
                false,
              )
            }
          }}
        >
          <section
            className="confirm-dialog"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <h2>Finish Shopping?</h2>

            <p>
              {boughtCount}{' '}
              {boughtCount === 1
                ? 'product is'
                : 'products are'}{' '}
              marked as bought.
            </p>

            <p>
              Purchased products will be
              transferred to the linked
              Inventory:{' '}
              <strong>
                {
                  shoppingList
                    .inventory?.name
                }
              </strong>
              .
            </p>

            <p className="helper-text">
              The shopping list itself will
              remain available.
            </p>

            <div className="actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() =>
                  setShowFinishConfirmation(
                    false,
                  )
                }
                disabled={
                  isFinishingShopping
                }
              >
                Cancel
              </button>

              <button
                type="button"
                className="button-primary"
                onClick={
                  handleFinishShopping
                }
                disabled={
                  isFinishingShopping
                }
              >
                {isFinishingShopping
                  ? 'Updating Inventory...'
                  : 'Finish Shopping'}
              </button>
            </div>
          </section>
        </div>
      )}

      {showDeleteConfirmation && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!mutationInFlight.current) setShowDeleteConfirmation(false)
          }}
        >
          <section
            className="confirm-dialog"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <h2>
              Delete Shopping List?
            </h2>

            <p>
              Are you sure you want to
              delete “{shoppingList.name}”
              and all its items?
            </p>

            <div className="actions">
              <button
                type="button"
                className="button-secondary"
                disabled={isMutating}
                onClick={() =>
                  setShowDeleteConfirmation(
                    false,
                  )
                }
              >
                Cancel
              </button>

              <button
                type="button"
                className="button-danger"
                onClick={handleDeleteList}
                disabled={isMutating}
              >
                Delete Shopping List
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default ShoppingListDetailsPage
