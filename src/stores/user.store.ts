import { defineStore } from 'pinia'

const ACCOUNTS_STORAGE_KEY = 'micro-mall-demo-accounts-v1'
const SESSION_STORAGE_KEY = 'micro-mall-demo-session-v1'
const USER_DATA_STORAGE_KEY = 'micro-mall-user-data-v1'

export interface UserProfile {
  id: string
  email: string
  nickname: string
  avatarUrl: string
}

export interface UserAddress {
  id: string
  name: string
  phone: string
  region: string
  detail: string
  isDefault: boolean
}

interface DemoAccount extends UserProfile {
  salt: string
  passwordHash: string
}

interface UserData {
  addresses: UserAddress[]
  favoriteProductIds: string[]
  notificationsEnabled: boolean
}

const emptyUserData = (): UserData => ({
  addresses: [],
  favoriteProductIds: [],
  notificationsEnabled: true,
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isUserProfile(value: unknown): value is UserProfile {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.avatarUrl === 'string'
  )
}

function isDemoAccount(value: unknown): value is DemoAccount {
  return (
    isUserProfile(value) &&
    isRecord(value) &&
    typeof value.salt === 'string' &&
    typeof value.passwordHash === 'string'
  )
}

function isUserAddress(value: unknown): value is UserAddress {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.region === 'string' &&
    typeof value.detail === 'string' &&
    typeof value.isDefault === 'boolean'
  )
}

function isUserData(value: unknown): value is UserData {
  return (
    isRecord(value) &&
    Array.isArray(value.addresses) &&
    value.addresses.every(isUserAddress) &&
    Array.isArray(value.favoriteProductIds) &&
    value.favoriteProductIds.every((id) => typeof id === 'string') &&
    typeof value.notificationsEnabled === 'boolean'
  )
}

function parseStoredJson(key: string): unknown {
  let serialized: string | null
  try {
    serialized = window.localStorage.getItem(key)
  } catch {
    throw new Error('浏览器本地存储不可用，请检查浏览器设置')
  }
  if (!serialized) return null

  try {
    return JSON.parse(serialized)
  } catch {
    throw new Error('本地账号数据格式无效')
  }
}

function readAccounts(): DemoAccount[] {
  const value = parseStoredJson(ACCOUNTS_STORAGE_KEY)
  if (value === null) return []
  if (!Array.isArray(value) || !value.every(isDemoAccount)) {
    throw new Error('本地账号数据损坏，无法读取')
  }
  return value
}

function readSession(): UserProfile | null {
  const value = parseStoredJson(SESSION_STORAGE_KEY)
  if (value === null) return null
  if (!isUserProfile(value)) throw new Error('登录状态数据无效，请重新登录')
  return value
}

function readUserData(userId: string): UserData {
  const value = parseStoredJson(USER_DATA_STORAGE_KEY)
  if (value === null) return emptyUserData()
  if (!isRecord(value)) throw new Error('个人中心数据格式无效')
  const data = value[userId]
  if (data === undefined) return emptyUserData()
  if (!isUserData(data)) throw new Error('个人中心数据损坏，无法读取')
  return data
}

function writeStoredJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    throw new Error('本地数据保存失败，请检查浏览器存储空间')
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function createSalt(): string {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('当前浏览器不支持安全的演示账号注册')
  }
  return bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(16)))
}

async function hashPassword(salt: string, password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('当前浏览器不支持账号验证，请使用最新版浏览器')
  }
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data)
  return bytesToHex(new Uint8Array(digest))
}

function createId(prefix: string): string {
  return `${prefix}-${createSalt()}`
}

function profileFromAccount(account: DemoAccount): UserProfile {
  return {
    id: account.id,
    email: account.email,
    nickname: account.nickname,
    avatarUrl: account.avatarUrl,
  }
}

function persistUserData(userId: string, data: UserData): void {
  const current = parseStoredJson(USER_DATA_STORAGE_KEY)
  if (current !== null && !isRecord(current)) {
    throw new Error('个人中心数据格式无效')
  }
  writeStoredJson(USER_DATA_STORAGE_KEY, {
    ...(isRecord(current) ? current : {}),
    [userId]: data,
  })
}

const initialUser = typeof window === 'undefined' ? null : readSession()
const initialUserData =
  typeof window === 'undefined' || !initialUser ? emptyUserData() : readUserData(initialUser.id)

export const useUserStore = defineStore('user', {
  state: () => ({
    user: initialUser,
    addresses: [...initialUserData.addresses],
    favoriteProductIds: [...initialUserData.favoriteProductIds],
    notificationsEnabled: initialUserData.notificationsEnabled,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async register(email: string, nickname: string, password: string): Promise<void> {
      const normalizedEmail = email.trim().toLocaleLowerCase()
      const normalizedNickname = nickname.trim()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('请输入有效的邮箱地址')
      }
      if (normalizedNickname.length < 2 || normalizedNickname.length > 30) {
        throw new Error('昵称需为 2 到 30 个字符')
      }
      if (password.length < 8) throw new Error('密码至少需要 8 位')

      const accounts = readAccounts()
      if (accounts.some((account) => account.email === normalizedEmail)) {
        throw new Error('该邮箱已注册，请直接登录')
      }

      const salt = createSalt()
      const account: DemoAccount = {
        id: createId('user'),
        email: normalizedEmail,
        nickname: normalizedNickname,
        avatarUrl: '',
        salt,
        passwordHash: await hashPassword(salt, password),
      }
      writeStoredJson(ACCOUNTS_STORAGE_KEY, [...accounts, account])
      this.activateAccount(account)
    },

    async login(email: string, password: string): Promise<void> {
      const normalizedEmail = email.trim().toLocaleLowerCase()
      const account = readAccounts().find((item) => item.email === normalizedEmail)
      if (!account || (await hashPassword(account.salt, password)) !== account.passwordHash) {
        throw new Error('邮箱或密码不正确')
      }
      this.activateAccount(account)
    },

    activateAccount(account: DemoAccount): void {
      const profile = profileFromAccount(account)
      writeStoredJson(SESSION_STORAGE_KEY, profile)
      const data = readUserData(profile.id)
      this.user = profile
      this.addresses = [...data.addresses]
      this.favoriteProductIds = [...data.favoriteProductIds]
      this.notificationsEnabled = data.notificationsEnabled
    },

    logout(): void {
      try {
        window.localStorage.removeItem(SESSION_STORAGE_KEY)
      } catch {
        throw new Error('退出登录失败，请检查浏览器存储权限')
      }
      this.user = null
      this.addresses = []
      this.favoriteProductIds = []
      this.notificationsEnabled = true
    },

    updateProfile(nickname: string): void {
      if (!this.user) throw new Error('请先登录')
      const normalizedNickname = nickname.trim()
      if (normalizedNickname.length < 2 || normalizedNickname.length > 30) {
        throw new Error('昵称需为 2 到 30 个字符')
      }

      const accounts = readAccounts()
      const account = accounts.find((item) => item.id === this.user?.id)
      if (!account) throw new Error('找不到当前账号')
      const updatedAccount = { ...account, nickname: normalizedNickname }
      writeStoredJson(
        ACCOUNTS_STORAGE_KEY,
        accounts.map((item) => (item.id === account.id ? updatedAccount : item)),
      )
      this.activateAccount(updatedAccount)
    },

    updateAvatar(avatarUrl: string): void {
      if (!this.user) throw new Error('请先登录')
      if (avatarUrl && !/^data:image\/(?:jpeg|png|webp);base64,/.test(avatarUrl)) {
        throw new Error('头像格式无效')
      }

      const accounts = readAccounts()
      const account = accounts.find((item) => item.id === this.user?.id)
      if (!account) throw new Error('找不到当前账号')
      const updatedAccount = { ...account, avatarUrl }
      writeStoredJson(
        ACCOUNTS_STORAGE_KEY,
        accounts.map((item) => (item.id === account.id ? updatedAccount : item)),
      )
      this.activateAccount(updatedAccount)
    },

    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
      if (!this.user) throw new Error('请先登录')
      if (newPassword.length < 8) throw new Error('新密码至少需要 8 位')

      const accounts = readAccounts()
      const account = accounts.find((item) => item.id === this.user?.id)
      if (!account) throw new Error('找不到当前账号')
      if ((await hashPassword(account.salt, currentPassword)) !== account.passwordHash) {
        throw new Error('当前密码不正确')
      }

      const salt = createSalt()
      const updatedAccount = {
        ...account,
        salt,
        passwordHash: await hashPassword(salt, newPassword),
      }
      writeStoredJson(
        ACCOUNTS_STORAGE_KEY,
        accounts.map((item) => (item.id === account.id ? updatedAccount : item)),
      )
    },

    saveAddress(input: Omit<UserAddress, 'id'> & { id?: string }): void {
      if (!this.user) throw new Error('请先登录')
      if (!input.name.trim() || !input.region.trim() || !input.detail.trim()) {
        throw new Error('请完整填写收货人和地址')
      }
      if (!/^1\d{10}$/.test(input.phone.trim())) {
        throw new Error('请输入有效的 11 位手机号')
      }

      const id = input.id || createId('address')
      const address: UserAddress = {
        id,
        name: input.name.trim(),
        phone: input.phone.trim(),
        region: input.region.trim(),
        detail: input.detail.trim(),
        isDefault: Boolean(input.isDefault),
      }
      const exists = this.addresses.some((item) => item.id === id)
      if (input.id && !exists) throw new Error('找不到要编辑的地址')

      const next = exists
        ? this.addresses.map((item) => (item.id === id ? address : item))
        : [...this.addresses, address]
      const defaultId =
        address.isDefault || next.length === 1
          ? id
          : next.find((item) => item.isDefault)?.id ?? next[0]?.id
      this.addresses = next.map((item) => ({ ...item, isDefault: item.id === defaultId }))
      this.persistUserData()
    },

    deleteAddress(addressId: string): void {
      if (!this.user) throw new Error('请先登录')
      const address = this.addresses.find((item) => item.id === addressId)
      if (!address) throw new Error('找不到要删除的地址')
      this.addresses = this.addresses.filter((item) => item.id !== addressId)
      if (address.isDefault && this.addresses.length) {
        const firstAddressId = this.addresses[0]?.id
        this.addresses = this.addresses.map((item) => ({
          ...item,
          isDefault: item.id === firstAddressId,
        }))
      }
      this.persistUserData()
    },

    toggleFavorite(productId: string): void {
      if (!this.user) throw new Error('请先登录')
      if (!productId) throw new Error('商品信息无效')
      this.favoriteProductIds = this.favoriteProductIds.includes(productId)
        ? this.favoriteProductIds.filter((id) => id !== productId)
        : [...this.favoriteProductIds, productId]
      this.persistUserData()
    },

    setNotificationsEnabled(enabled: boolean): void {
      if (!this.user) throw new Error('请先登录')
      this.notificationsEnabled = enabled
      this.persistUserData()
    },

    persistUserData(): void {
      if (!this.user) throw new Error('请先登录')
      persistUserData(this.user.id, {
        addresses: this.addresses,
        favoriteProductIds: this.favoriteProductIds,
        notificationsEnabled: this.notificationsEnabled,
      })
    },
  },
})
