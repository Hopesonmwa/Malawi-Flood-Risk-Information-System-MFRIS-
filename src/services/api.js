import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

const apiClient = axios.create({
  baseURL: apiBaseUrl
    ? `${apiBaseUrl.replace(/\/+$/, '')}/`
    : undefined,
  headers: {
    Accept: 'application/json',
  },
  timeout: 15000,
})

export class ApiError extends Error {
  constructor(message, status = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function getHttpErrorMessage(status) {
  if (status === 400 || status === 422) {
    return 'The request could not be processed. Check the selected location and try again.'
  }
  if (status === 404) {
    return 'The requested MFRIS record could not be found.'
  }
  if (status >= 500) {
    return 'The MFRIS service encountered an error. Please try again later.'
  }
  return 'The MFRIS service could not complete the request. Please try again.'
}

export async function apiRequest(path, options = {}) {
  if (!apiBaseUrl) {
    throw new ApiError(
      'The MFRIS API is not configured. Set VITE_API_BASE_URL in your local environment.'
    )
  }

  try {
    const headers = { ...options.headers }
    if (options.data !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json'
    }

    const response = await apiClient.request({
      ...options,
      url: path.replace(/^\/+/, ''),
      headers,
    })
    return response.data ?? null
  } catch (error) {
    if (axios.isCancel(error)) {
      throw error
    }

    if (error instanceof ApiError) {
      throw error
    }

    if (axios.isAxiosError(error)) {
      if (error.response) {
        throw new ApiError(getHttpErrorMessage(error.response.status), error.response.status)
      }

      if (error.request) {
        throw new ApiError(
          'Could not reach the MFRIS service. Check that the backend is running and try again.'
        )
      }
    }

    throw new ApiError('An unexpected error occurred while contacting the MFRIS service.')
  }
}
