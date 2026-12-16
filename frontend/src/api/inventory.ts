import type {
  CreateShoppingListData,
  ErrorResponse,
  IdResponse,
  Inventory,
  UpdateInventoryProductData,
} from '../types'
import { API_URL } from '../config'
import { authFetch } from './session'

export type InventoryWarningsResponse = {
  new: number
}

export async function getInventory(
  token: string,
  inventoryId: number,
): Promise<Inventory> {
  const response = await authFetch(
    `${API_URL}/inventory/${inventoryId}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data: Inventory | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as Inventory
}

export async function updateInventoryWarnings(
  token: string,
  inventoryId: number,
): Promise<InventoryWarningsResponse> {
  const response = await authFetch(
    `${API_URL}/inventory/${inventoryId}/warnings`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data:
    | InventoryWarningsResponse
    | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as InventoryWarningsResponse
}

export async function addOrUpdateInventoryProduct(
  token: string,
  inventoryId: number,
  product: UpdateInventoryProductData,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/inventory/${inventoryId}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
      body: JSON.stringify(product),
    },
  )

  const data: IdResponse | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as IdResponse
}

export async function removeInventoryProduct(
  token: string,
  inventoryId: number,
  productId: number,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/inventory/${inventoryId}`,
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
      body: JSON.stringify({
        id: productId,
      }),
    },
  )

  const data: IdResponse | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as IdResponse
}

export async function createInventoryShoppingList(
    token: string,
    inventoryId: number,
    data: CreateShoppingListData,
  ): Promise<IdResponse> {
    const response = await authFetch(
      `${API_URL}/inventory/${inventoryId}/shopping_list`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify(data),
      },
    )

    const result:
      | IdResponse
      | ErrorResponse =
      await response.json()

    if (!response.ok) {
      throw new Error(
        (result as ErrorResponse).error,
      )
    }

    return result as IdResponse
}

export async function applyShoppingListToInventory(
    token: string,
    inventoryId: number,
    shoppingListId: number,
  ): Promise<IdResponse> {
    const response = await authFetch(
      `${API_URL}/inventory/${inventoryId}/shopping_list`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          id: shoppingListId,
        }),
      },
    )

    const data:
      | IdResponse
      | ErrorResponse =
      await response.json()

    if (!response.ok) {
      throw new Error(
        (data as ErrorResponse).error,
      )
    }

    return data as IdResponse
}
