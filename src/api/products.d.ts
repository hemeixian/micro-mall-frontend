export interface Product {
  id: string | number
  name: string
  category: string
  image: string
  price: number
  sales: number
  stock: number
  description: string
}

export const mockProducts: Product[]
export function getProducts(): Promise<Product[]>
