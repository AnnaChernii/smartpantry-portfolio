import {
  useEffect,
  useState,
} from 'react'

import { getInventory } from '../api/inventory'
import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

import type {
  InventoryProduct,
} from '../types'

type SearchInventoryShoppingProductPageProps = {
  inventoryId: number

  onBack: () => void

  onSelectProduct: (
    product: InventoryProduct,
  ) => void
}

function SearchInventoryShoppingProductPage({
  inventoryId,
  onBack,
  onSelectProduct,
}: SearchInventoryShoppingProductPageProps) {
  const { token } = useAuth()

  const [products, setProducts] =
    useState<InventoryProduct[]>([])

  const [search, setSearch] =
    useState('')

  const [error, setError] =
    useState('')

  const [isLoading, setIsLoading] =
    useState(true)

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    getInventory(
      token,
      inventoryId,
    )
      .then((inventory) => {
        if (!cancelled) {
          setProducts(
            inventory.products,
          )

          setError('')
        }
      })
      .catch((error) => {
        if (
          !cancelled &&
          error instanceof Error
        ) {
          setError(error.message)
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
  }, [token, inventoryId])

  const filteredProducts =
    products
      .filter((product) => {
        const query =
          search.trim().toLowerCase()

        if (!query) {
          return true
        }

        const productData =
          product.Data

        return (
          productData.name
            .toLowerCase()
            .includes(query) ||
          (
            productData.producer ??
            ''
          )
            .toLowerCase()
            .includes(query) ||
          productData.kind
            .toLowerCase()
            .includes(query)
        )
      })
      .slice(0, 20)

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
          Loading inventory products...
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

        <div>
          <span className="eyebrow">
            Add Item
          </span>

          <h1>Add from Inventory</h1>
        </div>
      </header>

      <p className="page-subtitle">
        Select a product from your current
        household inventory.
      </p>

      <section className="card">
        <div className="form-group">
          <label htmlFor="inventory-product-search">
            Search inventory products
          </label>

          <div className="search-row">
            <input
              id="inventory-product-search"
              type="text"
              placeholder="Search product name"
              value={search}
              onChange={(event) => {
                setSearch(
                  event.target.value,
                )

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
                }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="product-search-results">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(
              (product) => {
                const productData =
                  product.Data

                const inventoryProduct =
                  product.Inventory_Product

                return (
                  <button
                    key={productData.id}
                    type="button"
                    className="product-search-card"
                    onClick={() =>
                      onSelectProduct(
                        product,
                      )
                    }
                  >
                    <span className="product-search-info">
                      <strong>
                        {productData.name}
                      </strong>

                      {productData.producer && (
                        <span>
                          {
                            productData.producer
                          }
                        </span>
                      )}

                      <span>
                        In Inventory:{' '}
                        {
                          inventoryProduct.amount
                        }{' '}
                        {formatUnit(
                          productData.unit,
                        )}
                      </span>

                      {inventoryProduct.fill_level && (
                        <span>
                          Fill level:{' '}
                          {
                            inventoryProduct.fill_level
                          }
                        </span>
                      )}

                      {inventoryProduct.best_before && (
                        <span>
                          Best before:{' '}
                          {
                            inventoryProduct.best_before
                          }
                        </span>
                      )}
                    </span>

                    <span
                      className="product-search-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </button>
                )
              },
            )
          ) : (
            <div className="empty-state compact">
              <p>
                No inventory products found.
              </p>
            </div>
          )}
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
        >
          Cancel
        </button>
      </div>
    </main>
  )
}

export default SearchInventoryShoppingProductPage
