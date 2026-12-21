const API_BASE = (
    import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/auth'
).replace(/\/+$/, '')

const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'

export class ApiError extends Error {
    constructor(message, { status = 0, fieldErrors = {}, raw = null } = {}) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.fieldErrors = fieldErrors
        this.raw = raw
    }
}

export function getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setTokens({ access, refresh }) {
    if (access) {
        localStorage.setItem(ACCESS_TOKEN_KEY, access)
    }
    if (refresh) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
    }
}

export function clearTokens() {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
}

export function hasStoredTokens() {
    return Boolean(getAccessToken() || getRefreshToken())
}

function formatErrorValue(value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item)).join(' ')
    }
    if (typeof value === 'string') {
        return value
    }
    if (value && typeof value === 'object') {
        return Object.values(value).map(formatErrorValue).join(' ')
    }
    return String(value)
}

function parseApiError(data, status) {
    if (!data || typeof data !== 'object') {
        return new ApiError(
            status === 0
                ? `Unable to reach the Django API at ${API_BASE}. Make sure the server is running.`
                : `Request failed with status ${status}.`,
            { status },
        )
    }

    const fieldErrors = {}
    let message = ''

    if (typeof data.detail === 'string') {
        message = data.detail
    } else if (typeof data.message === 'string') {
        message = data.message
    }

    for (const [key, value] of Object.entries(data)) {
        if (key === 'detail' || key === 'message') continue
        const formatted = formatErrorValue(value)
        if (key === 'non_field_errors') {
            message = message ? `${message} ${formatted}` : formatted
        } else {
            fieldErrors[key] = formatted
        }
    }

    if (!message) {
        const firstFieldError = Object.values(fieldErrors)[0]
        message = firstFieldError || `Request failed with status ${status}.`
    }

    return new ApiError(message, { status, fieldErrors, raw: data })
}

export async function request(path, { method = 'GET', body, token, baseUrl = API_BASE } = {}) {
    const headers = {}
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json'
    }
    if (token) {
        headers.Authorization = `Bearer ${token}`
    }

    let response
    try {
        response = await fetch(`${baseUrl}${path}`, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        })
    } catch {
        throw new ApiError(
            `Unable to reach the Django API at ${baseUrl}. Make sure the server is running.`,
            { status: 0 },
        )
    }

    const text = await response.text()
    let data = null
    if (text) {
        try {
            data = JSON.parse(text)
        } catch {
            data = null
        }
    }

    if (!response.ok) {
        throw parseApiError(data, response.status)
    }

    return data
}

let refreshPromise = null

export async function refreshAccessToken() {
    const refresh = getRefreshToken()
    if (!refresh) {
        clearTokens()
        throw new ApiError('No refresh token available.', { status: 401 })
    }

    if (!refreshPromise) {
        refreshPromise = request('/token/refresh/', {
            method: 'POST',
            body: { refresh },
        })
            .then((data) => {
                setTokens({ access: data.access, refresh: data.refresh })
                return data.access
            })
            .catch((error) => {
                clearTokens()
                throw error
            })
            .finally(() => {
                refreshPromise = null
            })
    }

    return refreshPromise
}

export async function authenticatedRequest(path, options = {}) {
    let token = getAccessToken()
    if (!token) {
        token = await refreshAccessToken()
    }

    try {
        return await request(path, { ...options, token })
    } catch (error) {
        if (error instanceof ApiError && error.status === 401 && getRefreshToken()) {
            const nextToken = await refreshAccessToken()
            return request(path, { ...options, token: nextToken })
        }
        throw error
    }
}

function revokeTokensBestEffort({ access, refresh }) {
    if (!access || !refresh) return
    fetch(`${API_BASE}/logout/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${access}`,
        },
        body: JSON.stringify({ refresh }),
    }).catch(() => {
        // Best-effort cleanup so unverified users don't leave active tokens behind.
    })
}

export async function registerUser({
    email,
    first_name,
    last_name,
    phone_number,
    password,
    password_confirm,
}) {
    const data = await request('/register/', {
        method: 'POST',
        body: {
            email: email.trim(),
            first_name: first_name.trim(),
            last_name: last_name.trim(),
            phone_number: phone_number.trim(),
            password,
            password_confirm,
        },
    })

    if (data?.user?.is_email_verified) {
        setTokens({ access: data.access, refresh: data.refresh })
        return { ...data, verificationRequired: false }
    }

    clearTokens()
    revokeTokensBestEffort({ access: data?.access, refresh: data?.refresh })
    return { ...data, verificationRequired: true }
}

export async function loginUser({ email, password }) {
    const data = await request('/login/', {
        method: 'POST',
        body: {
            email: email.trim(),
            password,
        },
    })

    if (!data?.user?.is_email_verified) {
        clearTokens()
        revokeTokensBestEffort({ access: data?.access, refresh: data?.refresh })
        return { ...data, verificationRequired: true }
    }

    setTokens({ access: data.access, refresh: data.refresh })
    return { ...data, verificationRequired: false }
}

export async function fetchProfile() {
    return authenticatedRequest('/me/', { method: 'GET' })
}

export async function updateProfile({ first_name, last_name, phone_number, bio }) {
    return authenticatedRequest('/me/', {
        method: 'PATCH',
        body: {
            first_name: first_name.trim(),
            last_name: last_name.trim(),
            phone_number: phone_number.trim(),
            bio: bio.trim(),
        },
    })
}

export async function verifyEmail({ uid, token }) {
    return request('/verify-email/', {
        method: 'POST',
        body: {
            uid: uid.trim(),
            token: token.trim(),
        },
    })
}

export async function resendVerificationEmail(email) {
    return request('/resend-verification/', {
        method: 'POST',
        body: {
            email: email.trim(),
        },
    })
}

export async function requestPasswordReset(email) {
    return request('/password-reset/', {
        method: 'POST',
        body: {
            email: email.trim(),
        },
    })
}

export async function confirmPasswordReset({
    uid,
    token,
    new_password,
    new_password_confirm,
}) {
    return request('/password-reset/confirm/', {
        method: 'POST',
        body: {
            uid: uid.trim(),
            token: token.trim(),
            new_password,
            new_password_confirm,
        },
    })
}

export async function logoutUser() {
    let serverRevoked = false
    let message = 'You have been signed out.'

    const initialRefresh = getRefreshToken()
    if (initialRefresh) {
        try {
            let token = getAccessToken()
            if (!token) {
                token = await refreshAccessToken()
            }

            const sendLogout = async (accessToken) => {
                const currentRefresh = getRefreshToken()
                if (!currentRefresh) return null
                return request('/logout/', {
                    method: 'POST',
                    token: accessToken,
                    body: { refresh: currentRefresh },
                })
            }

            let data
            try {
                data = await sendLogout(token)
            } catch (error) {
                if (error instanceof ApiError && error.status === 401 && getRefreshToken()) {
                    const nextToken = await refreshAccessToken()
                    data = await sendLogout(nextToken)
                } else {
                    throw error
                }
            }

            serverRevoked = true
            if (data?.message) {
                message = data.message
            }
        } catch (error) {
            if (error instanceof ApiError && error.status === 0) {
                message =
                    'Signed out on this device. Could not reach the Django server to blacklist the refresh token.'
            } else {
                message =
                    'Signed out on this device. Your server session had already expired or was revoked.'
            }
        }
    }

    clearTokens()
    return { serverRevoked, message }
}

export async function googleSocialLogin(idToken) {
    const data = await request('/social/google/', {
        method: 'POST',
        body: { id_token: idToken },
    })
    setTokens({ access: data.access, refresh: data.refresh })
    return data
}

export async function githubSocialLogin({ code, redirect_uri }) {
    const data = await request('/social/github/', {
        method: 'POST',
        body: {
            code: code.trim(),
            ...(redirect_uri ? { redirect_uri } : {}),
        },
    })
    setTokens({ access: data.access, refresh: data.refresh })
    return data
}

export { API_BASE }
