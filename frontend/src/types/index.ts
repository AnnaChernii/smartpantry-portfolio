export type AuthCredentials = {
  name: string
  password: string
}

export type AuthResponse = {
  token: string
  id: number
}

export type ErrorResponse = {
  error: string
  errors?: Record<string, string[] | undefined>
}

export type User = {
  name: string
  additive: boolean
  allergy: string
  alcohol: boolean
  vegetarian: boolean
  vegan: boolean
  welfare_tier: number
  product_display: boolean
  budget: number | null
}

export type UpdateUserData = {
  name: string
  additive: boolean
  allergy: string
  alcohol: boolean
  vegetarian: boolean
  vegan: boolean
  welfare_tier: number
  product_display: boolean
  budget?: number
}

export type IdResponse = {
  id: number
}


/* ---------- Product ---------- */

export type Product = {
  id: number
  name: string
  kind: string
  GTIN: string | null
  producer: string | null
  unit: string
  alcohol: boolean
  vegetarian: boolean
  vegan: boolean
  welfare_tier: number | null
  last_update: string | null
  createdAt: string
  updatedAt: string
}

export type ProductFormData = {
  name: string
  kind: string
  GTIN?: string
  producer?: string
  unit: string
  alcohol: boolean
  vegetarian: boolean
  vegan: boolean
  welfare_tier?: number
  last_update?: string
}


/* ---------- Warning ---------- */

export type Warning = {
  id: number
  product_id: number
  title: string
  link: string
  best_before: string | null
  packaging: string | null
  text: string
  states: string[]
  createdAt: string
  updatedAt: string
}

export type ProductWarning = {
  Data: Warning
  new: boolean
}

export type ProductWithWarnings = {
  Data: Product
  Warnings: ProductWarning[]
}


/* ---------- Household ---------- */

export type HouseholdSummary = {
  id: number
  name: string
}

export type CreateHouseholdData = {
  name: string
  description?: string
  state?: string
  users: number[]
  discounters: number[]
}

export type Household = {
  id: number
  name: string
  description: string | null
  state: string | null

  inventory: {
    id: number
    name: string
  }

  users: {
    id: number
    name: string
  }[]

  discounters: {
    id: number
    name: string
  }[]
}


/* ---------- Inventory ---------- */

export type InventoryProductData = {
  storage: string | null
  default_amount: number | null
  amount: number
  fill_level: string | null
  best_before: string | null
}

export type InventoryProduct = {
  Data: Product
  Warnings: ProductWarning[]
  Inventory_Product: InventoryProductData
}

export type Inventory = {
  name: string
  lastUpdateBy: string
  products: InventoryProduct[]
}

export type InventoryProductFormData = {
  storage?: string
  default_amount?: number
  amount: number
  fill_level?: string
  best_before?: string
}

export type UpdateInventoryProductData = {
  id: number
  Inventory_Product: InventoryProductFormData
}

/* ---------- Shopping List ---------- */

export type ShoppingListSummary = {
  id: number
  name: string
  size: number
}

export type ShoppingListProductData = {
  bought: boolean
  amount: number
}

export type ShoppingListProduct = {
  Data: Product
  Warnings: ProductWarning[]
  Shopping_List_Product: ShoppingListProductData
}

export type ShoppingList = {
  name: string
  description: string | null

  inventory: {
    id: number
    name: string
  } | null

  total: number | null

  products: ShoppingListProduct[]
}

export type CreateShoppingListData = {
  name: string
  description?: string
}

export type UpdateShoppingListProductData = {
  id: number

  Shopping_List_Product: {
    bought: boolean
    amount: number
  }
}
