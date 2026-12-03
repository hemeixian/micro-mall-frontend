import { mockProducts } from '../api/products'

const STORAGE_KEY = 'micro-mall-products-v1'
const LEGACY_ADMIN_STORAGE_KEY = 'micro-mall-admin-products-v1'
const UPDATED_EVENT = 'micro-mall:products-updated'

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isProduct(value) {
  if (!isRecord(value)) return false

  const id = value.id ?? value.productId
  return (
    (typeof id === 'string' || typeof id === 'number') &&
    (typeof value.name === 'string' || typeof value.title === 'string')
  )
}

function cloneProducts(products) {
  return products.map((product) => ({ ...product }))
}

function readStorage(key, label) {
  let serialized
  try {
    serialized = window.localStorage.getItem(key)
  } catch {
    throw new Error(`无法读取${label}，请检查浏览器存储权限`)
  }

  if (serialized === null) return null

  let value
  try {
    value = JSON.parse(serialized)
  } catch {
    throw new Error(`${label}格式无效`)
  }

  if (!Array.isArray(value) || !value.every(isProduct)) {
    throw new Error(`${label}数据损坏，无法读取`)
  }

  return value
}

function mergeLegacyProducts(legacyProducts) {
  const products = cloneProducts(mockProducts)

  for (const legacyProduct of legacyProducts) {
    const legacyName = String(legacyProduct.name ?? legacyProduct.title ?? '')
      .trim()
      .toLocaleLowerCase()
    const existingIndex = products.findIndex(
      (product) =>
        String(product.name ?? product.title ?? '')
          .trim()
          .toLocaleLowerCase() === legacyName,
    )

    if (existingIndex < 0) {
      products.push(legacyProduct)
      continue
    }

    const existingProduct = products[existingIndex]
    products[existingIndex] = {
      ...existingProduct,
      ...legacyProduct,
      id: existingProduct.id,
    }
  }

  return products
}

function writeProducts(products) {
  if (!Array.isArray(products) || !products.every(isProduct)) {
    throw new Error('商品数据格式无效，无法保存')
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
  } catch {
    throw new Error('无法保存共享商品数据，请清理浏览器存储空间')
  }

  window.dispatchEvent(new Event(UPDATED_EVENT))
  return cloneProducts(products)
}

export function getSharedProducts() {
  if (typeof window === 'undefined') return cloneProducts(mockProducts)

  const products = readStorage(STORAGE_KEY, '共享商品数据')
  if (products !== null) return products

  const legacyProducts = readStorage(LEGACY_ADMIN_STORAGE_KEY, '旧版后台商品数据')
  const initialProducts =
    legacyProducts === null ? cloneProducts(mockProducts) : mergeLegacyProducts(legacyProducts)

  writeProducts(initialProducts)
  return initialProducts
}

function isProductActive(product) {
  if (typeof product.isActive === 'boolean') return product.isActive
  if (typeof product.status === 'boolean') return product.status
  if (typeof product.status === 'number') return product.status === 1
  if (typeof product.status === 'string') {
    return !['inactive', 'off', 'off_sale', 'disabled', '0', 'false'].includes(
      product.status.toLowerCase(),
    )
  }
  return true
}

export function getStorefrontProducts() {
  return getSharedProducts().filter(isProductActive)
}

export function subscribeToSharedProducts(listener) {
  if (typeof window === 'undefined') return () => {}

  const refresh = (event) => {
    if (event.type === 'storage' && event.key && event.key !== STORAGE_KEY) return
    listener(getSharedProducts())
  }

  window.addEventListener('storage', refresh)
  window.addEventListener(UPDATED_EVENT, refresh)

  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener(UPDATED_EVENT, refresh)
  }
}

function findProductIndex(products, id) {
  const index = products.findIndex(
    (product) => String(product.id ?? product.productId) === String(id),
  )
  if (index < 0) throw new Error('找不到对应的商品')
  return index
}

export function createSharedProduct(product) {
  const products = getSharedProducts()
  let id = `product-${Date.now()}`
  let suffix = 1
  while (products.some((item) => String(item.id ?? item.productId) === id)) {
    id = `product-${Date.now()}-${suffix}`
    suffix += 1
  }

  return writeProducts([
    ...products,
    { ...product, id, sales: 0, isActive: true, status: 'active' },
  ])
}

export function updateSharedProduct(id, product) {
  const products = getSharedProducts()
  const index = findProductIndex(products, id)
  products[index] = { ...products[index], ...product }
  return writeProducts(products)
}

export function setSharedProductStatus(id, isActive) {
  const products = getSharedProducts()
  const index = findProductIndex(products, id)
  products[index] = {
    ...products[index],
    isActive,
    status: isActive ? 'active' : 'inactive',
  }
  return writeProducts(products)
}

export function deleteSharedProduct(id) {
  const products = getSharedProducts()
  const index = findProductIndex(products, id)
  products.splice(index, 1)
  return writeProducts(products)
}
