import {
    API_BASE,
    ApiError,
    authenticatedRequest,
    hasStoredTokens,
    request,
} from './authApi'

function resolveProductsBase() {
    if (import.meta.env.VITE_PRODUCTS_API_BASE_URL) {
        return import.meta.env.VITE_PRODUCTS_API_BASE_URL.replace(/\/+$/, '')
    }
    return API_BASE.replace(/\/auth$/, '/products')
}

export const PRODUCTS_API_BASE = resolveProductsBase()

function normalizeListResponse(data) {
    if (Array.isArray(data)) return data
    if (data && Array.isArray(data.results)) return data.results
    return []
}

function buildQueryString(params = {}) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '') continue
        query.set(key, String(value))
    }
    const qs = query.toString()
    return qs ? `?${qs}` : ''
}

function productsRequest(path, options = {}, { preferAuth = false } = {}) {
    if (preferAuth && hasStoredTokens()) {
        return authenticatedRequest(path, {
            ...options,
            baseUrl: PRODUCTS_API_BASE,
        })
    }
    return request(path, {
        ...options,
        baseUrl: PRODUCTS_API_BASE,
    })
}

export async function checkIsAdmin() {
    if (!hasStoredTokens()) return false
    try {
        await authenticatedRequest('/groups/', { method: 'GET' })
        return true
    } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            return false
        }
        return false
    }
}

export async function fetchCategories() {
    const data = await productsRequest('/categories/', { method: 'GET' }, { preferAuth: true })
    return normalizeListResponse(data)
}

export async function createCategory({ name, description = '', is_active = true }) {
    return authenticatedRequest('/categories/', {
        method: 'POST',
        baseUrl: PRODUCTS_API_BASE,
        body: {
            name: name.trim(),
            description: description.trim(),
            is_active: Boolean(is_active),
        },
    })
}

export async function updateCategory(id, { name, description, is_active }) {
    const body = {}
    if (name !== undefined) body.name = name.trim()
    if (description !== undefined) body.description = description.trim()
    if (is_active !== undefined) body.is_active = Boolean(is_active)

    return authenticatedRequest(`/categories/${id}/`, {
        method: 'PATCH',
        baseUrl: PRODUCTS_API_BASE,
        body,
    })
}

export async function deleteCategory(id) {
    return authenticatedRequest(`/categories/${id}/`, {
        method: 'DELETE',
        baseUrl: PRODUCTS_API_BASE,
    })
}

export async function fetchProducts(params = {}, { mine = false } = {}) {
    const qs = buildQueryString(params)
    if (mine) {
        const data = await authenticatedRequest(`/my/${qs}`, {
            method: 'GET',
            baseUrl: PRODUCTS_API_BASE,
        })
        return normalizeListResponse(data)
    }

    const data = await productsRequest(`/${qs}`, { method: 'GET' }, { preferAuth: true })
    return normalizeListResponse(data)
}

export async function fetchProduct(id) {
    return productsRequest(`/${id}/`, { method: 'GET' }, { preferAuth: true })
}

function serializeProductPayload(payload) {
    const discountRaw =
        payload.discount_price === '' || payload.discount_price === null || payload.discount_price === undefined
            ? null
            : String(payload.discount_price).trim()

    return {
        name: payload.name.trim(),
        sku: payload.sku.trim(),
        category: payload.category === '' || payload.category === null ? null : Number(payload.category),
        description: (payload.description || '').trim(),
        price: String(payload.price).trim(),
        discount_price: discountRaw,
        stock_quantity: Number(payload.stock_quantity || 0),
        image_url: (payload.image_url || '').trim(),
        is_active: Boolean(payload.is_active),
    }
}

export async function createProduct(payload) {
    return authenticatedRequest('/', {
        method: 'POST',
        baseUrl: PRODUCTS_API_BASE,
        body: serializeProductPayload(payload),
    })
}

export async function updateProduct(id, payload) {
    return authenticatedRequest(`/${id}/`, {
        method: 'PATCH',
        baseUrl: PRODUCTS_API_BASE,
        body: serializeProductPayload(payload),
    })
}

export async function deleteProduct(id) {
    return authenticatedRequest(`/${id}/`, {
        method: 'DELETE',
        baseUrl: PRODUCTS_API_BASE,
    })
}
