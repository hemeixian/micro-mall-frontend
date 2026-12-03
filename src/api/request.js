import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'token'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
})

request.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

function responseErrorMessage(error) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : '请求失败，请稍后重试'
  }

  if (error.response) {
    const data = error.response.data
    const message =
      typeof data === 'object' && data !== null
        ? data.message ?? data.msg ?? data.error
        : data

    if (typeof message === 'string' && message.trim()) return message
    return `请求失败（${error.response.status}）`
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return '请求超时，请稍后重试'
  }
  if (error.request) return '网络连接失败，请检查网络后重试'
  return error.message || '请求失败，请稍后重试'
}

request.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(new Error(responseErrorMessage(error))),
)

export default request