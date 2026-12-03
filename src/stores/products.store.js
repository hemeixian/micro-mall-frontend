import { defineStore } from 'pinia'
import { getProducts } from '../api/products'
import { getStorefrontProducts, subscribeToSharedProducts } from '../shared/products.store'

const usesLocalDemoStore =
  !import.meta.env.VITE_API_BASE_URL &&
  (import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true')
let stopWatchingProducts

export const useProductsStore = defineStore('products', {
  state: () => ({
    products: [],
    loading: false,
    error: '',
  }),
  actions: {
    async fetchProducts() {
      this.loading = true
      this.error = ''

      try {
        if (usesLocalDemoStore) {
          if (!stopWatchingProducts) {
            stopWatchingProducts = subscribeToSharedProducts(() => {
              this.products = getStorefrontProducts()
            })
          }
          this.products = getStorefrontProducts()
        } else {
          this.products = await getProducts()
        }
      } catch (error) {
        this.error = error instanceof Error ? error.message : '商品加载失败，请稍后重试'
      } finally {
        this.loading = false
      }
    },
  },
})
