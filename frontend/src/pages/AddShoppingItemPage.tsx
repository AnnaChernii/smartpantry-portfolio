type AddShoppingItemPageProps = {
  onBack: () => void
  onSearchExisting: () => void
  onAddFromInventory: () => void
  onAddManually: () => void
}

function AddShoppingItemPage({
  onBack,
  onSearchExisting,
  onAddFromInventory,
  onAddManually,
}: AddShoppingItemPageProps) {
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
            Shopping List
          </span>

          <h1>Add Item</h1>
        </div>
      </header>

      <p className="page-subtitle">
        Choose how you would like to add an item.
      </p>

      <section className="add-method-grid">
        <button
          type="button"
          className="add-method-card"
          onClick={onSearchExisting}
        >
          <div>
            <span className="eyebrow">
              Product database
            </span>

            <h2>Search Existing Product</h2>

            <p>
              Find a product that already exists
              in Smart Pantry.
            </p>
          </div>

          <span aria-hidden="true">
            →
          </span>
        </button>

        <button
          type="button"
          className="add-method-card"
          onClick={onAddFromInventory}
        >
          <div>
            <span className="eyebrow">
              Inventory
            </span>

            <h2>Add from Inventory</h2>

            <p>
              Choose a product from your current
              household inventory.
            </p>
          </div>

          <span aria-hidden="true">
            →
          </span>
        </button>

        <button
          type="button"
          className="add-method-card"
          onClick={onAddManually}
        >
          <div>
            <span className="eyebrow">
              New product
            </span>

            <h2>Add Manually</h2>

            <p>
              Create a new product and add it
              directly to this shopping list.
            </p>
          </div>

          <span aria-hidden="true">
            →
          </span>
        </button>
      </section>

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

export default AddShoppingItemPage
