import { useState } from 'react'

import {
  updateShoppingListProduct,
} from '../api/shoppingList'

import { useAuth } from '../context/AuthContext'
import { formatUnit } from '../utils/formatUnit'

import type {
  ProductWithWarnings,
} from '../types'

type AddShoppingProductPageProps = {
  shoppingListId: number
  product: ProductWithWarnings
  isAlreadyInList: boolean

  onBack: () => void
  onAdded: () => void
}

function AddShoppingProductPage({
  shoppingListId,
  product,
  isAlreadyInList,
  onBack,
  onAdded,
}: AddShoppingProductPageProps) {
  const { token } = useAuth()

  const [amount, setAmount] =
    useState(1)

  const [error, setError] =
    useState('')

  const [isSaving, setIsSaving] =
    useState(false)

  const productData = product.Data

  async function handleAdd() {
    if (!token) {
      setError(
        'No access token available',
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
        shoppingListId,
        {
          id: productData.id,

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

          <h1>
            {isAlreadyInList
              ? 'Update Shopping Item'
              : 'Add Existing Product'}
          </h1>
        </div>
      </header>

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
            {formatUnit(
              productData.unit,
            )}
          </p>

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
            <strong>Alcohol:</strong>{' '}
            {productData.alcohol
              ? 'Yes'
              : 'No'}
          </p>
        </div>
      </section>

      {isAlreadyInList && (
        <section className="card page-section">
          <span className="eyebrow">
            Already in shopping list
          </span>

          <p>
            This product is already in the
            current shopping list.
          </p>

          <p className="helper-text">
            Saving a new quantity will update
            the existing shopping-list item
            instead of creating a duplicate.
          </p>
        </section>
      )}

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
          Back
        </button>

        <button
          type="button"
          className="button-primary"
          onClick={handleAdd}
          disabled={isSaving}
        >
          {isSaving
            ? 'Saving...'
            : isAlreadyInList
              ? 'Update Quantity'
              : 'Add to Shopping List'}
        </button>
      </div>
    </main>
  )
}

export default AddShoppingProductPage
