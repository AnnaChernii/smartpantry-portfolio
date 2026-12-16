import {
  useEffect,
  useState,
} from 'react'

import { getProducts } from '../api/product'
import { getShoppingList } from '../api/shoppingList'
import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

import type {
  ProductWithWarnings,
  ShoppingList,
} from '../types'

type SearchShoppingProductPageProps = {
  shoppingListId: number
  onBack: () => void

  onSelectProduct: (
    product: ProductWithWarnings,
    isAlreadyInList: boolean,
  ) => void
}

function SearchShoppingProductPage({
  shoppingListId,
  onBack,
  onSelectProduct,
}: SearchShoppingProductPageProps) {
  const { token } = useAuth()

  const [products, setProducts] =
    useState<ProductWithWarnings[]>([])

  const [shoppingList, setShoppingList] =
    useState<ShoppingList | null>(null)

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

    Promise.all([
      getProducts(token),
      getShoppingList(
        token,
        shoppingListId,
      ),
    ])
      .then(
        ([
          productData,
          shoppingListData,
        ]) => {
          if (!cancelled) {
            setProducts(productData)
            setShoppingList(
              shoppingListData,
            )
            setError('')
          }
        },
      )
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
  }, [token, shoppingListId])

  const filteredProducts =
    products
      .filter((product) => {
        const query =
          search.trim().toLowerCase()

        if (!query) {
          return false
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
      .slice(0, 10)

  function isProductAlreadyInList(
    productId: number,
  ) {
    return (
      shoppingList?.products.some(
        (item) =>
          item.Data.id === productId,
      ) ?? false
    )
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
          Loading products...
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

          <h1>
            Search Existing Product
          </h1>
        </div>
      </header>

      <p className="page-subtitle">
        Search the product database and
        select a product to add to your
        shopping list.
      </p>

      <section className="card">
        <div className="form-group">
          <label htmlFor="shopping-product-search">
            Search product
          </label>

          <div className="search-row">
            <input
              id="shopping-product-search"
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

        {search && (
          <div className="product-search-results">
            {filteredProducts.length > 0 ? (
              filteredProducts.map(
                (product) => {
                  const productData =
                    product.Data

                  const hasWarnings =
                    product.Warnings.length >
                    0

                  const hasNewWarning =
                    product.Warnings.some(
                      (warning) =>
                        warning.new,
                    )

                  const alreadyInList =
                    isProductAlreadyInList(
                      productData.id,
                    )

                  return (
                    <button
                      key={productData.id}
                      type="button"
                      className="product-search-card"
                      onClick={() =>
                        onSelectProduct(
                          product,
                          alreadyInList,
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
                              productData
                                .producer
                            }
                          </span>
                        )}

                        <span>
                          {productData.kind}
                          {' · '}
                          {formatUnit(
                            productData.unit,
                          )}
                        </span>

                        {alreadyInList && (
                          <span className="status status-normal">
                            Already in list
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
                        →
                      </span>
                    </button>
                  )
                },
              )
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

export default SearchShoppingProductPage
