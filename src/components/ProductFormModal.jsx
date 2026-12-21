import { useEffect, useState } from 'react'
import { ApiError } from '../api/authApi'

function buildInitialForm(product) {
    if (!product) {
        return {
            name: '',
            sku: '',
            category: '',
            price: '',
            discount_price: '',
            stock_quantity: '0',
            image_url: '',
            description: '',
            is_active: true,
        }
    }

    return {
        name: product.name || '',
        sku: product.sku || '',
        category: product.category !== null && product.category !== undefined ? String(product.category) : '',
        price: product.price !== null && product.price !== undefined ? String(product.price) : '',
        discount_price:
            product.discount_price !== null && product.discount_price !== undefined
                ? String(product.discount_price)
                : '',
        stock_quantity:
            product.stock_quantity !== null && product.stock_quantity !== undefined
                ? String(product.stock_quantity)
                : '0',
        image_url: product.image_url || '',
        description: product.description || '',
        is_active: Boolean(product.is_active),
    }
}

export function ProductFormModal({
    product,
    categories,
    onSave,
    onClose,
}) {
    const isEditing = Boolean(product)
    const [form, setForm] = useState(() => buildInitialForm(product))
    const [fieldErrors, setFieldErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === 'Escape' && !isSubmitting) {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isSubmitting, onClose])

    function handleChange(event) {
        const { name, type, value, checked } = event.target
        setForm((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }))
        setFieldErrors((prev) => ({ ...prev, [name]: '' }))
        setFormError('')
    }

    function validate() {
        const errors = {}
        if (!form.name.trim()) {
            errors.name = 'Product name is required.'
        } else if (form.name.trim().length > 200) {
            errors.name = 'Product name must be 200 characters or fewer.'
        }

        if (!form.sku.trim()) {
            errors.sku = 'SKU is required.'
        } else if (form.sku.trim().length > 64) {
            errors.sku = 'SKU must be 64 characters or fewer.'
        }

        const priceNum = Number(form.price)
        if (form.price === '' || Number.isNaN(priceNum) || priceNum < 0) {
            errors.price = 'Enter a valid price (0 or greater).'
        }

        if (form.discount_price !== '') {
            const discountNum = Number(form.discount_price)
            if (Number.isNaN(discountNum) || discountNum < 0) {
                errors.discount_price = 'Enter a valid discount price (0 or greater).'
            } else if (!Number.isNaN(priceNum) && discountNum >= priceNum) {
                errors.discount_price = 'Discount price must be less than the regular price.'
            }
        }

        const stockNum = Number(form.stock_quantity)
        if (
            form.stock_quantity === '' ||
            Number.isNaN(stockNum) ||
            !Number.isInteger(stockNum) ||
            stockNum < 0
        ) {
            errors.stock_quantity = 'Stock quantity must be a whole number (0 or greater).'
        }

        if (form.image_url.trim()) {
            try {
                const parsed = new URL(form.image_url.trim())
                if (!['http:', 'https:'].includes(parsed.protocol)) {
                    errors.image_url = 'Image URL must start with http:// or https://.'
                }
            } catch {
                errors.image_url = 'Enter a valid image URL.'
            }
        }

        return errors
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setFieldErrors({})
        setFormError('')

        const clientErrors = validate()
        if (Object.keys(clientErrors).length > 0) {
            setFieldErrors(clientErrors)
            return
        }

        setIsSubmitting(true)
        try {
            await onSave(form)
        } catch (error) {
            if (error instanceof ApiError) {
                setFieldErrors(error.fieldErrors || {})
                setFormError(error.message)
            } else {
                setFormError('Could not save the product. Please try again.')
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div
            className="modal-overlay"
            role="presentation"
            onClick={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose()
                }
            }}
        >
            <div
                className="modal-card modal-card-wide"
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-modal-heading"
            >
                <div className="modal-header">
                    <div>
                        <p className="eyebrow">{isEditing ? 'Update catalog' : 'New catalog item'}</p>
                        <h2 id="product-modal-heading">
                            {isEditing ? 'Edit product' : 'Add product'}
                        </h2>
                    </div>
                    <button
                        type="button"
                        className="icon-close-btn"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close modal"
                    >
                        &times;
                    </button>
                </div>

                {formError ? (
                    <div className="alert alert-error" role="alert">
                        {formError}
                    </div>
                ) : null}

                <form onSubmit={handleSubmit} noValidate className="auth-form">
                    <div className="field-row">
                        <div className="field">
                            <label htmlFor="product-name">
                                Product name <span className="required">*</span>
                            </label>
                            <input
                                id="product-name"
                                name="name"
                                type="text"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="Wireless Headphones"
                                maxLength={200}
                                required
                                aria-invalid={Boolean(fieldErrors.name)}
                            />
                            {fieldErrors.name ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.name}
                                </p>
                            ) : null}
                        </div>

                        <div className="field">
                            <label htmlFor="product-sku">
                                SKU <span className="required">*</span>
                            </label>
                            <input
                                id="product-sku"
                                name="sku"
                                type="text"
                                value={form.sku}
                                onChange={handleChange}
                                placeholder="WH-1000"
                                maxLength={64}
                                required
                                aria-invalid={Boolean(fieldErrors.sku)}
                            />
                            {fieldErrors.sku ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.sku}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <div className="field-row">
                        <div className="field">
                            <label htmlFor="product-category">Category</label>
                            <select
                                id="product-category"
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                aria-invalid={Boolean(fieldErrors.category)}
                            >
                                <option value="">No category</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                        {!cat.is_active ? ' (inactive)' : ''}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.category ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.category}
                                </p>
                            ) : null}
                        </div>

                        <div className="field">
                            <label htmlFor="product-stock">
                                Stock quantity <span className="required">*</span>
                            </label>
                            <input
                                id="product-stock"
                                name="stock_quantity"
                                type="number"
                                min="0"
                                step="1"
                                value={form.stock_quantity}
                                onChange={handleChange}
                                required
                                aria-invalid={Boolean(fieldErrors.stock_quantity)}
                            />
                            {fieldErrors.stock_quantity ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.stock_quantity}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <div className="field-row">
                        <div className="field">
                            <label htmlFor="product-price">
                                Price <span className="required">*</span>
                            </label>
                            <input
                                id="product-price"
                                name="price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.price}
                                onChange={handleChange}
                                placeholder="49.99"
                                required
                                aria-invalid={Boolean(fieldErrors.price)}
                            />
                            {fieldErrors.price ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.price}
                                </p>
                            ) : null}
                        </div>

                        <div className="field">
                            <label htmlFor="product-discount-price">
                                Discount price <span className="optional">(optional)</span>
                            </label>
                            <input
                                id="product-discount-price"
                                name="discount_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.discount_price}
                                onChange={handleChange}
                                placeholder="39.99"
                                aria-invalid={Boolean(fieldErrors.discount_price)}
                            />
                            {fieldErrors.discount_price ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.discount_price}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <div className="field">
                        <label htmlFor="product-image-url">
                            Image URL <span className="optional">(optional)</span>
                        </label>
                        <input
                            id="product-image-url"
                            name="image_url"
                            type="url"
                            value={form.image_url}
                            onChange={handleChange}
                            placeholder="https://example.com/product.jpg"
                            maxLength={500}
                            aria-invalid={Boolean(fieldErrors.image_url)}
                        />
                        {fieldErrors.image_url ? (
                            <p className="field-error" role="alert">
                                {fieldErrors.image_url}
                            </p>
                        ) : null}
                    </div>

                    <div className="field">
                        <label htmlFor="product-description">Description</label>
                        <textarea
                            id="product-description"
                            name="description"
                            rows={3}
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Describe the product features, specs, or details..."
                            aria-invalid={Boolean(fieldErrors.description)}
                        />
                        {fieldErrors.description ? (
                            <p className="field-error" role="alert">
                                {fieldErrors.description}
                            </p>
                        ) : null}
                    </div>

                    <label className="checkbox-field" htmlFor="product-is-active">
                        <input
                            id="product-is-active"
                            name="is_active"
                            type="checkbox"
                            checked={form.is_active}
                            onChange={handleChange}
                        />
                        <span>Active (visible in the public product catalog)</span>
                    </label>

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isSubmitting}
                        >
                            {isSubmitting
                                ? isEditing
                                    ? 'Saving...'
                                    : 'Creating...'
                                : isEditing
                                  ? 'Save changes'
                                  : 'Create product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
