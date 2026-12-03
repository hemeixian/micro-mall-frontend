export interface CartProduct {
  id?: string | number
  productId?: string | number
  price?: number | string
  salePrice?: number | string
  [key: string]: unknown
}

export interface CartItem {
  id: string
  product: CartProduct
  variant: Record<string, unknown> | null
  selectedSpecs: unknown[]
  quantity: number
  selected: boolean
}

export interface CartStore {
  items: CartItem[]
  itemCount: number
  selectedItems: CartItem[]
  selectedCount: number
  allSelected: boolean
  totalPrice: number
}

export function useCartStore(): CartStore
