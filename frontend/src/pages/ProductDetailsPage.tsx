import { useState } from 'react'
import { removeInventoryProduct } from '../api/inventory'
import { useAuth } from '../context/AuthContext'
import type { InventoryProduct } from '../types'
import { formatUnit } from '../utils/formatUnit'

type ProductDetailsPageProps = {
  product: InventoryProduct
  inventoryId: number
  onBack: () => void
  onEdit: () => void
  onAddToShoppingList: () => void
  onProductRemoved: () => void
}

function ProductDetailsPage({
  product,
  inventoryId,
  onBack,
  onEdit,
  onAddToShoppingList,
  onProductRemoved,
}: ProductDetailsPageProps) {
  const { token } = useAuth()

  const [showRemoveConfirmation, setShowRemoveConfirmation] =
    useState(false)

  const [error, setError] = useState('')
  const [isRemoving, setIsRemoving] = useState(false)

  const productData = product.Data
  const inventoryProduct = product.Inventory_Product

  const hasWarnings = product.Warnings.length > 0
  const hasNewWarning = product.Warnings.some(
    (warning) => warning.new,
  )

  async function handleRemove() {
    if (!token) {
      setError('No access token available')
      return
    }

    setIsRemoving(true)
    setError('')

    try {
      await removeInventoryProduct(
        token,
        inventoryId,
        productData.id,
      )

      onProductRemoved()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsRemoving(false)
    }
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

        <h1>Product Details</h1>
      </header>

      <section className="card">
        <div className="product-card-header">
          <div>
            <span className="eyebrow">
              {productData.kind}
            </span>

            <h2>{productData.name}</h2>
          </div>

          {hasWarnings && (
            <span className="status status-expired">
              ⚠ Warning
              {hasNewWarning ? ' · NEW' : ''}
            </span>
          )}
        </div>

        {productData.producer && (
          <p>
            <strong>Producer:</strong>{' '}
            {productData.producer}
          </p>
        )}

        {productData.GTIN && (
          <p>
            <strong>GTIN:</strong>{' '}
            {productData.GTIN}
          </p>
        )}
      </section>

      <section className="card page-section">
        <h2>Inventory Information</h2>

        <div className="product-card-details">
          <p>
            <strong>Amount:</strong>{' '}
            {inventoryProduct.amount}{' '}
            {formatUnit(productData.unit)}
          </p>

          {inventoryProduct.fill_level && (
            <p>
              <strong>Fill level:</strong>{' '}
              {inventoryProduct.fill_level}
            </p>
          )}

          {inventoryProduct.best_before && (
            <p>
              <strong>Best before:</strong>{' '}
              {inventoryProduct.best_before}
            </p>
          )}

          {inventoryProduct.storage && (
            <p>
              <strong>Storage:</strong>{' '}
              {inventoryProduct.storage}
            </p>
          )}
        </div>
      </section>

      <section className="card page-section">
        <h2>Product Information</h2>

        <div className="product-card-details">
          <p>
            <strong>Vegetarian:</strong>{' '}
            {productData.vegetarian ? 'Yes' : 'No'}
          </p>

          <p>
            <strong>Vegan:</strong>{' '}
            {productData.vegan ? 'Yes' : 'No'}
          </p>

          <p>
            <strong>Alcohol:</strong>{' '}
            {productData.alcohol ? 'Yes' : 'No'}
          </p>

          {productData.welfare_tier !== null && (
            <p>
              <strong>Welfare tier:</strong>{' '}
              {productData.welfare_tier}
            </p>
          )}
        </div>
      </section>

      {hasWarnings && (
        <section className="card page-section">
          <h2>Related Food Warnings</h2>

          <div className="warning-list">
                      {product.Warnings.map((warning) => (
            <article
              key={warning.Data.id}
              className="product-card"
            >
              <div className="product-card-header">
                <h3>{warning.Data.title}</h3>

                {warning.new && (
                  <span className="status status-expired">
                    NEW
                  </span>
                )}
              </div>

              {warning.Data.text && (
                <p>
                  <strong>Reason for warning:</strong>{' '}
                  {warning.Data.text}
                </p>
              )}

              {warning.Data.best_before && (
                <p>
                  <strong>Best before:</strong>{' '}
                  {warning.Data.best_before}
                </p>
              )}

              {warning.Data.packaging && (
                <p>
                  <strong>Packaging:</strong>{' '}
                  {warning.Data.packaging}
                </p>
              )}

              <p>
                <strong>Federal states:</strong>{' '}
                {warning.Data.states.length === 0
                  ? 'Nationwide'
                  : warning.Data.states.join(', ')}
              </p>

              <a
                href={warning.Data.link}
                target="_blank"
                rel="noreferrer"
                className="official-warning-link"
              >
                View official warning ↗
              </a>
            </article>
          ))}
          </div>


        </section>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      <div className="actions">
        <button
          type="button"
          className="button-secondary"
          onClick={onEdit}
        >
          Edit
        </button>

        <button
          type="button"
          className="button-secondary"
          onClick={onAddToShoppingList}
        >
          Add to Shopping List
        </button>

        <button
          type="button"
          className="button-danger-outline"
          onClick={() => {
            setShowRemoveConfirmation(true)
          }}
        >
          Remove from Inventory
        </button>
      </div>

      {showRemoveConfirmation && (
        <div className="modal-overlay">
          <section className="confirm-dialog">
            <h2>Remove from Inventory?</h2>

            <p>
              <strong>{productData.name}</strong>
            </p>

            <p>
              Are you sure you want to remove this product
              from the inventory?
            </p>

            <p className="helper-text">
              The product itself will remain in the general
              product database.
            </p>

            <div className="actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  setShowRemoveConfirmation(false)
                }}
                disabled={isRemoving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="button-danger"
                onClick={handleRemove}
                disabled={isRemoving}
              >
                {isRemoving
                  ? 'Removing...'
                  : 'Remove'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default ProductDetailsPage
