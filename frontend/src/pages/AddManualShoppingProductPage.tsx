import { useState } from 'react'

import { createProduct } from '../api/product'
import {
  updateShoppingListProduct,
} from '../api/shoppingList'

import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

type AddManualShoppingProductPageProps = {
  shoppingListId: number
  onBack: () => void
  onAdded: () => void
}

function AddManualShoppingProductPage({
  shoppingListId,
  onBack,
  onAdded,
}: AddManualShoppingProductPageProps) {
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
    useState(1)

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

    if (!kind.trim()) {
      setError(
        'Category is required',
      )
      return
    }

    if (!unit.trim()) {
      setError(
        'Unit is required',
      )
      return
    }

    if (amount <= 0) {
      setError(
        'Please enter a valid quantity',
      )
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
                  GTIN: gtin.trim(),
                }
              : {}),

            ...(welfareTier
              ? {
                  welfare_tier:
                    Number(welfareTier),
                }
              : {}),
          },
        )

      await updateShoppingListProduct(
        token,
        shoppingListId,
        {
          id: created.id,

          Shopping_List_Product: {
            bought: false,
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
            Add Item
          </span>

          <h1>Create Product</h1>
        </div>
      </header>

      <p className="page-subtitle">
        Create a new product and add it
        directly to this shopping list.
      </p>

      <form onSubmit={handleSubmit}>
        <section className="card">
          <h2>Product Information</h2>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="manual-product-name">
                Product name *
              </label>

              <input
                id="manual-product-name"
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
              <label htmlFor="manual-category">
                Category *
              </label>

              <select
                id="manual-category"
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
              <label htmlFor="manual-producer">
                Producer
              </label>

              <input
                id="manual-producer"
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
              <label htmlFor="manual-gtin">
                GTIN
              </label>

              <input
                id="manual-gtin"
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
              <label htmlFor="manual-unit">
                Unit *
              </label>

              <select
                id="manual-unit"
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
              <label htmlFor="manual-welfare-tier">
                Animal welfare
              </label>

              <select
                id="manual-welfare-tier"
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
                  amount <= 1
                }
              >
                −
              </button>

              <strong>
                {amount}{' '}
                {formatUnit(unit)}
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
                disabled={isSaving}
              >
                +
              </button>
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
              : 'Create and Add'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default AddManualShoppingProductPage
