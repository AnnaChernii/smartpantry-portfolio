import { useEffect, useState } from 'react'
import { useAuth } from './context/AuthContext'
import { getUserHouseholds } from './api/user'
import { getHousehold } from './api/household'
import type {
  Household,
  HouseholdSummary,
  InventoryProduct,
  ProductWithWarnings,
} from './types'

import WelcomePage from './pages/WelcomePage'
import AddProductPage from './pages/AddProductPage'
import CreateHouseholdPage from './pages/CreateHouseholdPage'
import EditInventoryProductPage from './pages/EditInventoryProductPage'
import HomePage from './pages/HomePage'
import InventoryPage from './pages/InventoryPage'
import LoginPage from './pages/LoginPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import RegisterPage from './pages/RegisterPage'
import SetupWelcomePage from './pages/SetupWelcomePage'
import ShoppingListsPage from './pages/ShoppingListsPage'
import CreateShoppingListPage from './pages/CreateShoppingListPage'
import ShoppingListDetailsPage from './pages/ShoppingListDetailsPage'
import AddShoppingItemPage from './pages/AddShoppingItemPage'
import SearchShoppingProductPage from './pages/SearchShoppingProductPage'
import AddShoppingProductPage from './pages/AddShoppingProductPage'
import SearchInventoryShoppingProductPage from './pages/SearchInventoryShoppingProductPage'
import AddInventoryShoppingProductPage from './pages/AddInventoryShoppingProductPage'
import AddManualShoppingProductPage from './pages/AddManualShoppingProductPage'
import AddInventoryProductToShoppingListPage from './pages/AddInventoryProductToShoppingListPage'
import AddInventoryItemPage from './pages/AddInventoryItemPage'
import CreateInventoryProductPage from './pages/CreateInventoryProductPage'

function App() {
  const { userId, isRestoringSession, sessionError, retrySession } = useAuth()

  if (isRestoringSession) {
    return <main className="page"><p role="status">Restoring session...</p></main>
  }
  if (sessionError) {
    return (
      <main className="page">
        <h1>Connection problem</h1>
        <p role="alert">{sessionError}</p>
        <button type="button" className="button-primary" onClick={retrySession}>Retry</button>
      </main>
    )
  }

  return <AppContent key={userId ?? 'guest'} />
}

function AppContent() {
  
  const { user, token, userId, needsSetup, finishSetup } = useAuth()

  const [showWelcome, setShowWelcome] =
  useState(true)

  const [showRegister, setShowRegister] =
    useState(false)

  const [
    showCreateHousehold,
    setShowCreateHousehold,
  ] = useState(false)

  const [showInventory, setShowInventory] =
    useState(false)

  const [
    showShoppingLists,
    setShowShoppingLists,
  ] = useState(false)

  const [
    showCreateShoppingList,
    setShowCreateShoppingList,
  ] = useState(false)

  const [
    selectedShoppingListId,
    setSelectedShoppingListId,
  ] = useState<number | null>(null)

  const [
    shoppingSuccessMessage,
    setShoppingSuccessMessage,
  ] = useState('')

  const [
    showAddShoppingItem,
    setShowAddShoppingItem,
  ] = useState(false)

  const [
    showSearchShoppingProduct,
    setShowSearchShoppingProduct,
  ] = useState(false)

  const [
    selectedShoppingProduct,
    setSelectedShoppingProduct,
  ] = useState<ProductWithWarnings | null>(
    null,
  )

  const [
    selectedShoppingProductAlreadyInList,
    setSelectedShoppingProductAlreadyInList,
  ] = useState(false)

  const [
    showSearchInventoryShoppingProduct,
    setShowSearchInventoryShoppingProduct,
  ] = useState(false)

  const [
    selectedInventoryShoppingProduct,
    setSelectedInventoryShoppingProduct,
  ] = useState<InventoryProduct | null>(
    null,
  )

  const [
    showAddManualShoppingProduct,
    setShowAddManualShoppingProduct,
  ] = useState(false)
  

  const [showAddProduct, setShowAddProduct] =
    useState(false)

  const [
    showAddInventoryItem,
    setShowAddInventoryItem,
  ] = useState(false)

  const [
    showCreateInventoryProduct,
    setShowCreateInventoryProduct,
  ] = useState(false)

 const [
    showAddInventoryProductToShoppingList,
    setShowAddInventoryProductToShoppingList,
  ] = useState(false) 

  const [
    showEditInventoryProduct,
    setShowEditInventoryProduct,
  ] = useState(false)

  const [households, setHouseholds] =
    useState<HouseholdSummary[]>([])

  const [household, setHousehold] =
    useState<Household | null>(null)
  const [householdError, setHouseholdError] = useState('')
  const [householdAttempt, setHouseholdAttempt] = useState(0)
  const [failedHouseholdId, setFailedHouseholdId] = useState<number | null>(null)

  const [
    selectedInventoryProduct,
    setSelectedInventoryProduct,
  ] = useState<InventoryProduct | null>(null)

  const [
    loadedForUser,
    setLoadedForUser,
  ] = useState<number | null>(null)

  useEffect(() => {
    if (!token || userId === null) {
      return
    }

    let cancelled = false

    getUserHouseholds(token)
      .then(async (householdList) => {
        if (cancelled) {
          return
        }

        if (householdList.length === 0) {
          return {
            householdList,
            householdData: null,
          }
        }

        const householdData =
          await getHousehold(
            token,
            householdList[0].id,
          )

        return {
          householdList,
          householdData,
        }
      })
      .then((result) => {
        if (!result || cancelled) {
          return
        }

        setHouseholds(result.householdList)
        setHousehold(result.householdData)
        setHouseholdError('')
        setLoadedForUser(userId)
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        setHouseholdError(error instanceof Error ? error.message : 'Could not load households.')
        setLoadedForUser(userId)
      })

    return () => {
      cancelled = true
    }
  }, [token, userId, householdAttempt])

  async function handleSelectHousehold(
    householdId: number,
  ) {
    if (!token) {
      return
    }

    try {
      setHouseholdError('')
      const selectedHousehold =
        await getHousehold(
          token,
          householdId,
        )

      setHousehold(selectedHousehold)
      setFailedHouseholdId(null)
      setShowAddInventoryItem(false)
      setShowCreateInventoryProduct(false)
      setShowAddInventoryProductToShoppingList(false)
      setSelectedInventoryProduct(null)
      setShowInventory(false)
      setShowAddProduct(false)
      setShowEditInventoryProduct(false)
    } catch (error) {
      setFailedHouseholdId(householdId)
      setHouseholdError(error instanceof Error ? error.message : 'Could not load household.')
    }
  }

  if (!user && showWelcome) {
  return (
    <WelcomePage
      onStart={() => {
        setShowWelcome(false)
      }}
    />
  )
}

  if (user && householdError) {
    return (
      <main className="page">
        <h1>Could not load household</h1>
        <p role="alert">Please try again. {householdError}</p>
        <button type="button" className="button-primary" onClick={() => {
          setHouseholdError('')
          if (failedHouseholdId !== null) {
            void handleSelectHousehold(failedHouseholdId)
          } else {
            setLoadedForUser(null)
            setHouseholdAttempt((attempt) => attempt + 1)
          }
        }}>Retry</button>
      </main>
    )
  }

  const isLoadingHousehold =
    !!user &&
    userId !== null &&
    loadedForUser !== userId

  if (isLoadingHousehold) {
    return (
      <main className="page">
        <div className="loading-state">
          Loading household...
        </div>
      </main>
    )
  }

  if (
  user &&
  household &&
  showCreateInventoryProduct
) {
  return (
    <CreateInventoryProductPage
      inventoryId={household.inventory.id}
      onBack={() => {
        setShowCreateInventoryProduct(false)
        setShowAddInventoryItem(true)
      }}
      onCreated={() => {
        setShowCreateInventoryProduct(false)
        setShowAddInventoryItem(false)
        setShowInventory(true)
      }}
    />
  )
}

  if (
    user &&
    household &&
    showAddInventoryItem
  ) {
    return (
      <AddInventoryItemPage
        onBack={() => {
          setShowAddInventoryItem(false)
          setShowInventory(true)
        }}
        onSearchExisting={() => {
          setShowAddInventoryItem(false)
          setShowAddProduct(true)
        }}
        onCreateManually={() => {
          setShowAddInventoryItem(false)
          setShowCreateInventoryProduct(true)
        }}
      />
    )
  }

  if (
    user &&
    household &&
    showAddProduct
  ) {
    return (
      <AddProductPage
        inventoryId={household.inventory.id}
        onBack={() => {
          setShowAddProduct(false)
          setShowAddInventoryItem(true)
        }}
        onProductAdded={() => {
          setShowAddProduct(false)
          setShowInventory(true)
        }}
      />
    )
  }

  if (
    user &&
    household &&
    selectedInventoryProduct &&
    showEditInventoryProduct
  ) {
    return (
      <EditInventoryProductPage
        inventoryId={household.inventory.id}
        product={selectedInventoryProduct}
        onBack={() => {
          setShowEditInventoryProduct(false)
        }}
        onSaved={() => {
          setShowEditInventoryProduct(false)
          setSelectedInventoryProduct(null)
          setShowInventory(true)
        }}
      />
    )
  }

  if (
    user &&
    selectedInventoryProduct &&
    showAddInventoryProductToShoppingList
  ) {
    return (
      <AddInventoryProductToShoppingListPage
        product={selectedInventoryProduct}
        inventoryId={household?.inventory.id}
        householdName={household?.name}
        onBack={() => {
          setShowAddInventoryProductToShoppingList(
            false,
          )
        }}
        onAdded={() => {
          setShowAddInventoryProductToShoppingList(
            false,
          )
        }}
      />
    )
  }

  if (
    user &&
    household &&
    selectedInventoryProduct
  ) {
    return (
      <ProductDetailsPage
        product={selectedInventoryProduct}
        inventoryId={household.inventory.id}
        onBack={() => {
          setSelectedInventoryProduct(null)
          setShowInventory(true)
        }}
        onEdit={() => {
          setShowEditInventoryProduct(true)
        }}
        onProductRemoved={() => {
          setSelectedInventoryProduct(null)
          setShowInventory(true)
        }}
        onAddToShoppingList={() => {
          setShowAddInventoryProductToShoppingList(
            true,
          )
        }}
      />
    )
  }

  if (
    user &&
    selectedShoppingListId !== null &&
    showAddManualShoppingProduct
  ) {
    return (
      <AddManualShoppingProductPage
        shoppingListId={
          selectedShoppingListId
        }
        onBack={() => {
          setShowAddManualShoppingProduct(
            false,
          )

          setShowAddShoppingItem(true)
        }}
        onAdded={() => {
          setShowAddManualShoppingProduct(
            false,
          )
          setShowAddShoppingItem(false)
          setShoppingSuccessMessage(
            'Product created and added to shopping list.',
          )
        }}
      />
    )
  }

  if (
    user &&
    selectedShoppingListId !== null &&
    selectedInventoryShoppingProduct
  ) {
    return (
      <AddInventoryShoppingProductPage
        shoppingListId={
          selectedShoppingListId
        }
        product={
          selectedInventoryShoppingProduct
        }
        onBack={() => {
          setSelectedInventoryShoppingProduct(
            null,
          )
          setShowSearchInventoryShoppingProduct(
            true,
          )
        }}
        onAdded={() => {
          setSelectedInventoryShoppingProduct(
            null,
          )
          setShowSearchInventoryShoppingProduct(
            false,
          )
          setShowAddShoppingItem(false)
          setShoppingSuccessMessage(
            'Product added from Inventory.',
          )
        }}
      />
    )
  }

  if (
    user &&
    household &&
    selectedShoppingListId !== null &&
    showSearchInventoryShoppingProduct
  ) {
    return (
      <SearchInventoryShoppingProductPage
        inventoryId={
          household.inventory.id
        }
        onBack={() => {
          setShowSearchInventoryShoppingProduct(
            false,
          )
          setShowAddShoppingItem(true)
        }}
        onSelectProduct={(product) => {
          setSelectedInventoryShoppingProduct(
            product,
          )
          setShowSearchInventoryShoppingProduct(
            false,
          )
        }}
      />
    )
  }


  if (
    user &&
    selectedShoppingListId !== null &&
    selectedShoppingProduct
  ) {
    return (
      <AddShoppingProductPage
        shoppingListId={
          selectedShoppingListId
        }
        product={
          selectedShoppingProduct
        }
        isAlreadyInList={
          selectedShoppingProductAlreadyInList
        }
        onBack={() => {
          setSelectedShoppingProduct(null)
          setSelectedShoppingProductAlreadyInList(
            false,
          )
          setShowSearchShoppingProduct(true)
        }}
        onAdded={() => {
          setShoppingSuccessMessage(
            selectedShoppingProductAlreadyInList
              ? 'Shopping item quantity updated successfully.'
              : 'Product added to shopping list.',
          )
          setSelectedShoppingProduct(null)
          setSelectedShoppingProductAlreadyInList(
            false,
          )
          setShowSearchShoppingProduct(false)
          setShowAddShoppingItem(false)
        }}
      />
    )
  }  

  if (
    user &&
    selectedShoppingListId !== null &&
    showSearchShoppingProduct
  ) {
    return (
      <SearchShoppingProductPage
        shoppingListId={
          selectedShoppingListId
        }
        onBack={() => {
          setShowSearchShoppingProduct(false)
          setShowAddShoppingItem(true)
        }}
        onSelectProduct={(
          product,
          isAlreadyInList,
        ) => {
          setSelectedShoppingProduct(
            product,
          )

          setSelectedShoppingProductAlreadyInList(
            isAlreadyInList,
          )

          setShowSearchShoppingProduct(false)
        }}
      />
    )
  }

  if (
    user &&
    selectedShoppingListId !== null &&
    showAddShoppingItem
  ) {
    return (
      <AddShoppingItemPage
        onBack={() => {
          setShowAddShoppingItem(false)
        }}
        onSearchExisting={() => {
          setShowAddShoppingItem(false)
          setShowSearchShoppingProduct(true)
        }}
        onAddFromInventory={() => {
          if (!household) {
            return
          }
          setShowAddShoppingItem(false)
          setShowSearchInventoryShoppingProduct(
            true,
          )
        }}
        onAddManually={() => {
          setShowAddShoppingItem(false)
          setShowAddManualShoppingProduct(
            true,
          )
        }}
      />
    )
  }


  if (
    user &&
    selectedShoppingListId !== null
  ) {
    return (
      <ShoppingListDetailsPage
        shoppingListId={
          selectedShoppingListId
        }
        successMessage={
          shoppingSuccessMessage
        }
        onClearSuccessMessage={() => {
          setShoppingSuccessMessage('')
        }}
        onBack={() => {
          setShoppingSuccessMessage('')
          setSelectedShoppingListId(null)
          setShowAddShoppingItem(false)
          setShowSearchShoppingProduct(false)
          setSelectedShoppingProduct(null)
          setSelectedShoppingProductAlreadyInList(
            false,
          )
          setShowSearchInventoryShoppingProduct(
            false,
          )
          setSelectedInventoryShoppingProduct(
            null,
          )
          setShowAddManualShoppingProduct(
            false,
          )
          setShowShoppingLists(true)
        }}
        onAddItem={() => {
          setShowAddShoppingItem(true)
        }}
        onDeleted={() => {
          setShoppingSuccessMessage('')
          setSelectedShoppingListId(null)
          setShowAddShoppingItem(false)
          setShowSearchShoppingProduct(false)
          setSelectedShoppingProduct(null)
          setSelectedShoppingProductAlreadyInList(false)
          setShowSearchInventoryShoppingProduct(false)
          setSelectedInventoryShoppingProduct(null)
          setShowAddManualShoppingProduct(false)
          setShowShoppingLists(true)
        }}
      />
    )
  }

  if (
    user &&
    showCreateShoppingList
  ) {
    return (
      <CreateShoppingListPage
        inventoryId={
          household?.inventory.id
        }
        householdName={
          household?.name
        }
        onBack={() => {
          setShowCreateShoppingList(false)
          setShowShoppingLists(true)
        }}
        onCreated={(shoppingListId) => {
          setShowCreateShoppingList(false)
          setShowShoppingLists(false)
          setShoppingSuccessMessage(
            'Shopping list created successfully.',
          )
          setSelectedShoppingListId(
            shoppingListId,
          )
        }}
      />
    )
  }

  if (
    user &&
    showShoppingLists
  ) {
    return (
      <ShoppingListsPage
        onBack={() => {
          setShowShoppingLists(false)
        }}
        onCreate={() => {
          setShowShoppingLists(false)
          setShowCreateShoppingList(true)
        }}
        onOpenList={(shoppingListId) => {
          setShowShoppingLists(false)
          setSelectedShoppingProduct(null)
          setSelectedShoppingProductAlreadyInList(
            false,
          )
          setSelectedInventoryShoppingProduct(
            null,
          )
          setSelectedShoppingListId(
            shoppingListId,
          )
        }}
      />
    )
  }


  if (
    user &&
    household &&
    showInventory
  ) {
    return (
      <InventoryPage
        inventoryId={household.inventory.id}
        onBack={() => {
          setShowInventory(false)
        }}
        onAddProduct={() => {
          setShowInventory(false)
          setShowAddInventoryItem(true)
        }}
        onViewProduct={(product) => {
          setSelectedInventoryProduct(product)
          setShowInventory(false)
        }}
      />
    )
  }

  if (user && showCreateHousehold) {
    return (
      <CreateHouseholdPage
        onCancel={() => {
          setShowCreateHousehold(false)
        }}
        onHouseholdCreated={(createdHousehold) => {
          setHousehold(createdHousehold)

          setHouseholds((current) => [
            ...current,
            {
              id: createdHousehold.id,
              name: createdHousehold.name,
            },
          ])

          setShowCreateHousehold(false)
        }}
      />
    )
  }

  if (user && needsSetup) {
    return (
      <SetupWelcomePage
        onCreateHousehold={() => {
          finishSetup()
          setShowCreateHousehold(true)
        }}
      />
    )
  }

  if (user) {
    return (
      <HomePage
        household={household}
        households={households}
        onSelectHousehold={
          handleSelectHousehold
        }
        onCreateHousehold={() => {
          setShowCreateHousehold(true)
        }}
        onOpenInventory={() => {
          setShowInventory(true)
        }}
        onOpenShoppingLists={() => {
          setShowShoppingLists(true)
        }}
      />
    )
  }

  return (
    <div className="auth-layout">
      {showRegister ? (
        <>
          <RegisterPage />

          <div className="auth-switch">
            <p>
              Already have an account?
            </p>

            <button
              type="button"
              className="button-text"
              onClick={() => {
                setShowRegister(false)
              }}
            >
              Log in
            </button>
          </div>
        </>
      ) : (
        <>
          <LoginPage />

          <div className="auth-switch">
            <p>
              Don't have an account yet?
            </p>

            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setShowRegister(true)
              }}
            >
              Create Account
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default App
