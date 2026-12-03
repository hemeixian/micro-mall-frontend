export interface AdminProfile {
  username: string
  avatarUrl: string
}

const storageKey = 'micro-mall-admin-profile'
export const adminProfileUpdatedEvent = 'admin-profile-updated'

export function readAdminProfile(): AdminProfile {
  let storedProfile: string | null
  try {
    storedProfile = localStorage.getItem(storageKey)
  } catch {
    throw new Error('无法读取本地个人资料')
  }

  if (!storedProfile) return { username: '管理员', avatarUrl: '' }

  let value: unknown
  try {
    value = JSON.parse(storedProfile)
  } catch {
    throw new Error('本地个人资料格式无效')
  }

  if (
    typeof value !== 'object' ||
    value === null ||
    !('username' in value) ||
    !('avatarUrl' in value) ||
    typeof value.username !== 'string' ||
    typeof value.avatarUrl !== 'string'
  ) {
    throw new Error('本地个人资料格式无效')
  }

  return { username: value.username, avatarUrl: value.avatarUrl }
}

export function saveAdminProfile(profile: AdminProfile): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile))
  } catch {
    throw new Error('无法保存个人资料，请检查浏览器存储空间')
  }
}
