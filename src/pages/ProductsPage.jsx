import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/authApi'
import {
    checkIsAdmin,
    createProduct,
    deleteProduct,
    fetchCategories,
    fetchProducts,
    updateProduct,
} from '../api/productsApi'
import { CategoryManagerModal } from '../components/CategoryManagerModal'
import { ProductFormModal } from '../components/ProductFormModal'
import { useAuth } from '../context/authContext'

const INITIAL_FILTERS = {
    search: '',
    category: '',
    in_stock: '',
    ordering: '-created_at',
}

function formatCurrency(value) {
    const num = Number(value)
    if (Number.isNaN(num)) return value
    return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
    }).format(num)
}

function formatDate(isoString) {
    if (!isoString) return '—'
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return isoString
    return date.toLocaleString()
}

function ProductImage({ src, alt }) {
    const [failed, setFailed] = useState(false)

    if (!src || failed) {
        return (
            <div className="product-image-placeholder" aria-hidden="true">
                <span>No image</span>
            </div>
        )
    }

    return (
        <img
            src={src}
            alt={alt}
            className="product-image"
            loading="lazy"
            onError={() => setFailed(true)}
        />
    )
}

export function ProductsPage({ navigate }) {
    const { user, isAuthenticated } = useAuth()
    const isSeller = Boolean(user?.groups?.includes('seller'))

    const [isAdmin, setIsAdmin] = useState(false)
    const [categories, setCategories] = useState([])
    const [products, setProducts] = useState([])
    const [filters, setFilters] = useState(INITIAL_FILTERS)
    const [appliedSearch, setAppliedSearch] = useState('')
    const [viewMode, setViewMode] = useState('all')
    const [reloadTick, setReloadTick] = useState(0)

    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    const [formModalState, setFormModalState] = useState({ open: false, product: null })
    const [detailProduct, setDetailProduct] = useState(null)
    const [deleteTarget, setDeleteTarget] = useState(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)

    const canCreate = isAdmin || isSeller
    const showMine = canCreate && viewMode === 'mine'

    const canManageProduct = useCallback(
        (product) => isAdmin || (isSeller && product.seller === user?.id),
        [isAdmin, isSeller, user?.id],
    )

    useEffect(() => {
        let active = true
        if (!isAuthenticated) {
            return () => {
                active = false
            }
        }

        checkIsAdmin().then((adminResult) => {
            if (active) {
                setIsAdmin(adminResult)
            }
        })

        return () => {
            active = false
        }
    }, [isAuthenticated])

    const effectiveIsAdmin = isAuthenticated ? isAdmin : false

    const reloadCategories = useCallback(async () => {
        try {
            const list = await fetchCategories()
            setCategories(list)
        } catch {
            // Keep existing categories if reload fails.
        }
    }, [])

    useEffect(() => {
        let active = true
        fetchCategories()
            .then((list) => {
                if (active) setCategories(list)
            })
            .catch(() => {
                if (active) setCategories([])
            })
        return () => {
            active = false
        }
    }, [isAuthenticated, reloadTick])

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setAppliedSearch(filters.search.trim())
        }, 250)
        return () => window.clearTimeout(timer)
    }, [filters.search])

    useEffect(() => {
        let active = true

        const queryParams = {
            search: appliedSearch,
            category: filters.category,
            in_stock: filters.in_stock,
            ordering: filters.ordering,
        }

        fetchProducts(queryParams, { mine: showMine })
            .then((list) => {
                if (active) {
                    setProducts(list)
                    setError('')
                    setIsLoading(false)
                }
            })
            .catch((err) => {
                if (active) {
                    setProducts([])
                    setError(
                        err instanceof ApiError
                            ? err.message
                            : 'Could not load products from the Django API.',
                    )
                    setIsLoading(false)
                }
            })

        return () => {
            active = false
        }
    }, [appliedSearch, filters.category, filters.in_stock, filters.ordering, showMine, reloadTick])

    function triggerReload() {
        setIsLoading(true)
        setReloadTick((prev) => prev + 1)
    }

    function handleFilterChange(event) {
        const { name, value } = event.target
        setIsLoading(true)
        setFilters((prev) => ({ ...prev, [name]: value }))
    }

    function handleClearFilters() {
        setIsLoading(true)
        setFilters(INITIAL_FILTERS)
        setAppliedSearch('')
    }

    function handleSwitchView(nextMode) {
        if (nextMode === viewMode) return
        setIsLoading(true)
        setViewMode(nextMode)
    }

    async function handleSaveProduct(formPayload) {
        if (formModalState.product) {
            const updated = await updateProduct(formModalState.product.id, formPayload)
            setNotice(`Updated "${updated.name}".`)
        } else {
            const created = await createProduct(formPayload)
            setNotice(`Created "${created.name}".`)
        }
        setFormModalState({ open: false, product: null })
        triggerReload()
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) return
        setIsDeleting(true)
        setError('')
        try {
            await deleteProduct(deleteTarget.id)
            setNotice(`Deleted "${deleteTarget.name}".`)
            if (detailProduct?.id === deleteTarget.id) {
                setDetailProduct(null)
            }
            setDeleteTarget(null)
            triggerReload()
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not delete the product.')
            setDeleteTarget(null)
        } finally {
            setIsDeleting(false)
        }
    }

    const hasActiveFilters = Boolean(
        filters.search || filters.category || filters.in_stock || filters.ordering !== '-created_at',
    )

    return (
        <section className="products-page" aria-labelledby="products-heading">
            <div className="products-header">
                <div>
                    <p className="eyebrow">Catalog</p>
                    <h1 id="products-heading">Products</h1>
                    <p className="subtitle">
                        Browse products from the Django backend
                        {canCreate
                            ? ` · ${effectiveIsAdmin ? 'Admin access (full CRUD)' : 'Seller access (manage your products)'}`
                            : isAuthenticated
                              ? ' · Read-only access (ask an admin for the seller group to add products)'
                              : ''}
                    </p>
                </div>

                <div className="products-header-actions">
                    {effectiveIsAdmin ? (
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setIsCategoryModalOpen(true)}
                        >
                            Manage categories
                        </button>
                    ) : null}
                    {canCreate ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                                setNotice('')
                                setFormModalState({ open: true, product: null })
                            }}
                        >
                            + Add product
                        </button>
                    ) : !isAuthenticated ? (
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => navigate('/login')}
                        >
                            Sign in to manage
                        </button>
                    ) : null}
                </div>
            </div>

            {canCreate ? (
                <div className="tab-group" role="tablist" aria-label="Product view">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'all'}
                        className={`tab-btn${viewMode === 'all' ? ' active' : ''}`}
                        onClick={() => handleSwitchView('all')}
                    >
                        All products
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'mine'}
                        className={`tab-btn${viewMode === 'mine' ? ' active' : ''}`}
                        onClick={() => handleSwitchView('mine')}
                    >
                        My products
                    </button>
                </div>
            ) : null}

            {notice ? (
                <div className="alert alert-success alert-dismissible" role="status">
                    <span>{notice}</span>
                    <button
                        type="button"
                        className="alert-close"
                        onClick={() => setNotice('')}
                        aria-label="Dismiss notification"
                    >
                        &times;
                    </button>
                </div>
            ) : null}

            {error ? (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            ) : null}

            <div className="filter-bar">
                <div className="field filter-search">
                    <label htmlFor="products-search">Search</label>
                    <input
                        id="products-search"
                        name="search"
                        type="search"
                        value={filters.search}
                        onChange={handleFilterChange}
                        placeholder="Search by name, SKU, or description..."
                    />
                </div>

                <div className="field">
                    <label htmlFor="products-category">Category</label>
                    <select
                        id="products-category"
                        name="category"
                        value={filters.category}
                        onChange={handleFilterChange}
                    >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="field">
                    <label htmlFor="products-stock">Availability</label>
                    <select
                        id="products-stock"
                        name="in_stock"
                        value={filters.in_stock}
                        onChange={handleFilterChange}
                    >
                        <option value="">All stock states</option>
                        <option value="true">In stock</option>
                        <option value="false">Out of stock</option>
                    </select>
                </div>

                <div className="field">
                    <label htmlFor="products-ordering">Sort by</label>
                    <select
                        id="products-ordering"
                        name="ordering"
                        value={filters.ordering}
                        onChange={handleFilterChange}
                    >
                        <option value="-created_at">Newest first</option>
                        <option value="created_at">Oldest first</option>
                        <option value="price">Price: Low to High</option>
                        <option value="-price">Price: High to Low</option>
                        <option value="name">Name: A to Z</option>
                        <option value="-name">Name: Z to A</option>
                        <option value="-stock_quantity">Stock: High to Low</option>
                    </select>
                </div>

                {hasActiveFilters ? (
                    <button
                        type="button"
                        className="btn btn-secondary filter-reset-btn"
                        onClick={handleClearFilters}
                    >
                        Clear
                    </button>
                ) : null}
            </div>

            {isLoading ? (
                <div className="products-state-card" aria-live="polite">
                    <div className="spinner" aria-hidden="true" />
                    <p className="subtitle">Loading products...</p>
                </div>
            ) : products.length === 0 ? (
                <div className="products-state-card">
                    <h2>No products found</h2>
                    <p className="subtitle">
                        {hasActiveFilters
                            ? 'Try adjusting or clearing your search filters.'
                            : showMine
                              ? "You haven't created any products yet."
                              : 'There are no products available yet.'}
                    </p>
                    {canCreate && !hasActiveFilters ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setFormModalState({ open: true, product: null })}
                        >
                            + Add your first product
                        </button>
                    ) : null}
                </div>
            ) : (
                <div className="product-grid">
                    {products.map((product) => {
                        const manageable = canManageProduct(product)
                        const hasDiscount =
                            product.discount_price !== null &&
                            product.discount_price !== undefined &&
                            product.discount_price !== ''

                        return (
                            <article key={product.id} className="product-card">
                                <div className="product-image-wrap">
                                    <ProductImage src={product.image_url} alt={product.name} />
                                    <div className="product-badges">
                                        {!product.is_active ? (
                                            <span className="badge badge-inactive">Inactive</span>
                                        ) : null}
                                        <span
                                            className={`badge ${
                                                product.in_stock ? 'badge-verified' : 'badge-pending'
                                            }`}
                                        >
                                            {product.in_stock
                                                ? `In stock (${product.stock_quantity})`
                                                : 'Out of stock'}
                                        </span>
                                    </div>
                                </div>

                                <div className="product-body">
                                    <div className="product-meta">
                                        <span className="product-category">
                                            {product.category_name || 'Uncategorized'}
                                        </span>
                                        <span className="product-sku">{product.sku}</span>
                                    </div>

                                    <h2 className="product-title">{product.name}</h2>

                                    {product.description ? (
                                        <p className="product-description">{product.description}</p>
                                    ) : (
                                        <p className="product-description product-description-empty">
                                            No description provided.
                                        </p>
                                    )}

                                    <div className="product-price-row">
                                        {hasDiscount ? (
                                            <>
                                                <span className="product-price">
                                                    {formatCurrency(product.discount_price)}
                                                </span>
                                                <span className="product-price-old">
                                                    {formatCurrency(product.price)}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="product-price">
                                                {formatCurrency(product.price)}
                                            </span>
                                        )}
                                    </div>

                                    {effectiveIsAdmin && product.seller_email ? (
                                        <p className="product-seller">
                                            Seller: {product.seller_email}
                                        </p>
                                    ) : null}
                                </div>

                                <div className="product-card-actions">
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => setDetailProduct(product)}
                                    >
                                        Details
                                    </button>
                                    {manageable ? (
                                        <>
                                            <button
                                                type="button"
                                                className="btn btn-primary btn-sm"
                                                onClick={() => {
                                                    setNotice('')
                                                    setFormModalState({ open: true, product })
                                                }}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                onClick={() => setDeleteTarget(product)}
                                            >
                                                Delete
                                            </button>
                                        </>
                                    ) : null}
                                </div>
                            </article>
                        )
                    })}
                </div>
            )}

            {formModalState.open ? (
                <ProductFormModal
                    product={formModalState.product}
                    categories={categories}
                    onSave={handleSaveProduct}
                    onClose={() => setFormModalState({ open: false, product: null })}
                />
            ) : null}

            {isCategoryModalOpen ? (
                <CategoryManagerModal
                    categories={categories}
                    onCategoriesChanged={async () => {
                        await reloadCategories()
                        triggerReload()
                    }}
                    onClose={() => setIsCategoryModalOpen(false)}
                />
            ) : null}

            {detailProduct ? (
                <div
                    className="modal-overlay"
                    role="presentation"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setDetailProduct(null)
                        }
                    }}
                >
                    <div
                        className="modal-card modal-card-wide"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="detail-modal-heading"
                    >
                        <div className="modal-header">
                            <div>
                                <p className="eyebrow">
                                    {detailProduct.category_name || 'Uncategorized'}
                                </p>
                                <h2 id="detail-modal-heading">{detailProduct.name}</h2>
                            </div>
                            <button
                                type="button"
                                className="icon-close-btn"
                                onClick={() => setDetailProduct(null)}
                                aria-label="Close modal"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="detail-image-wrap">
                            <ProductImage
                                src={detailProduct.image_url}
                                alt={detailProduct.name}
                            />
                        </div>

                        <dl className="profile-grid">
                            <div className="profile-item">
                                <dt>SKU</dt>
                                <dd>{detailProduct.sku}</dd>
                            </div>
                            <div className="profile-item">
                                <dt>Price</dt>
                                <dd>
                                    {detailProduct.discount_price !== null &&
                                    detailProduct.discount_price !== undefined &&
                                    detailProduct.discount_price !== '' ? (
                                        <>
                                            {formatCurrency(detailProduct.discount_price)}{' '}
                                            <span className="product-price-old">
                                                {formatCurrency(detailProduct.price)}
                                            </span>
                                        </>
                                    ) : (
                                        formatCurrency(detailProduct.price)
                                    )}
                                </dd>
                            </div>
                            <div className="profile-item">
                                <dt>Stock</dt>
                                <dd>
                                    {detailProduct.stock_quantity} (
                                    {detailProduct.in_stock ? 'In stock' : 'Out of stock'})
                                </dd>
                            </div>
                            <div className="profile-item">
                                <dt>Status</dt>
                                <dd>{detailProduct.is_active ? 'Active' : 'Inactive'}</dd>
                            </div>
                            <div className="profile-item">
                                <dt>Seller</dt>
                                <dd>{detailProduct.seller_email || '—'}</dd>
                            </div>
                            <div className="profile-item">
                                <dt>Updated</dt>
                                <dd>{formatDate(detailProduct.updated_at)}</dd>
                            </div>
                        </dl>

                        {detailProduct.description ? (
                            <p className="detail-description">{detailProduct.description}</p>
                        ) : null}

                        <div className="form-actions">
                            {canManageProduct(detailProduct) ? (
                                <>
                                    <button
                                        type="button"
                                        className="btn btn-danger"
                                        onClick={() => setDeleteTarget(detailProduct)}
                                    >
                                        Delete
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={() => {
                                            const target = detailProduct
                                            setDetailProduct(null)
                                            setFormModalState({ open: true, product: target })
                                        }}
                                    >
                                        Edit product
                                    </button>
                                </>
                            ) : null}
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => setDetailProduct(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {deleteTarget ? (
                <div
                    className="modal-overlay"
                    role="presentation"
                    onClick={(event) => {
                        if (event.target === event.currentTarget && !isDeleting) {
                            setDeleteTarget(null)
                        }
                    }}
                >
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-modal-heading"
                    >
                        <div className="card-header">
                            <p className="eyebrow">Confirm deletion</p>
                            <h2 id="delete-modal-heading">Delete &ldquo;{deleteTarget.name}&rdquo;?</h2>
                            <p className="subtitle">
                                This will permanently remove SKU <strong>{deleteTarget.sku}</strong>{' '}
                                from the Django database. This action cannot be undone.
                            </p>
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => setDeleteTarget(null)}
                                disabled={isDeleting}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="btn btn-danger"
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                            >
                                {isDeleting ? 'Deleting...' : 'Delete product'}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    )
}
