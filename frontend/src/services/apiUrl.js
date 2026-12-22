const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')

export function apiUrl(path) {
  const apiPath = `/${path.replace(/^\/+/, '')}`
  return apiBaseUrl ? `${apiBaseUrl}${apiPath}` : apiPath
}
