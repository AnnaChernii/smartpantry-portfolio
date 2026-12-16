import type {
  CreateHouseholdData,
  ErrorResponse,
  Household,
  IdResponse,
} from '../types'
import { API_URL } from '../config'
import { authFetch } from './session'

export async function createHousehold(
  token: string,
  household: CreateHouseholdData,
): Promise<IdResponse> {
  const response = await authFetch(`${API_URL}/household`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    credentials: 'include',
    body: JSON.stringify(household),
  })

  const data: IdResponse | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error((data as ErrorResponse).error)
  }

  return data as IdResponse
}

export async function getHousehold(
  token: string,
  householdId: number,
): Promise<Household> {
  const response = await authFetch(
    `${API_URL}/household/${householdId}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
    },
  )

  const data: Household | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error((data as ErrorResponse).error)
  }

  return data as Household
}
