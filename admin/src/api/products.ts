import {
  createSharedProduct,
  deleteSharedProduct,
  getSharedProducts,
  setSharedProductStatus,
  subscribeToSharedProducts,
  updateSharedProduct,
  type SharedProduct,
} from '../../../src/shared/products.store'

export interface AdminProduct extends SharedProduct {
  category?: unknown
  categoryName?: unknown
  price?: number | string
  salePrice?: number | string
  stock?: number | string
  description?: string
  inventory?: number | string
  image?: unknown
  cover?: unknown
  thumbnail?: unknown
  status?: unknown
  isActive?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAdminProduct(value: unknown): value is AdminProduct {
  if (!isRecord(value)) return false

  const id = value.id ?? value.productId
  return (
    (typeof id === 'string' || typeof id === 'number') &&
    (typeof value.name === 'string' || typeof value.title === 'string')
  )
}

const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
const productsEndpoint = `${apiBase}/products`
const uploadEndpoint = import.meta.env.VITE_UPLOAD_URL || `${apiBase}/upload`
const useDemoApi =
  !import.meta.env.VITE_API_BASE_URL &&
  (import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true')

async function createDemoImageUrl(file: File): Promise<string> {
  let bitmap: ImageBitmap | null = null
  let imageElement: HTMLImageElement | null = null
  let objectUrl: string | null = null

  try {
    try {
      bitmap = await createImageBitmap(file)
    } catch {
      objectUrl = URL.createObjectURL(file)
      imageElement = new Image()
      imageElement.src = objectUrl
      try {
        await imageElement.decode()
      } catch {
        throw new Error('图片无法解码，请选择有效的图片文件')
      }
    }

    const imageWidth = bitmap?.width ?? imageElement?.naturalWidth ?? 0
    const imageHeight = bitmap?.height ?? imageElement?.naturalHeight ?? 0
    if (!imageWidth || !imageHeight) {
      throw new Error('图片尺寸无效，请选择有效的图片文件')
    }

    const maxDimension = 1200
    const scale = Math.min(1, maxDimension / Math.max(imageWidth, imageHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(imageWidth * scale))
    canvas.height = Math.max(1, Math.round(imageHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('当前浏览器无法处理图片')

    if (bitmap) context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    else if (imageElement) context.drawImage(imageElement, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result)
        else reject(new Error('图片压缩失败，请重试'))
      }, 'image/jpeg', 0.8)
    })

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('无法读取压缩后的图片'))
      }
      reader.onerror = () => reject(new Error('无法读取压缩后的图片'))
      reader.readAsDataURL(blob)
    })
  } finally {
    bitmap?.close()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

async function request(url: string, options: RequestInit = {}): Promise<unknown> {
  const response = await fetch(url, options)
  if (!response.ok) {
    throw new Error(`请求失败：${response.status} ${response.statusText}`)
  }
  if (response.status === 204) return undefined

  return response.json()
}

export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  if (useDemoApi) return getSharedProducts()

  const payload = await request(productsEndpoint)
  const candidate =
    isRecord(payload) && 'data' in payload
      ? payload.data
      : isRecord(payload) && 'products' in payload
        ? payload.products
        : payload

  if (!Array.isArray(candidate) || !candidate.every(isAdminProduct)) {
    throw new Error('商品接口返回了无效的数据格式')
  }

  return candidate
}

export function subscribeAdminProducts(
  listener: (products: AdminProduct[]) => void,
): () => void {
  if (!useDemoApi) return () => {}
  return subscribeToSharedProducts(listener)
}

export interface AdminProductPayload {
  name: string
  category: string
  price: number
  stock: number
  image: string
  description: string
}

export async function createAdminProduct(product: AdminProductPayload): Promise<void> {
  if (useDemoApi) {
    createSharedProduct(product)
    return
  }

  await request(productsEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  })
}

export async function updateAdminProduct(
  id: string,
  product: AdminProductPayload,
): Promise<void> {
  if (useDemoApi) {
    updateSharedProduct(id, product)
    return
  }

  await request(`${productsEndpoint}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  })
}

export async function setAdminProductStatus(
  id: string,
  isActive: boolean,
): Promise<void> {
  if (useDemoApi) {
    setSharedProductStatus(id, isActive)
    return
  }

  await request(`${productsEndpoint}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  })
}

export async function deleteAdminProduct(id: string): Promise<void> {
  if (useDemoApi) {
    deleteSharedProduct(id)
    return
  }

  await request(`${productsEndpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function uploadAdminProductImage(file: File): Promise<string> {
  if (useDemoApi && !import.meta.env.VITE_UPLOAD_URL) return createDemoImageUrl(file)

  const formData = new FormData()
  formData.append('file', file)

  const payload = await request(uploadEndpoint, {
    method: 'POST',
    body: formData,
  })
  const data = isRecord(payload) ? payload.data : undefined
  const imageUrl =
    typeof payload === 'string'
      ? payload
      : isRecord(payload)
        ? payload.url ??
          payload.imageUrl ??
          (isRecord(data) ? data.url ?? data.imageUrl : data)
        : undefined

  if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
    throw new Error('图片上传成功，但服务器没有返回图片地址')
  }

  return imageUrl
}
