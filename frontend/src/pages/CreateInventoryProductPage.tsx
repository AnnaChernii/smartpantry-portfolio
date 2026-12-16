import { useState } from 'react'

import { 
  createProduct,
  getProducts,
 } from '../api/product'
import {
  addOrUpdateInventoryProduct,
} from '../api/inventory'

import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

type CreateInventoryProductPageProps = {
  inventoryId: number
  onBack: () => void
  onCreated: () => void
}

function CreateInventoryProductPage({
  inventoryId,
  onBack,
  onCreated,
}: CreateInventoryProductPageProps) {
  const { token } = useAuth()

  const [name, setName] =
    useState('')

  const [kind, setKind] =
    useState('Other')

  const [producer, setProducer] =
    useState('')

  const [gtin, setGtin] =
    useState('')

  const [unit, setUnit] =
    useState('Stück')

  const [vegetarian, setVegetarian] =
    useState(false)

  const [vegan, setVegan] =
    useState(false)

  const [alcohol, setAlcohol] =
    useState(false)

  const [welfareTier, setWelfareTier] =
    useState('')

  const [amount, setAmount] =
    useState('1')

  const [defaultAmount, setDefaultAmount] =
    useState('')

  const [storage, setStorage] =
    useState('')

  const [fillLevel, setFillLevel] =
    useState('')

  const [bestBefore, setBestBefore] =
    useState('')

  const [error, setError] =
    useState('')

  const [isSaving, setIsSaving] =
    useState(false)

  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!token) {
      setError(
        'No access token available',
      )
      return
    }

    if (!name.trim()) {
      setError(
        'Product name is required',
      )
      return
    }

    const numericAmount =
      Number(amount)

    const numericDefaultAmount =
      defaultAmount.trim()
        ? Number(defaultAmount)
        : undefined

    if (
      amount.trim() === '' ||
      Number.isNaN(numericAmount) ||
      numericAmount < 0
    ) {
      setError(
        'Please enter a valid quantity',
      )
      return
    }

    if (
      numericDefaultAmount !== undefined &&
      (
        Number.isNaN(
          numericDefaultAmount,
        ) ||
        numericDefaultAmount < 1
      )
    ) {
      setError(
        'Please enter a valid default quantity',
      )
      return
    }

    try {
      const products =
        await getProducts(token)
      const normalizedName =
        name.trim().toLowerCase()
      const existingProduct =
        products.find(
          (product) =>
            product.Data.name
              .trim()
              .toLowerCase() ===
            normalizedName,
        )
      if (existingProduct) {
        setError(
          'This product already exists. Please use Search Existing Product instead.',
        )
        return
      }
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      }
      return
    }

    setError('')
    setIsSaving(true)

    try {
      const created =
        await createProduct(
          token,
          {
            name: name.trim(),
            kind,
            unit,

            alcohol,
            vegetarian,
            vegan,

            ...(producer.trim()
              ? {
                  producer:
                    producer.trim(),
                }
              : {}),

            ...(gtin.trim()
              ? {
                  GTIN:
                    gtin.trim(),
                }
              : {}),

            ...(welfareTier
              ? {
                  welfare_tier:
                    Number(
                      welfareTier,
                    ),
                }
              : {}),
          },
        )

      await addOrUpdateInventoryProduct(
        token,
        inventoryId,
        {
          id: created.id,

          Inventory_Product: {
            amount: numericAmount,

            ...(numericDefaultAmount !==
            undefined
              ? {
                  default_amount:
                    numericDefaultAmount,
                }
              : {}),

            ...(storage
              ? {
                  storage,
                }
              : {}),

            ...(fillLevel
              ? {
                  fill_level:
                    fillLevel,
                }
              : {}),

            ...(bestBefore
              ? {
                  best_before:
                    bestBefore,
                }
              : {}),
          },
        },
      )

      onCreated()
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

        <div>
          <span className="eyebrow">
            Inventory
          </span>

          <h1>Create Product</h1>
        </div>
      </header>

      <p className="page-subtitle">
        Create a new product and add it
        directly to this inventory.
      </p>

      <form onSubmit={handleSubmit}>
        <section className="card">
          <h2>Product Information</h2>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="inventory-product-name">
                Product name *
              </label>

              <input
                id="inventory-product-name"
                type="text"
                value={name}
                onChange={(event) =>
                  setName(
                    event.target.value,
                  )
                }
                disabled={isSaving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="inventory-product-category">
                Category *
              </label>

              <select
                id="inventory-product-category"
                value={kind}
                onChange={(event) =>
                  setKind(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              >
                <option value="Dairy">
                  Dairy
                </option>

                <option value="Fruit">
                  Fruit
                </option>

                <option value="Vegetables">
                  Vegetables
                </option>

                <option value="Meat">
                  Meat
                </option>

                <option value="Bakery">
                  Bakery
                </option>

                <option value="Drinks">
                  Drinks
                </option>

                <option value="Other">
                  Other
                </option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="inventory-product-producer">
                Producer
              </label>

              <input
                id="inventory-product-producer"
                type="text"
                value={producer}
                onChange={(event) =>
                  setProducer(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="inventory-product-gtin">
                GTIN
              </label>

              <input
                id="inventory-product-gtin"
                type="text"
                value={gtin}
                onChange={(event) =>
                  setGtin(
                    event.target.value,
                  )
                }
                maxLength={14}
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="inventory-product-unit">
                Unit *
              </label>

              <select
                id="inventory-product-unit"
                value={unit}
                onChange={(event) =>
                  setUnit(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              >
                <option value="Stück">
                  Piece (pcs)
                </option>

                <option value="kg">
                  Kilogram (kg)
                </option>

                <option value="g">
                  Gram (g)
                </option>

                <option value="Liter">
                  Liter (L)
                </option>

                <option value="ml">
                  Milliliter (ml)
                </option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="inventory-product-welfare">
                Animal welfare
              </label>

              <select
                id="inventory-product-welfare"
                value={welfareTier}
                onChange={(event) =>
                  setWelfareTier(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              >
                <option value="">
                  Not specified
                </option>

                <option value="1">
                  Tier 1
                </option>

                <option value="2">
                  Tier 2
                </option>

                <option value="3">
                  Tier 3
                </option>

                <option value="4">
                  Tier 4
                </option>

                <option value="5">
                  Bio
                </option>
              </select>
            </div>
          </div>

          <div className="filter-options page-section">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={vegetarian}
                onChange={(event) =>
                  setVegetarian(
                    event.target.checked,
                  )
                }
                disabled={isSaving}
              />

              Vegetarian
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={vegan}
                onChange={(event) =>
                  setVegan(
                    event.target.checked,
                  )
                }
                disabled={isSaving}
              />

              Vegan
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={alcohol}
                onChange={(event) =>
                  setAlcohol(
                    event.target.checked,
                  )
                }
                disabled={isSaving}
              />

              Contains alcohol
            </label>
          </div>
        </section>

        <section className="card page-section">
          <h2>Inventory Information</h2>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="inventory-amount">
                Quantity *
              </label>

              <input
                id="inventory-amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(event) =>
                  setAmount(
                    event.target.value,
                  )
                }
                disabled={isSaving}
                required
              />

              <span className="helper-text">
                Unit: {formatUnit(unit)}
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="inventory-default-amount">
                Default shopping quantity
              </label>

              <input
                id="inventory-default-amount"
                type="number"
                min="1"
                step="any"
                value={defaultAmount}
                onChange={(event) =>
                  setDefaultAmount(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              />

              <span className="helper-text">
                Used when this product is
                automatically added to a
                shopping list.
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="inventory-fill-level">
                Fill level
              </label>

              <select
                id="inventory-fill-level"
                value={fillLevel}
                onChange={(event) =>
                  setFillLevel(
                    event.target.value,
                  )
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
              <label htmlFor="inventory-best-before">
                Best before
              </label>

              <input
                id="inventory-best-before"
                type="date"
                value={bestBefore}
                onChange={(event) =>
                  setBestBefore(
                    event.target.value,
                  )
                }
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="inventory-storage">
                Storage
              </label>

              <select
                id="inventory-storage"
                value={storage}
                onChange={(event) =>
                  setStorage(
                    event.target.value,
                  )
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
              ? 'Creating...'
              : 'Create and Add to Inventory'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default CreateInventoryProductPage
