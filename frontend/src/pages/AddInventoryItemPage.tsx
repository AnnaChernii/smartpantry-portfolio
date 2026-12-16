type AddInventoryItemPageProps = {
  onBack: () => void
  onSearchExisting: () => void
  onCreateManually: () => void
}

function AddInventoryItemPage({
  onBack,
  onSearchExisting,
  onCreateManually,
}: AddInventoryItemPageProps) {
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
            Inventory
          </span>

          <h1>Add Product</h1>
        </div>
      </header>

      <p className="page-subtitle">
        Choose how you would like to add a product.
      </p>

      <section className="add-method-grid">
        <button
          type="button"
          className="add-method-card"
          onClick={onSearchExisting}
        >
          <div>
            <span className="eyebrow">
              Existing product
            </span>

            <h2>Search for a Product</h2>

            <p>
                Find a product that is already
                available in Smart Pantry.
            </p>
          </div>

          <span aria-hidden="true">
            →
          </span>
        </button>

        <button
          type="button"
          className="add-method-card"
          onClick={onCreateManually}
        >
          <div>
            <span className="eyebrow">
              New product
            </span>

            <h2>Create Product Manually</h2>

            <p>
              Create a new product and add it
              directly to this inventory.
            </p>
          </div>

          <span aria-hidden="true">
            →
          </span>
        </button>

        
        <button
            type="button"
            className="add-method-card add-method-card-disabled"
            disabled
            >
            <div>
                <span className="eyebrow">
                Barcode
                </span>

                <h2>Scan Barcode</h2>

                <p>
                Scan a product barcode to find
                product information automatically.
                </p>
            </div>

            <span className="coming-soon-badge">
                Coming soon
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

export default AddInventoryItemPage
