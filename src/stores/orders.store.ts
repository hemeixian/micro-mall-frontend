import { defineStore } from 'pinia'

const STORAGE_KEY = 'micro-mall-orders-v1'

export type DemoOrderStatus =
  | 'pending_payment'
  | 'pending_shipment'
  | 'pending_receipt'
  | 'pending_review'
  | 'completed'

export interface DemoOrderItem {
  productId: string
  name: string
  image: string
  unitPriceCents: number
  quantity: number
  specifications: string
}

export interface DemoOrder {
  id: string
  userId: string | null
  createdAt: string
  status: DemoOrderStatus
  items: DemoOrderItem[]
  totalPriceCents: number
}

const orderStatuses: DemoOrderStatus[] = [
  'pending_payment',
  'pending_shipment',
  'pending_receipt',
  'pending_review',
  'completed',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isDemoOrderItem(value: unknown): value is DemoOrderItem {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.image === 'string' &&
    Number.isInteger(value.unitPriceCents) &&
    Number(value.unitPriceCents) >= 0 &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    typeof value.specifications === 'string'
  )
}

function isDemoOrderStatus(value: unknown): value is DemoOrderStatus {
  return typeof value === 'string' && orderStatuses.some((status) => status === value)
}

function isDemoOrder(value: unknown): value is DemoOrder {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (typeof value.userId === 'string' || value.userId === null) &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    isDemoOrderStatus(value.status) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isDemoOrderItem) &&
    Number.isInteger(value.totalPriceCents) &&
    Number(value.totalPriceCents) >= 0
  )
}

function readOrders(): DemoOrder[] {
  if (typeof window === 'undefined') return []

  let serialized: string | null
  try {
    serialized = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    throw new Error('无法读取本地演示订单，请检查浏览器存储权限')
  }
  if (!serialized) return []

  let value: unknown
  try {
    value = JSON.parse(serialized)
  } catch {
    throw new Error('本地演示订单数据格式无效')
  }

  if (!Array.isArray(value)) {
    throw new Error('本地演示订单数据损坏，无法恢复')
  }
  const normalized = value.map((order) =>
    isRecord(order) && !('userId' in order) ? { ...order, userId: null } : order,
  )
  if (!normalized.every(isDemoOrder)) {
    throw new Error('本地演示订单数据损坏，无法恢复')
  }
  return normalized
}

function saveOrders(orders: DemoOrder[]): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  } catch {
    throw new Error('无法保存本地演示订单，请清理浏览器存储空间')
  }
}

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: readOrders(),
  }),
  actions: {
    createOrder(userId: string, items: DemoOrderItem[]): DemoOrder {
      if (
        !userId ||
        !Array.isArray(items) ||
        items.length === 0 ||
        !items.every(isDemoOrderItem)
      ) {
        throw new Error('订单商品信息无效')
      }

      const order: DemoOrder = {
        id: `DEMO-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        userId,
        createdAt: new Date().toISOString(),
        status: 'pending_payment',
        items: items.map((item) => ({ ...item })),
        totalPriceCents: items.reduce(
          (total, item) => total + item.unitPriceCents * item.quantity,
          0,
        ),
      }
      const nextOrders = [order, ...this.orders]
      saveOrders(nextOrders)
      this.orders = nextOrders
      return order
    },
  },
})
