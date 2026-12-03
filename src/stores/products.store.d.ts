export interface StoreProduct {
  id?: string | number
  productId?: string | number
  name?: string
  title?: string
  [key: string]: unknown
}

export interface ProductsStore {
  products: StoreProduct[]
  loading: boolean
  error: string
  fetchProducts(): Promise<void>
}

export function useProductsStore(): ProductsStore
