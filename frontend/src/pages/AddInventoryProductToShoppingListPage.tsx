import {
  useEffect,
  useState,
} from 'react'

import {
  getShoppingList,
  updateShoppingListProduct,
} from '../api/shoppingList'

import {
  getUserShoppingLists,
} from '../api/user'

import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'
import CreateShoppingListPage from './CreateShoppingListPage'

import type {
  InventoryProduct,
  ShoppingListProduct,
  ShoppingListSummary,
} from '../types'

type AddInventoryProductToShoppingListPageProps = {
  product: InventoryProduct
  inventoryId?: number
  householdName?: string
  onBack: () => void
  onAdded: () => void
}

function AddInventoryProductToShoppingListPage({
  product,
  inventoryId,
  householdName,
  onBack,
  onAdded,
}: AddInventoryProductToShoppingListPageProps) {
  const { token } = useAuth()
  const [showCreateList, setShowCreateList] = useState(false)
  const [createdListId, setCreatedListId] = useState<number | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)

  const [shoppingLists, setShoppingLists] =
    useState<ShoppingListSummary[]>([])

  const [
    selectedShoppingListId,
    setSelectedShoppingListId,
  ] = useState('')

  const [
    existingShoppingItem,
    setExistingShoppingItem,
  ] = useState<ShoppingListProduct | null>(
    null,
  )

  const [amount, setAmount] =
    useState(1)

  const [error, setError] =
    useState('')

  const [isLoading, setIsLoading] =
    useState(true)

  const [isCheckingList, setIsCheckingList] =
    useState(false)

  const [isSaving, setIsSaving] =
    useState(false)

  const productData = product.Data

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    Promise.all([
      getUserShoppingLists(token),
      createdListId === null
        ? Promise.resolve(null)
        : getShoppingList(token, createdListId),
    ])
      .then(([data, createdList]) => {
        if (!cancelled) {
          setShoppingLists(data)
          if (createdList) {
            const existing = createdList.products.find(
              (item) => item.Data.id === productData.id,
            ) ?? null
            setExistingShoppingItem(existing)
            setAmount(existing ? Number(existing.Shopping_List_Product.amount) : 1)
          }
        }
      })
      .catch((error) => {
        if (
          !cancelled &&
          error instanceof Error
        ) {
          setError(createdListId === null
            ? error.message
            : `Shopping list created, but could not be loaded. ${error.message}`)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, createdListId, loadAttempt, productData.id])

  async function handleSelectShoppingList(
    shoppingListId: string,
  ) {
    setCreatedListId(null)
    setSelectedShoppingListId(
      shoppingListId,
    )

    setExistingShoppingItem(null)
    setAmount(1)
    setError('')

    if (!token || !shoppingListId) {
      return
    }

    setIsCheckingList(true)

    try {
      const shoppingList =
        await getShoppingList(
          token,
          Number(shoppingListId),
        )

      const existingItem =
        shoppingList.products.find(
          (item) =>
            item.Data.id ===
            productData.id,
        )

      if (existingItem) {
        setExistingShoppingItem(
          existingItem,
        )

        setAmount(
          Number(
            existingItem
              .Shopping_List_Product
              .amount,
          ),
        )
      }
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsCheckingList(false)
    }
  }

  async function handleAdd() {
    if (!token) {
      setError(
        'No access token available',
      )
      return
    }

    if (!selectedShoppingListId) {
      setError(
        'Please select a shopping list',
      )
      return
    }

    if (
      Number.isNaN(amount) ||
      amount <= 0
    ) {
      setError(
        'Please enter a valid quantity',
      )
      return
    }

    setError('')
    setIsSaving(true)

    try {
      await updateShoppingListProduct(
        token,
        Number(selectedShoppingListId),
        {
          id: productData.id,

          Shopping_List_Product: {
            bought:
              existingShoppingItem
                ?.Shopping_List_Product
                .bought ?? false,

            amount,
          },
        },
      )

      onAdded()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (!token) {
    return (
      <main className="page">
        <p className="error-message">Please log in to continue.</p>
      </main>
    )
  }

  if (showCreateList) {
    return (
      <CreateShoppingListPage
        inventoryId={inventoryId}
        householdName={householdName}
        onBack={() => setShowCreateList(false)}
        onCreated={(id) => {
          setCreatedListId(id)
          setSelectedShoppingListId(String(id))
          setError('')
          setIsLoading(true)
          setShowCreateList(false)
        }}
      />
    )
  }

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
          disabled={isSaving}
        >
          ← Back
        </button>

        <div>
          <span className="eyebrow">
            Inventory
          </span>

          <h1>Add to Shopping List</h1>
        </div>
      </header>

      <section className="card">
        <span className="eyebrow">
          Product
        </span>

        <h2>{productData.name}</h2>

        {productData.producer && (
          <p className="helper-text">
            {productData.producer}
          </p>
        )}

        <div className="product-card-details">
          <p>
            <strong>Category:</strong>{' '}
            {productData.kind}
          </p>

          <p>
            <strong>Unit:</strong>{' '}
            {formatUnit(
              productData.unit,
            )}
          </p>
        </div>
      </section>

      <section className="card page-section">
        <h2>Shopping List</h2>

        {shoppingLists.length === 0 ? (
          <div className="empty-state compact">
            <p>
              You don't have any shopping
              lists yet.
            </p>
            {createdListId === null && (
              <button
                type="button"
                className="button-primary"
                onClick={() => setShowCreateList(true)}
              >
                Create Shopping List
              </button>
            )}
          </div>
        ) : (
          <div className="form-group">
            <label htmlFor="shopping-list-select">
              Choose shopping list *
            </label>

            <select
              id="shopping-list-select"
              value={selectedShoppingListId}
              onChange={(event) =>
                handleSelectShoppingList(
                  event.target.value,
                )
              }
              disabled={
                isSaving ||
                isCheckingList
              }
            >
              <option value="">
                Select shopping list
              </option>

              {shoppingLists.map(
                (shoppingList) => (
                  <option
                    key={shoppingList.id}
                    value={shoppingList.id}
                  >
                    {shoppingList.name}
                  </option>
                ),
              )}
            </select>
          </div>
        )}

        {isCheckingList && (
          <p className="helper-text">
            Checking shopping list...
          </p>
        )}

        {existingShoppingItem && (
          <div className="page-section">
            <span className="status status-normal">
              Already in list
            </span>

            <p className="helper-text">
              This product is already in the
              selected shopping list. Saving
              will update its quantity.
            </p>
          </div>
        )}
      </section>

      {selectedShoppingListId && (
        <section className="card page-section">
          <h2>Shopping Information</h2>

          <div className="form-group">
            <label>
              Quantity to purchase
            </label>

            <div className="shopping-quantity">
              <button
                type="button"
                className="button-secondary"
                onClick={() =>
                  setAmount(
                    (current) =>
                      Math.max(
                        1,
                        current - 1,
                      ),
                  )
                }
                disabled={
                  isSaving ||
                  isCheckingList ||
                  amount <= 1
                }
              >
                −
              </button>

              <strong>
                {amount}{' '}
                {formatUnit(
                  productData.unit,
                )}
              </strong>

              <button
                type="button"
                className="button-secondary"
                onClick={() =>
                  setAmount(
                    (current) =>
                      current + 1,
                  )
                }
                disabled={
                  isSaving ||
                  isCheckingList
                }
              >
                +
              </button>
            </div>
          </div>
        </section>
      )}

      {error && (
        <div role="alert">
          <p className="error-message">{error}</p>
          {createdListId !== null && (
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setError('')
                setIsLoading(true)
                setLoadAttempt((attempt) => attempt + 1)
              }}
            >
              Retry loading list
            </button>
          )}
        </div>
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

        {shoppingLists.length > 0 && (
          <button
            type="button"
            className="button-primary"
            onClick={handleAdd}
            disabled={
              isSaving ||
              isCheckingList ||
              !selectedShoppingListId
            }
          >
            {isSaving
              ? 'Saving...'
              : existingShoppingItem
                ? 'Update Quantity'
                : 'Add to Shopping List'}
          </button>
        )}
      </div>
    </main>
  )
}

export default AddInventoryProductToShoppingListPage
