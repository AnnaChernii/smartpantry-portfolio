import type {
  ErrorResponse,
  HouseholdSummary,
  IdResponse,
  ShoppingListSummary,
  UpdateUserData,
  User,
} from '../types'
import { API_URL } from '../config'
import { authFetch } from './session'

export async function getCurrentUser(
  token: string,
): Promise<User> {
  const response = await authFetch(`${API_URL}/user`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: 'include',
  })

  const data: User | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as User
}

export async function updateCurrentUser(
  token: string,
  user: UpdateUserData,
): Promise<IdResponse> {
  const response = await authFetch(`${API_URL}/user`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    credentials: 'include',
    body: JSON.stringify(user),
  })

  const data: IdResponse | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as IdResponse
}

export async function getUserHouseholds(
  token: string,
): Promise<HouseholdSummary[]> {
  const response = await authFetch(
    `${API_URL}/user/households`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data:
    | HouseholdSummary[]
    | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as HouseholdSummary[]
}

export async function getUserShoppingLists(
  token: string,
): Promise<ShoppingListSummary[]> {
  const response = await authFetch(
    `${API_URL}/user/shopping_lists`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data:
    | ShoppingListSummary[]
    | ErrorResponse =
    await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as ShoppingListSummary[]
}
