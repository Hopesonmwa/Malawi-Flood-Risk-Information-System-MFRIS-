const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

export async function apiRequest(path, options = {}) {
  if (!apiBaseUrl) {
    throw new Error('The MFRIS API is not configured. Set VITE_API_BASE_URL when the Laravel service is ready.')
  }

  const response = await fetch(new URL(path, apiBaseUrl), {
    ...options,
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    throw new Error(`MFRIS API request failed (${response.status}).`)
  }

  return response.json()
}

export async function requestAssessment() {
  throw new Error('The assessment API endpoint has not been defined.')
}