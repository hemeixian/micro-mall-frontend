import { defineStore } from 'pinia'

const STORAGE_KEY = 'micro-mall-cart-v1'

function availableStock(item, fallback = null) {
  const stock = Number(
    item?.stock ??
      item?.inventory ??
      item?.stockQuantity ??
      fallback?.stock ??
      fallback?.inventory ??
      fallback?.stockQuantity,
  )
  return Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0
}

function priceInCents(product, variant) {
  const price = Number(
    variant?.price ??
      variant?.salePrice ??
      product?.price ??
      product?.salePrice,
  )
  return Number.isFinite(price) && price >= 0 ? Math.round(price * 100) : null
}

function readStoredItems() {
  if (typeof window === 'undefined') return []

  const serializedItems = window.localStorage.getItem(STORAGE_KEY)
  if (!serializedItems) return []

  const storedItems = JSON.parse(serializedItems)
  if (!Array.isArray(storedItems)) {
    throw new Error('购物车本地数据格式无效')
  }

  return storedItems.map((item) => {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.product ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      priceInCents(item.product, item.variant) === null
    ) {
      throw new Error('购物车本地数据损坏，无法恢复')
    }

    return {
      ...item,
      selected: item.selected !== false,
      selectedSpecs: Array.isArray(item.selectedSpecs) ? item.selectedSpecs : [],
      variant: item.variant ?? null,
    }
  })
}

function saveItems(items) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }
}

export const useCartStore = defineStore('cart', {
  state: () => ({
    items: readStoredItems(),
  }),
  getters: {
    itemCount: (state) => state.items.reduce((total, item) => total + item.quantity, 0),
    selectedItems: (state) => state.items.filter((item) => item.selected),
    selectedCount: (state) =>
      state.items.reduce((total, item) => total + (item.selected ? item.quantity : 0), 0),
    allSelected: (state) => state.items.length > 0 && state.items.every((item) => item.selected),
    totalPrice: (state) =>
      state.items.reduce((total, item) => {
        if (!item.selected) return total
        const unitPrice = priceInCents(item.product, item.variant)
        return total + (unitPrice ?? 0) * item.quantity
      }, 0) / 100,
  },
  actions: {
    addItem({ product, variant = null, quantity = 1, selectedSpecs = [] }) {
      const productId = product.id ?? product.productId
      if (productId === undefined || productId === null || productId === '') {
        throw new Error('商品信息不完整，无法加入购物车')
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error('购买数量无效')
      }

      if (!Array.isArray(selectedSpecs)) {
        throw new Error('商品规格信息无效')
      }

      if (priceInCents(product, variant) === null) {
        throw new Error('商品价格无效，无法加入购物车')
      }

      const stock = availableStock(variant, product)
      if (stock < 1) throw new Error('该规格暂时缺货')

      const variantId = variant?.id ?? variant?.skuId ?? JSON.stringify(selectedSpecs)
      const itemId = JSON.stringify([String(productId), String(variantId)])
      const existingItem = this.items.find((item) => item.id === itemId)
      const totalQuantity = (existingItem?.quantity ?? 0) + quantity

      if (totalQuantity > stock) {
        throw new Error(`库存不足，当前规格最多可购买 ${stock} 件`)
      }

      const nextItems = existingItem
        ? this.items.map((item) =>
            item.id === itemId ? { ...item, quantity: totalQuantity } : item,
          )
        : [
            ...this.items,
            {
              id: itemId,
              product,
              variant,
              selectedSpecs: [...selectedSpecs],
              quantity,
              selected: true,
            },
          ]

      saveItems(nextItems)
      this.items = nextItems
    },
    updateQuantity(itemId, quantity) {
      const item = this.items.find((cartItem) => cartItem.id === itemId)
      if (!item) throw new Error('购物车商品不存在')
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error('购买数量必须是大于零的整数')
      }

      const stock = availableStock(item.variant, item.product)
      if (quantity > stock) {
        throw new Error(`库存不足，当前规格最多可购买 ${stock} 件`)
      }

      const nextItems = this.items.map((cartItem) =>
        cartItem.id === itemId ? { ...cartItem, quantity } : cartItem,
      )
      saveItems(nextItems)
      this.items = nextItems
    },
    removeItem(itemId) {
      if (!this.items.some((item) => item.id === itemId)) {
        throw new Error('购物车商品不存在')
      }

      const nextItems = this.items.filter((item) => item.id !== itemId)
      saveItems(nextItems)
      this.items = nextItems
    },
    removeSelectedItems() {
      const nextItems = this.items.filter((item) => !item.selected)
      if (nextItems.length === this.items.length) {
        throw new Error('请先选择要结算的商品')
      }

      saveItems(nextItems)
      this.items = nextItems
    },
    toggleItemSelection(itemId) {
      const item = this.items.find((cartItem) => cartItem.id === itemId)
      if (!item) throw new Error('购物车商品不存在')

      const nextItems = this.items.map((cartItem) =>
        cartItem.id === itemId ? { ...cartItem, selected: !cartItem.selected } : cartItem,
      )
      saveItems(nextItems)
      this.items = nextItems
    },
    setAllSelected(selected) {
      if (typeof selected !== 'boolean') {
        throw new Error('全选状态必须为布尔值')
      }

      const nextItems = this.items.map((item) => ({ ...item, selected }))
      saveItems(nextItems)
      this.items = nextItems
    },
    toggleAllSelected() {
      this.setAllSelected(!this.allSelected)
    },
    invertSelection() {
      const nextItems = this.items.map((item) => ({ ...item, selected: !item.selected }))
      saveItems(nextItems)
      this.items = nextItems
    },
    clearCart() {
      saveItems([])
      this.items = []
    },
  },
})