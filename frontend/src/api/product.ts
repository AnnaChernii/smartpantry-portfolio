import type {
  ErrorResponse,
  IdResponse,
  ProductFormData,
  ProductWithWarnings,
} from '../types'
import { API_URL } from '../config'
import { authFetch } from './session'

export async function getProducts(
  token: string,
): Promise<ProductWithWarnings[]> {
  const response = await authFetch(`${API_URL}/product`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: 'include',
  })

  const data:
    | ProductWithWarnings[]
    | ErrorResponse = await response.json()

  if (!response.ok) {
    throw new Error(
      (data as ErrorResponse).error,
    )
  }

  return data as ProductWithWarnings[]
}

export async function createProduct(
  token: string,
  product: ProductFormData,
): Promise<IdResponse> {
  const response = await authFetch(
    `${API_URL}/product`,
    {
      method: 'POST',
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
