import { useEffect, useMemo, useState } from 'react'
import {
  getInventory,
  removeInventoryProduct,
  updateInventoryWarnings,
} from '../api/inventory'
import { useAuth } from '../context/AuthContext'
import type {
  Inventory,
  InventoryProduct,
} from '../types'
import { formatUnit } from '../utils/formatUnit'

type InventoryPageProps = {
  inventoryId: number
  onBack: () => void
  onAddProduct: () => void
  onViewProduct: (
    product: InventoryProduct,
  ) => void
}

type SortOption =
  | 'name-asc'
  | 'name-desc'
  | 'best-before'
  | 'fill-level'

type CategoryFilter =
  | 'Dairy'
  | 'Fruit'
  | 'Vegetables'
  | 'Meat'
  | 'Bakery'
  | 'Drinks'
  | 'Other'

type FillLevelFilter =
  | 'empty'
  | 'low'
  | 'half-full'
  | 'full'

type ExpirationFilter =
  | 'expired'
  | 'expiring-soon'
  | 'not-expired'
  | 'no-date'

type ProductPropertyFilter =
  | 'vegan'
  | 'vegetarian'
  | 'alcohol'

type StorageFilter =
  | 'Fridge'
  | 'Freezer'
  | 'Pantry'
  | 'Vegetable drawer'
  | 'Other'

  type WarningFilter =
  | 'has-warning'

type ProductStatus =
  | 'expired'
  | 'almost-empty'
  | 'normal'

const categories: CategoryFilter[] = [
  'Dairy',
  'Fruit',
  'Vegetables',
  'Meat',
  'Bakery',
  'Drinks',
  'Other',
]


const fillLevels: {
  value: FillLevelFilter
  label: string
}[] = [
  {
    value: 'empty',
    label: 'Empty',
  },
  {
    value: 'low',
    label: 'Low',
  },
  {
    value: 'half-full',
    label: 'Half-full',
  },
  {
    value: 'full',
    label: 'Full',
  },
]

const expirationOptions: {
  value: ExpirationFilter
  label: string
}[] = [
  {
    value: 'expired',
    label: 'Expired',
  },
  {
    value: 'expiring-soon',
    label: 'Expiring soon',
  },
  {
    value: 'not-expired',
    label: 'Not expired',
  },
  {
    value: 'no-date',
    label: 'No date',
  },
]

const productProperties: {
  value: ProductPropertyFilter
  label: string
}[] = [
  {
    value: 'vegan',
    label: 'Vegan',
  },
  {
    value: 'vegetarian',
    label: 'Vegetarian',
  },
  {
    value: 'alcohol',
    label: 'Contains Alcohol',
  },
]

const storageOptions: StorageFilter[] = [
  'Fridge',
  'Freezer',
  'Pantry',
  'Vegetable drawer',
  'Other',
]

const fillLevelOrder: Record<
  string,
  number
> = {
  empty: 0,
  low: 1,
  'half-full': 2,
  full: 3,
}

function normalizeFillLevel(
  fillLevel: string,
): string {
  if (fillLevel === 'leer') {
    return 'empty'
  }

  if (fillLevel === 'niedrig') {
    return 'low'
  }

  if (fillLevel === 'halb voll') {
    return 'half-full'
  }

  if (fillLevel === 'voll') {
    return 'full'
  }

  return fillLevel
}

function getFillLevelLabel(
  fillLevel: string,
): string {
  const normalized =
    normalizeFillLevel(fillLevel)

  const labels: Record<string, string> = {
    empty: 'Empty',
    low: 'Low',
    'half-full': 'Half-full',
    full: 'Full',
  }

  return labels[normalized] ?? normalized
}

function normalizeCategory(
  kind: string,
): CategoryFilter {
  const categoryMap: Record<
    string,
    CategoryFilter
  > = {
    Milch: 'Dairy',
    Getränk: 'Drinks',
    Getränke: 'Drinks',
    Süßwaren: 'Other',

    Dairy: 'Dairy',
    Fruit: 'Fruit',
    Vegetables: 'Vegetables',
    Meat: 'Meat',
    Bakery: 'Bakery',
    Drinks: 'Drinks',
    Other: 'Other',
  }

  return categoryMap[kind] ?? 'Other'
}

function getProductStatus(
  product: InventoryProduct,
): ProductStatus {
  const inventoryProduct =
    product.Inventory_Product

  if (inventoryProduct.best_before) {
    const bestBefore = new Date(
      `${inventoryProduct.best_before}T00:00:00`,
    )

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (bestBefore < today) {
      return 'expired'
    }
  }

  const fillLevel =
    inventoryProduct.fill_level
      ? normalizeFillLevel(
          inventoryProduct.fill_level,
        )
      : null

  if (
    inventoryProduct.amount === 0 ||
    fillLevel === 'empty' ||
    fillLevel === 'low'
  ) {
    return 'almost-empty'
  }

  return 'normal'
}

function getExpirationState(
  bestBefore: string | null,
): ExpirationFilter {
  if (!bestBefore) {
    return 'no-date'
  }

  const date = new Date(
    `${bestBefore}T00:00:00`,
  )

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (date < today) {
    return 'expired'
  }

  const expiringSoonDate =
    new Date(today)

  expiringSoonDate.setDate(
    expiringSoonDate.getDate() + 7,
  )

  if (date <= expiringSoonDate) {
    return 'expiring-soon'
  }

  return 'not-expired'
}

function toggleFilter<T>(
  value: T,
  selected: T[],
): T[] {
  if (selected.includes(value)) {
    return selected.filter(
      (item) => item !== value,
    )
  }

  return [...selected, value]
}

function InventoryPage({
  inventoryId,
  onBack,
  onAddProduct,
  onViewProduct,
}: InventoryPageProps) {
  const { token } = useAuth()

  const [inventory, setInventory] =
    useState<Inventory | null>(null)

  const [search, setSearch] =
    useState('')

  const [sortOption, setSortOption] =
    useState<SortOption>('name-asc')

  const [
    draftSortOption,
    setDraftSortOption,
  ] =
    useState<SortOption>('name-asc')

  const [showSort, setShowSort] =
    useState(false)

  const [showFilter, setShowFilter] =
    useState(false)

  const [
    categoryFilters,
    setCategoryFilters,
  ] =
    useState<CategoryFilter[]>([])

  const [
    fillLevelFilters,
    setFillLevelFilters,
  ] =
    useState<FillLevelFilter[]>([])

  const [
    expirationFilters,
    setExpirationFilters,
  ] =
    useState<ExpirationFilter[]>([])

  const [
    productPropertyFilters,
    setProductPropertyFilters,
  ] =
    useState<ProductPropertyFilter[]>([])

  const [
    storageFilters,
    setStorageFilters,
  ] =
    useState<StorageFilter[]>([])

  const [
    draftCategoryFilters,
    setDraftCategoryFilters,
  ] =
    useState<CategoryFilter[]>([])

  const [
    draftFillLevelFilters,
    setDraftFillLevelFilters,
  ] =
    useState<FillLevelFilter[]>([])

  const [
    draftExpirationFilters,
    setDraftExpirationFilters,
  ] =
    useState<ExpirationFilter[]>([])

  const [
    draftProductPropertyFilters,
    setDraftProductPropertyFilters,
  ] =
    useState<ProductPropertyFilter[]>([])

  const [
    draftStorageFilters,
    setDraftStorageFilters,
  ] =
    useState<StorageFilter[]>([])

  const [
    warningFilters,
    setWarningFilters,
  ] =
    useState<WarningFilter[]>([])

  const [
    draftWarningFilters,
    setDraftWarningFilters,
  ] =
    useState<WarningFilter[]>([])
      
  const [
    productToRemove,
    setProductToRemove,
  ] =
    useState<InventoryProduct | null>(
      null,
    )

  const [error, setError] =
    useState('')

  const [loadAttempt, setLoadAttempt] = useState(0)

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(true)

  const [
    isRemoving,
    setIsRemoving,
  ] =
    useState(false)

  const [
    isUpdatingWarnings,
    setIsUpdatingWarnings,
  ] =
    useState(false)

  const [
    warningUpdateMessage,
    setWarningUpdateMessage,
  ] =
    useState('')

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    getInventory(token, inventoryId)
      .then((data) => {
        if (!cancelled) {
          setInventory(data)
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
  }, [token, inventoryId, loadAttempt])

  function handleRetryLoad() {
    setError('')
    setIsLoading(true)
    setLoadAttempt((attempt) => attempt + 1)
  }

  async function refreshInventory() {
    if (!token) {
      return
    }

    const data = await getInventory(
      token,
      inventoryId,
    )

    setInventory(data)
  }

  async function handleUpdateWarnings() {
    if (!token) {
      setError(
        'No access token available',
      )
      return
    }

    setIsUpdatingWarnings(true)
    setError('')
    setWarningUpdateMessage('')

    try {
      const result =
        await updateInventoryWarnings(
          token,
          inventoryId,
        )

      await refreshInventory()

      if (result.new === 0) {
        setWarningUpdateMessage(
          'No new food warnings found.',
        )
      } else if (result.new === 1) {
        setWarningUpdateMessage(
          '1 new food warning found.',
        )
      } else {
        setWarningUpdateMessage(
          `${result.new} new food warnings found.`,
        )
      }
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsUpdatingWarnings(false)
    }
  }

  const activeFilterCount =
    categoryFilters.length +
    fillLevelFilters.length +
    expirationFilters.length +
    productPropertyFilters.length +
    storageFilters.length +
    warningFilters.length

  const hasCustomSort =
    sortOption !== 'name-asc'

  const hasActiveViewSettings =
    activeFilterCount > 0 ||
    hasCustomSort

  const displayedProducts =
    useMemo(() => {
      if (!inventory) {
        return []
      }

      const query =
        search.trim().toLowerCase()

      let result =
        inventory.products.filter(
          (product) => {
            const productData =
              product.Data

            if (!query) {
              return true
            }

            return (
              productData.name
                .toLowerCase()
                .includes(query) ||
              productData.kind
                .toLowerCase()
                .includes(query) ||
              (
                productData.producer ??
                ''
              )
                .toLowerCase()
                .includes(query)
            )
          },
        )

      if (
        categoryFilters.length > 0
      ) {
        result = result.filter(
          (product) =>
            categoryFilters.includes(
              normalizeCategory(
                product.Data.kind,
              ),
            ),
        )
      }

      if (
        fillLevelFilters.length > 0
      ) {
        result = result.filter(
          (product) => {
            const fillLevel =
              product
                .Inventory_Product
                .fill_level

            if (!fillLevel) {
              return false
            }

            const normalized =
              normalizeFillLevel(
                fillLevel,
              )

            return fillLevelFilters.includes(
              normalized as FillLevelFilter,
            )
          },
        )
      }

      if (
        expirationFilters.length > 0
      ) {
        result = result.filter(
          (product) => {
            const expirationState =
              getExpirationState(
                product
                  .Inventory_Product
                  .best_before,
              )

            return expirationFilters.includes(
              expirationState,
            )
          },
        )
      }

      if (
        productPropertyFilters.length >
        0
      ) {
        result = result.filter(
          (product) =>
            productPropertyFilters.every(
              (property) => {
                if (
                  property === 'vegan'
                ) {
                  return product.Data
                    .vegan
                }

                if (
                  property ===
                  'vegetarian'
                ) {
                  return product.Data
                    .vegetarian
                }

                if (
                  property === 'alcohol'
                ) {
                  return product.Data
                    .alcohol
                }

                return true
              },
            ),
        )
      }

      if (
        storageFilters.length > 0
      ) {
        result = result.filter(
          (product) => {
            const storage =
              product
                .Inventory_Product
                .storage

            if (!storage) {
              return false
            }

            return storageFilters.includes(
              storage as StorageFilter,
            )
          },
        )
      }

      if (
        warningFilters.includes(
          'has-warning',
        )
      ) {
        result = result.filter(
          (product) =>
            product.Warnings.length > 0,
        )
      }

      result = [...result].sort(
        (a, b) => {
          if (
            sortOption === 'name-asc'
          ) {
            return a.Data.name.localeCompare(
              b.Data.name,
            )
          }

          if (
            sortOption ===
            'name-desc'
          ) {
            return b.Data.name.localeCompare(
              a.Data.name,
            )
          }

          if (
            sortOption ===
            'best-before'
          ) {
            const dateA =
              a.Inventory_Product
                .best_before ??
              '9999-12-31'

            const dateB =
              b.Inventory_Product
                .best_before ??
              '9999-12-31'

            return dateA.localeCompare(
              dateB,
            )
          }

          if (
            sortOption ===
            'fill-level'
          ) {
            const levelA =
              normalizeFillLevel(
                a.Inventory_Product
                  .fill_level ?? '',
              )

            const levelB =
              normalizeFillLevel(
                b.Inventory_Product
                  .fill_level ?? '',
              )

            return (
              (fillLevelOrder[
                levelA
              ] ?? 4) -
              (fillLevelOrder[
                levelB
              ] ?? 4)
            )
          }

          return 0
        },
      )

      return result
    }, [
      inventory,
      search,
      sortOption,
      categoryFilters,
      fillLevelFilters,
      expirationFilters,
      productPropertyFilters,
      storageFilters,
      warningFilters,
    ])

  function openFilter() {
    setDraftCategoryFilters(
      categoryFilters,
    )
    setDraftWarningFilters(
      warningFilters,
    )

    setDraftFillLevelFilters(
      fillLevelFilters,
    )

    setDraftExpirationFilters(
      expirationFilters,
    )

    setDraftProductPropertyFilters(
      productPropertyFilters,
    )

    setDraftStorageFilters(
      storageFilters,
    )

    setShowFilter(true)
  }

  function resetDraftFilters() {
    setDraftCategoryFilters([])
    setDraftFillLevelFilters([])
    setDraftExpirationFilters([])
    setDraftProductPropertyFilters(
      [],
    )
    setDraftStorageFilters([])
    setDraftWarningFilters([])
  }

  function applyFilters() {
    setCategoryFilters(
      draftCategoryFilters,
    )

    setWarningFilters(
      draftWarningFilters,
    )

    setFillLevelFilters(
      draftFillLevelFilters,
    )

    setExpirationFilters(
      draftExpirationFilters,
    )

    setProductPropertyFilters(
      draftProductPropertyFilters,
    )

    setStorageFilters(
      draftStorageFilters,
    )

    setShowFilter(false)
  }

  function openSort() {
    setDraftSortOption(sortOption)
    setShowSort(true)
  }

  function applySort() {
    setSortOption(draftSortOption)
    setShowSort(false)
  }

  function getSortLabel(
    option: SortOption,
  ): string {
    if (option === 'name-desc') {
      return 'Name Z–A'
    }

    if (option === 'best-before') {
      return 'Expiration date'
    }

    if (option === 'fill-level') {
      return 'Fill level'
    }

    return 'Name A–Z'
  }

  function resetViewSettings() {
    setCategoryFilters([])
    setFillLevelFilters([])
    setExpirationFilters([])
    setProductPropertyFilters([])
    setStorageFilters([])
    setWarningFilters([])

    setSortOption('name-asc')
    setDraftSortOption('name-asc')
  }

  async function handleRemoveProduct() {
    if (
      !token ||
      !productToRemove
    ) {
      return
    }

    setIsRemoving(true)
    setError('')

    try {
      await removeInventoryProduct(
        token,
        inventoryId,
        productToRemove.Data.id,
      )

      setProductToRemove(null)

      await refreshInventory()
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
    } finally {
      setIsRemoving(false)
    }
  }

  if (!token) {
    return (
      <main className="page">
        <p className="error-message">Please log in to continue.</p>
      </main>
    )
  }

  if (isLoading || !inventory) {
    return (
      <main className="page">
        <header className="page-header">
          <button type="button" className="button-text" onClick={onBack}>
            ← Back
          </button>
          <h1>Inventory</h1>
        </header>

        {isLoading ? (
          <div className="loading-state" role="status">
            Loading inventory...
          </div>
        ) : (
          <section className="empty-state card">
            <h2>Could not load inventory</h2>
            <p role="alert" className="error-message">
              Please try again. If the problem continues, return to Home and try later.
            </p>
            {error && <p>{error}</p>}
            <button
              type="button"
              className="button-primary"
              onClick={handleRetryLoad}
            >
              Retry
            </button>
          </section>
        )}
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
          <h1>Inventory</h1>
        </div>
      </header>

      <div className="inventory-top-row">
        <p className="inventory-meta">
          Last updated by:{' '}
          {inventory.lastUpdateBy}
        </p>

        <div className="warning-update-area">
          <button
            type="button"
            className="button-secondary"
            onClick={handleUpdateWarnings}
            disabled={isUpdatingWarnings}
          >
            {isUpdatingWarnings
              ? 'Updating...'
              : '↻ Update Warnings'}
          </button>

          {warningUpdateMessage && (
            <p className="warning-update-message">
              {warningUpdateMessage}
            </p>
          )}
        </div>

      </div>

      <section className="inventory-toolbar">
        <div className="search-row">
          <input
            type="text"
            placeholder="Search products"
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value,
              )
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

        <button
          type="button"
          className={
            activeFilterCount > 0
              ? 'toolbar-button active'
              : 'toolbar-button'
          }
          onClick={openFilter}
        >
          Filter
          {activeFilterCount > 0
            ? ` (${activeFilterCount})`
            : ''}
        </button>

        <button
          type="button"
          className="toolbar-button"
          onClick={openSort}
        >
          Sort
        </button>
      </section>

      {hasActiveViewSettings && (
        <div className="active-view-settings">
          <div className="active-filters-area">
            {activeFilterCount > 0 && (
              <>
                <span className="active-settings-label">
                  Filters:
                </span>

                <div className="active-filter-list">
                  {categoryFilters.map(
                    (category) => (
                      <span
                        key={category}
                        className="active-filter-chip"
                      >
                        {category}
                      </span>
                    ),
                  )}

                  {fillLevelFilters.map(
                    (fillLevel) => (
                      <span
                        key={fillLevel}
                        className="active-filter-chip"
                      >
                        {getFillLevelLabel(
                          fillLevel,
                        )}
                      </span>
                    ),
                  )}

                  {expirationFilters.map(
                    (expiration) => (
                      <span
                        key={expiration}
                        className="active-filter-chip"
                      >
                        {expiration === 'expired'
                          ? 'Expired'
                          : expiration ===
                              'expiring-soon'
                            ? 'Expiring soon'
                            : expiration ===
                                'not-expired'
                              ? 'Not expired'
                              : 'No date'}
                      </span>
                    ),
                  )}

                  {productPropertyFilters.map(
                    (property) => (
                      <span
                        key={property}
                        className="active-filter-chip"
                      >
                        {property === 'vegan'
                          ? 'Vegan'
                          : property ===
                              'vegetarian'
                            ? 'Vegetarian'
                            : 'Contains Alcohol'}
                      </span>
                    ),
                  )}

                  {storageFilters.map(
                    (storage) => (
                      <span
                        key={storage}
                        className="active-filter-chip"
                      >
                        {storage}
                      </span>
                    ),
                  )}

                  {warningFilters.includes(
                    'has-warning',
                  ) && (
                    <span className="active-filter-chip">
                      Has food warning
                    </span>
                  )}
                </div>
              </>
            )}

            {hasCustomSort && (
              <div className="active-sort-info">
                <span className="active-settings-label">
                  Sort by:
                </span>

                <span className="active-sort-chip">
                  {getSortLabel(sortOption)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="button-text reset-view-button"
            onClick={resetViewSettings}
          >
            Reset all
          </button>
        </div>
      )}

      {(displayedProducts.length > 0 || (!search && activeFilterCount > 0)) && (
        <div className="inventory-actions">
          <button
            type="button"
            className="button-primary"
            onClick={onAddProduct}
          >
            + Add Product
          </button>
        </div>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {displayedProducts.length === 0 ? (
        search ? (
          <section className="empty-state card">
            <h2>No product found</h2>

            <p>
              This item is currently not
              in your inventory.
            </p>

            <p>
              Add an existing product or create a new one manually.
            </p>

            <button
              type="button"
              className="button-primary"
              onClick={onAddProduct}
            >
              Add Product
            </button>
          </section>
        ) : activeFilterCount > 0 ? (
          <section className="empty-state card">
            <h2>
              No matching products
            </h2>

            <p>
              No products match the
              selected filters.
            </p>

            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setCategoryFilters([])
                setFillLevelFilters([])
                setExpirationFilters([])
                setProductPropertyFilters(
                  [],
                )
                setStorageFilters([])
                setWarningFilters([])
              }}
            >
              Clear Filters
            </button>
          </section>
        ) : (
          <section className="empty-state card">
            <h2>
              No products in inventory
            </h2>

            <p>
            Add an existing product or create your first product manually.
            </p>

            <button
              type="button"
              className="button-primary"
              onClick={onAddProduct}
            >
              Add Product
            </button>
          </section>
        )
      ) : (
        <section className="product-grid">
          {displayedProducts.map(
            (product) => {
              const productData =
                product.Data

              const inventoryProduct =
                product.Inventory_Product

              const status =
                getProductStatus(
                  product,
                )

              const hasWarnings =
                product.Warnings.length >
                0

              const hasNewWarning =
                product.Warnings.some(
                  (warning) =>
                    warning.new,
                )

              return (
                <article
                  key={productData.id}
                  className="product-card"
                >
                  <div className="product-card-header">
                    <div>
                      <h2>
                        {productData.name}
                      </h2>

                      <span className="eyebrow">
                        {normalizeCategory(
                          productData.kind,
                        )}
                      </span>
                    </div>

                    {/* Show status only for products that need attention */} 
                    {status !== 'normal' && (
                      <span
                        className={
                          status === 'expired'
                            ? 'status status-expired'
                            : 'status status-low'
                        }
                      >
                        {status === 'expired'
                          ? 'Expired'
                          : 'Almost empty'}
                      </span>
                    )}
                  </div>

                  {hasWarnings && (
                    <div className="warning-badge">
                      ⚠ Related warning
                      {hasNewWarning
                        ? ' · NEW'
                        : ''}
                    </div>
                  )}

                  <div className="product-card-details">
                    <p>
                      <strong>
                        Amount:
                      </strong>{' '}
                      {
                        inventoryProduct.amount
                      }{' '}
                      {formatUnit(productData.unit)}
                    </p>

                    {inventoryProduct.fill_level && (
                      <p>
                        <strong>
                          Fill level:
                        </strong>{' '}
                        {getFillLevelLabel(
                          inventoryProduct.fill_level,
                        )}
                      </p>
                    )}

                    {inventoryProduct.best_before && (
                      <p>
                        <strong>
                          Best before:
                        </strong>{' '}
                        {
                          inventoryProduct.best_before
                        }
                      </p>
                    )}

                    {inventoryProduct.storage && (
                      <p>
                        <strong>
                          Storage:
                        </strong>{' '}
                        {
                          inventoryProduct.storage
                        }
                      </p>
                    )}
                  </div>

                  <div className="product-card-actions">
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() =>
                        onViewProduct(
                          product,
                        )
                      }
                    >
                      View Details
                    </button>

                    <button
                      type="button"
                      className="button-danger-outline"
                      onClick={() =>
                        setProductToRemove(
                          product,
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
        </section>
      )}

      {showFilter && (
        <div className="modal-overlay bottom-sheet-overlay">
          <section className="bottom-sheet">
            <div className="sheet-handle" />

            <header className="sheet-header">
              <button
                type="button"
                className="button-text"
                onClick={() =>
                  setShowFilter(false)
                }
              >
                Back
              </button>

              <h2>Filter</h2>

              <span />
            </header>

            <div className="sheet-content">
              <fieldset className="filter-group">
                <legend>
                  Category
                </legend>

                <div className="filter-options">
                  {categories.map(
                    (category) => (
                      <label
                        key={category}
                        className="checkbox-row"
                      >
                        <input
                          type="checkbox"
                          checked={draftCategoryFilters.includes(
                            category,
                          )}
                          onChange={() =>
                            setDraftCategoryFilters(
                              toggleFilter(
                                category,
                                draftCategoryFilters,
                              ),
                            )
                          }
                        />

                        {category}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>
                  Fill level
                </legend>

                <div className="filter-options">
                  {fillLevels.map(
                    ({
                      value,
                      label,
                    }) => (
                      <label
                        key={value}
                        className="checkbox-row"
                      >
                        <input
                          type="checkbox"
                          checked={draftFillLevelFilters.includes(
                            value,
                          )}
                          onChange={() =>
                            setDraftFillLevelFilters(
                              toggleFilter(
                                value,
                                draftFillLevelFilters,
                              ),
                            )
                          }
                        />

                        {label}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>
                  Expiration
                </legend>

                <div className="filter-options">
                  {expirationOptions.map(
                    ({
                      value,
                      label,
                    }) => (
                      <label
                        key={value}
                        className="checkbox-row"
                      >
                        <input
                          type="checkbox"
                          checked={draftExpirationFilters.includes(
                            value,
                          )}
                          onChange={() =>
                            setDraftExpirationFilters(
                              toggleFilter(
                                value,
                                draftExpirationFilters,
                              ),
                            )
                          }
                        />

                        {label}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>
                  Food warnings
                </legend>

                <div className="filter-options">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={draftWarningFilters.includes(
                        'has-warning',
                      )}
                      onChange={() =>
                        setDraftWarningFilters(
                          toggleFilter(
                            'has-warning',
                            draftWarningFilters,
                          ),
                        )
                      }
                    />

                    Has food warning
                  </label>
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>
                  Product properties
                </legend>

                <div className="filter-options">
                  {productProperties.map(
                    ({
                      value,
                      label,
                    }) => (
                      <label
                        key={value}
                        className="checkbox-row"
                      >
                        <input
                          type="checkbox"
                          checked={draftProductPropertyFilters.includes(
                            value,
                          )}
                          onChange={() =>
                            setDraftProductPropertyFilters(
                              toggleFilter(
                                value,
                                draftProductPropertyFilters,
                              ),
                            )
                          }
                        />

                        {label}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>
                  Storage
                </legend>

                <div className="filter-options">
                  {storageOptions.map(
                    (storage) => (
                      <label
                        key={storage}
                        className="checkbox-row"
                      >
                        <input
                          type="checkbox"
                          checked={draftStorageFilters.includes(
                            storage,
                          )}
                          onChange={() =>
                            setDraftStorageFilters(
                              toggleFilter(
                                storage,
                                draftStorageFilters,
                              ),
                            )
                          }
                        />

                        {storage}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>
            </div>

            <footer className="sheet-footer">
              <button
                type="button"
                className="button-secondary"
                onClick={
                  resetDraftFilters
                }
              >
                Reset
              </button>

              <button
                type="button"
                className="button-primary"
                onClick={applyFilters}
              >
                Apply
              </button>
            </footer>
          </section>
        </div>
      )}

      {showSort && (
        <div className="modal-overlay bottom-sheet-overlay">
          <section className="bottom-sheet sort-sheet">
            <div className="sheet-handle" />

            <header className="sheet-header">
              <button
                type="button"
                className="button-text"
                onClick={() =>
                  setShowSort(false)
                }
              >
                Back
              </button>

              <h2>Sort by</h2>

              <span />
            </header>

            <div className="sheet-content">
              <label className="radio-row">
                <input
                  type="radio"
                  name="sort"
                  checked={
                    draftSortOption ===
                    'name-asc'
                  }
                  onChange={() =>
                    setDraftSortOption(
                      'name-asc',
                    )
                  }
                />

                Name A–Z
              </label>

              <label className="radio-row">
                <input
                  type="radio"
                  name="sort"
                  checked={
                    draftSortOption ===
                    'name-desc'
                  }
                  onChange={() =>
                    setDraftSortOption(
                      'name-desc',
                    )
                  }
                />

                Name Z–A
              </label>

              <label className="radio-row">
                <input
                  type="radio"
                  name="sort"
                  checked={
                    draftSortOption ===
                    'best-before'
                  }
                  onChange={() =>
                    setDraftSortOption(
                      'best-before',
                    )
                  }
                />

                Expiration date
              </label>

              <label className="radio-row">
                <input
                  type="radio"
                  name="sort"
                  checked={
                    draftSortOption ===
                    'fill-level'
                  }
                  onChange={() =>
                    setDraftSortOption(
                      'fill-level',
                    )
                  }
                />

                Fill level
              </label>
            </div>

            <footer className="sheet-footer">
              <button
                type="button"
                className="button-secondary"
                onClick={() =>
                  setDraftSortOption(
                    'name-asc',
                  )
                }
              >
                Reset
              </button>

              <button
                type="button"
                className="button-primary"
                onClick={applySort}
              >
                Apply
              </button>
            </footer>
          </section>
        </div>
      )}

      {productToRemove && (
        <div className="modal-overlay">
          <section className="confirm-dialog">
            <h2>
              Remove from Inventory?
            </h2>

            <p>
              <strong>
                {
                  productToRemove
                    .Data.name
                }
              </strong>
            </p>

            <p>
              Are you sure you want to
              remove this product from
              the inventory?
            </p>

            <p className="helper-text">
              The product itself will
              remain in the general
              product database.
            </p>

            <div className="actions">
              <button
                type="button"
                className="button-secondary"
                disabled={isRemoving}
                onClick={() =>
                  setProductToRemove(
                    null,
                  )
                }
              >
                Cancel
              </button>

              <button
                type="button"
                className="button-danger"
                disabled={isRemoving}
                onClick={
                  handleRemoveProduct
                }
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

export default InventoryPage
