import { useEffect, useState } from 'react'
import { getProducts } from '../api/product'
import { 
  addOrUpdateInventoryProduct, 
  getInventory, 
} from '../api/inventory'

import { useAuth } from '../context/AuthContext'
import type { ProductWithWarnings } from '../types'
import { formatUnit } from '../utils/formatUnit'

type AddProductPageProps = {
  inventoryId: number
  onBack: () => void
  onProductAdded: () => void
}

function AddProductPage({
  inventoryId,
  onBack,
  onProductAdded,
}: AddProductPageProps) {
  const { token } = useAuth()

  const [products, setProducts] =
    useState<ProductWithWarnings[]>([])

  const [search, setSearch] = useState('')

  const [selectedProduct, setSelectedProduct] =
    useState<ProductWithWarnings | null>(null)

  const [amount, setAmount] = useState('1')
  const [storage, setStorage] = useState('')
  const [fillLevel, setFillLevel] = useState('')
  const [bestBefore, setBestBefore] = useState('')

  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  
  const [inventoryProductIds, setInventoryProductIds] =
  useState<number[]>([])

  useEffect(() => {
    async function loadProducts() {
      if (!token) {
        setError('No access token available')
        setIsLoading(false)
        return
      }

      try {
        const [
          productData,
          inventoryData,
        ] = await Promise.all([
          getProducts(token),
          getInventory(
            token,
            inventoryId,
          ),
        ])

        setProducts(productData)

        setInventoryProductIds(
          inventoryData.products.map(
            (product) =>
              Number(product.Data.id),
          ),
        )

        setError('')
      } catch (error) {
        if (error instanceof Error) {
          setError(error.message)
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadProducts()
  }, [token, inventoryId])

  const filteredProducts = products
    .filter((product) => {
      const query = search
        .trim()
        .toLowerCase()

      if (!query) {
        return false
      }

      const productData = product.Data

      return (
        productData.name
          .toLowerCase()
          .includes(query) ||
        (productData.producer ?? '')
          .toLowerCase()
          .includes(query) ||
        productData.kind
          .toLowerCase()
          .includes(query)
      )
    })
    .slice(0, 10)

  function handleSelectProduct(
    product: ProductWithWarnings,
  ) {
      if (
        inventoryProductIds.includes(
          Number(product.Data.id),
        )
      ) {
        setError(
          'This product is already in your inventory.',
        )
        return
      }

    setSelectedProduct(product)
    setAmount('1')
    setStorage('')
    setFillLevel('')
    setBestBefore('')
    setError('')
  }

  function handleBackToSearch() {
    setSelectedProduct(null)
    setError('')
  }

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('No access token available')
      return
    }

    if (!selectedProduct) {
      setError('Please select a product')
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
          id: selectedProduct.Data.id,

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

      onProductAdded()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <main className="page">
        <div className="loading-state">
          Loading products...
        </div>
      </main>
    )
  }

  /*
   * STEP 1
   * Search Existing Product
   */

  if (!selectedProduct) {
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

          <div>
            <h1>Add Product</h1>

            <p className="header-subtitle">
              Search Existing Product
            </p>
          </div>
        </header>

        <p className="page-subtitle">
          Find an existing product and add it to your inventory.
        </p>

        <section className="card">
          <div className="form-group">
            <label htmlFor="product-search">
              Search product
            </label>

            <div className="search-row">
              <input
                id="product-search"
                type="text"
                placeholder="Search product name"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setError('')
                }}
                autoComplete="off"
              />

              {search && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch('')
                    setError('')
                  }}
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {search && (
            <div className="product-search-results">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const productData = product.Data
                  const alreadyInInventory =
                  inventoryProductIds.includes(
                    Number(productData.id),
                  )
                  const hasWarnings =
                    product.Warnings.length > 0

                  const hasNewWarning =
                    product.Warnings.some(
                      (warning) => warning.new,
                    )

                  return (
                    <button
                      key={productData.id}
                      type="button"
                      className="product-search-card"
                      onClick={() => {
                        if (!alreadyInInventory) {
                          handleSelectProduct(product)
                        }
                      }}
                      disabled={alreadyInInventory}
                    >
                      <span className="product-search-info">
                        <strong>
                          {productData.name}
                        </strong>

                        {productData.producer && (
                          <span>
                            {productData.producer}
                          </span>
                        )}

                        <span>
                          {productData.kind} ·{' '}
                          {formatUnit(productData.unit)}
                        </span>

                        {alreadyInInventory && (
                          <span className="status status-normal">
                            Already in Inventory
                          </span>
                        )}

                        {hasWarnings && (
                          <span className="warning-badge">
                            ⚠ Food warning
                            {hasNewWarning
                              ? ' · NEW'
                              : ''}
                          </span>
                        )}
                      </span>

                      <span
                        className="product-search-arrow"
                        aria-hidden="true"
                      >
                        {alreadyInInventory ? '✓' : '→'}
                      </span>
                    </button>
                  )
                })
              ) : (
                <div className="empty-state compact">
                  <p>
                    No products found.
                  </p>
                </div>
              )}
            </div>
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
          >
            Cancel
          </button>
        </div>
      </main>
    )
  }


  const productData = selectedProduct.Data

  const hasWarnings =
    selectedProduct.Warnings.length > 0

  const hasNewWarning =
    selectedProduct.Warnings.some(
      (warning) => warning.new,
    )

  return (
    <main className="page">
      <header className="page-header">
        <button
          type="button"
          className="button-text"
          onClick={handleBackToSearch}
          disabled={isSaving}
        >
          ← Back
        </button>

        <div>
          <h1>Add Product</h1>

          <p className="header-subtitle">
            Add Existing Product
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit}>
        <section className="card">
          <span className="eyebrow">
            Product Information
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

            {productData.GTIN && (
              <p>
                <strong>GTIN:</strong>{' '}
                {productData.GTIN}
              </p>
            )}

            <p>
              <strong>Vegetarian:</strong>{' '}
              {productData.vegetarian
                ? 'Yes'
                : 'No'}
            </p>

            <p>
              <strong>Vegan:</strong>{' '}
              {productData.vegan
                ? 'Yes'
                : 'No'}
            </p>

            <p>
              <strong>Contains alcohol:</strong>{' '}
              {productData.alcohol
                ? 'Yes'
                : 'No'}
            </p>

            {productData.welfare_tier !== null && (
              <p>
                <strong>
                  Welfare tier:
                </strong>{' '}
                {productData.welfare_tier}
              </p>
            )}
          </div>
        </section>

        {hasWarnings && (
          <section className="card page-section">
            <div className="product-card-header">
              <h2>Food Warning</h2>

              <span className="status status-expired">
                ⚠ Warning
                {hasNewWarning
                  ? ' · NEW'
                  : ''}
              </span>
            </div>

            <p>
              This product currently has food
              warning information.
            </p>

            {selectedProduct.Warnings.map(
              (warning) => (
                <div
                  key={warning.Data.id}
                  className="product-card-details"
                >
                  <p>
                    <strong>
                      {warning.Data.title}
                    </strong>
                  </p>

                  {warning.Data.packaging && (
                    <p>
                      Packaging:{' '}
                      {warning.Data.packaging}
                    </p>
                  )}

                  <a
                    href={warning.Data.link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View official warning
                  </a>
                </div>
              ),
            )}
          </section>
        )}

        <section className="card page-section">
          <h2>Inventory Information</h2>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="amount">
                Quantity *
              </label>

              <input
                id="amount"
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

              <span className="helper-text">
                Unit: {formatUnit(productData.unit)}
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="fill-level">
                Fill level
              </label>

              <select
                id="fill-level"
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
              <label htmlFor="best-before">
                Best before
              </label>

              <input
                id="best-before"
                type="date"
                value={bestBefore}
                onChange={(event) =>
                  setBestBefore(event.target.value)
                }
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="storage">
                Storage
              </label>

              <select
                id="storage"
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
            onClick={handleBackToSearch}
            disabled={isSaving}
          >
            Back to Search
          </button>

          <button
            type="submit"
            className="button-primary"
            disabled={isSaving}
          >
            {isSaving
              ? 'Adding product...'
              : 'Add to Inventory'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default AddProductPage
