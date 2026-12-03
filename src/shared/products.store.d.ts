export interface SharedProduct {
  id?: string | number
  productId?: string | number
  name?: string
  title?: string
  [key: string]: unknown
}

export interface SharedProductInput {
  name: string
  category: string
  price: number
  stock: number
  image: string
  description: string
}

export function getSharedProducts(): SharedProduct[]
export function getStorefrontProducts(): SharedProduct[]
export function subscribeToSharedProducts(
  listener: (products: SharedProduct[]) => void,
): () => void
export function createSharedProduct(product: SharedProductInput): SharedProduct[]
export function updateSharedProduct(
  id: string,
  product: SharedProductInput,
): SharedProduct[]
export function setSharedProductStatus(id: string, isActive: boolean): SharedProduct[]
export function deleteSharedProduct(id: string): SharedProduct[]
