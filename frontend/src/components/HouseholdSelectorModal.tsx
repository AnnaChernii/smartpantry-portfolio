import type { HouseholdSummary } from '../types'

type HouseholdSelectorModalProps = {
  households: HouseholdSummary[]
  activeHouseholdId: number
  onSelect: (householdId: number) => void
  onAddHousehold: () => void
  onClose: () => void
}

function HouseholdSelectorModal({
  households,
  activeHouseholdId,
  onSelect,
  onAddHousehold,
  onClose,
}: HouseholdSelectorModalProps) {
  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <section
        className="household-modal"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <header className="household-modal-header">
          <div>
            <span className="eyebrow">
              Household
            </span>

            <h2>Select household</h2>
          </div>

          <button
            type="button"
            className="button-text"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="household-modal-list">
          {households.map((household) => {
            const isActive =
              household.id === activeHouseholdId

            return (
              <button
                key={household.id}
                type="button"
                className={
                  isActive
                    ? 'household-option active'
                    : 'household-option'
                }
                onClick={() => {
                  if (!isActive) {
                    onSelect(household.id)
                  }

                  onClose()
                }}
              >
                <span>{household.name}</span>

                {isActive && (
                  <span className="household-active-label">
                    Active
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="household-modal-footer">
          <button
            type="button"
            className="button-secondary"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="button-primary"
            onClick={() => {
              onClose()
              onAddHousehold()
            }}
          >
            + Add Household
          </button>
        </div>
      </section>
    </div>
  )
}

export default HouseholdSelectorModal
