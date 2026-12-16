import type {
  CreateShoppingListData,
  ErrorResponse,
  IdResponse,
  ShoppingList,
  UpdateShoppingListProductData,
} from '../types'
import { API_URL } from '../config'
import { authFetch } from './session'

export async function createShoppingList(
  token: string,
  data: CreateShoppingListData,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/shopping_list`,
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


export async function getShoppingList(
  token: string,
  shoppingListId: number,
): Promise<ShoppingList> {
  const response = await authFetch(
    `${API_URL}/shopping_list/${shoppingListId}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data:
    | ShoppingList
    | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as ShoppingList
}


export async function updateShoppingListProduct(
  token: string,
  shoppingListId: number,
  product: UpdateShoppingListProductData,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/shopping_list/${shoppingListId}`,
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


export async function removeShoppingListProduct(
  token: string,
  shoppingListId: number,
  productId: number,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/shopping_list/${shoppingListId}/product`,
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


export async function deleteShoppingList(
  token: string,
  shoppingListId: number,
): Promise<void> {
  const response = await authFetch(
    `${API_URL}/shopping_list/${shoppingListId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  if (!response.ok) {
    const data: ErrorResponse =
      await response.json()

    throw new Error(data.error)
  }
}
