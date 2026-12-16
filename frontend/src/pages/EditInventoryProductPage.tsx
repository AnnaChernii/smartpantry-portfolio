import { useState } from 'react'
import { addOrUpdateInventoryProduct } from '../api/inventory'
import { useAuth } from '../context/AuthContext'
import type { InventoryProduct } from '../types'
import { formatUnit } from '../utils/formatUnit'

type EditInventoryProductPageProps = {
  inventoryId: number
  product: InventoryProduct
  onBack: () => void
  onSaved: () => void
}

function EditInventoryProductPage({
  inventoryId,
  product,
  onBack,
  onSaved,
}: EditInventoryProductPageProps) {
  const { token } = useAuth()

  const productData = product.Data
  const inventoryProduct = product.Inventory_Product

  const [amount, setAmount] = useState(
    String(inventoryProduct.amount),
  )

  const [storage, setStorage] = useState(
    inventoryProduct.storage ?? '',
  )

  const [fillLevel, setFillLevel] = useState(
    inventoryProduct.fill_level ?? '',
  )

  const [bestBefore, setBestBefore] = useState(
    inventoryProduct.best_before ?? '',
  )

  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('No access token available')
      return
    }

    const numericAmount = Number(amount)

    if (
      amount.trim() === '' ||
      Number.isNaN(numericAmount) ||
      numericAmount < 0
    ) {
      setError('Please enter a valid quantity')
      return
    }

    setIsSaving(true)

    try {
      await addOrUpdateInventoryProduct(
        token,
        inventoryId,
        {
          id: productData.id,

          Inventory_Product: {
            amount: numericAmount,

            ...(storage
              ? {
                  storage,
                }
              : {}),

            ...(fillLevel
              ? {
                  fill_level: fillLevel,
                }
              : {}),

            ...(bestBefore
              ? {
                  best_before: bestBefore,
                }
              : {}),
          },
        },
      )

      onSaved()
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

        <h1>Edit Inventory Product</h1>
      </header>

      <p className="page-subtitle">
        Update the inventory information for{' '}
        {productData.name}.
      </p>

      <form onSubmit={handleSubmit}>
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
              {formatUnit(productData.unit)}
            </p>
          </div>
        </section>

        <section className="card page-section">
          <h2>Inventory Information</h2>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="edit-amount">
                Quantity *
              </label>

              <input
                id="edit-amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(event) =>
                  setAmount(event.target.value)
                }
                disabled={isSaving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-fill-level">
                Fill level
              </label>

              <select
                id="edit-fill-level"
                value={fillLevel}
                onChange={(event) =>
                  setFillLevel(event.target.value)
                }
                disabled={isSaving}
              >
                <option value="">
                  Not specified
                </option>

                <option value="empty">
                  Empty
                </option>

                <option value="low">
                  Low
                </option>

                <option value="half-full">
                  Half-full
                </option>

                <option value="full">
                  Full
                </option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="edit-best-before">
                Best before
              </label>

              <input
                id="edit-best-before"
                type="date"
                value={bestBefore}
                onChange={(event) =>
                  setBestBefore(event.target.value)
                }
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-storage">
                Storage
              </label>

              <select
                id="edit-storage"
                value={storage}
                onChange={(event) =>
                  setStorage(event.target.value)
                }
                disabled={isSaving}
              >
                <option value="">
                  Not specified
                </option>

                <option value="Fridge">
                  Fridge
                </option>

                <option value="Freezer">
                  Freezer
                </option>

                <option value="Pantry">
                  Pantry
                </option>

                <option value="Vegetable drawer">
                  Vegetable drawer
                </option>

                <option value="Other">
                  Other
                </option>
              </select>
            </div>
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
              ? 'Saving...'
              : 'Save Changes'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default EditInventoryProductPage
