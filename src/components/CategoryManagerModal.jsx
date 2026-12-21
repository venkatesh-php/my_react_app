import { useEffect, useState } from 'react'
import { ApiError } from '../api/authApi'
import { createCategory, deleteCategory, updateCategory } from '../api/productsApi'

const EMPTY_FORM = { name: '', description: '', is_active: true }

export function CategoryManagerModal({ categories, onCategoriesChanged, onClose }) {
    const [form, setForm] = useState(EMPTY_FORM)
    const [editingId, setEditingId] = useState(null)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [isBusy, setIsBusy] = useState(false)

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === 'Escape' && !isBusy) {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isBusy, onClose])

    function startEdit(category) {
        setEditingId(category.id)
        setForm({
            name: category.name || '',
            description: category.description || '',
            is_active: Boolean(category.is_active),
        })
        setError('')
        setMessage('')
    }

    function cancelEdit() {
        setEditingId(null)
        setForm(EMPTY_FORM)
        setError('')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')
        setMessage('')

        if (!form.name.trim()) {
            setError('Category name is required.')
            return
        }

        setIsBusy(true)
        try {
            if (editingId) {
                await updateCategory(editingId, form)
                setMessage('Category updated.')
            } else {
                await createCategory(form)
                setMessage('Category created.')
            }
            setEditingId(null)
            setForm(EMPTY_FORM)
            await onCategoriesChanged()
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not save category.')
        } finally {
            setIsBusy(false)
        }
    }

    async function handleDelete(category) {
        setError('')
        setMessage('')
        setIsBusy(true)
        try {
            await deleteCategory(category.id)
            if (editingId === category.id) {
                cancelEdit()
            }
            setMessage(`Deleted "${category.name}".`)
            await onCategoriesChanged()
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not delete category.')
        } finally {
            setIsBusy(false)
        }
    }

    return (
        <div
            className="modal-overlay"
            role="presentation"
            onClick={(event) => {
                if (event.target === event.currentTarget && !isBusy) {
                    onClose()
                }
            }}
        >
            <div
                className="modal-card modal-card-wide"
                role="dialog"
                aria-modal="true"
                aria-labelledby="category-modal-heading"
            >
                <div className="modal-header">
                    <div>
                        <p className="eyebrow">Admin tools</p>
                        <h2 id="category-modal-heading">Manage categories</h2>
                    </div>
                    <button
                        type="button"
                        className="icon-close-btn"
                        onClick={onClose}
                        disabled={isBusy}
                        aria-label="Close modal"
                    >
                        &times;
                    </button>
                </div>

                {error ? (
                    <div className="alert alert-error" role="alert">
                        {error}
                    </div>
                ) : null}

                {message ? (
                    <div className="alert alert-success" role="status">
                        {message}
                    </div>
                ) : null}

                <form onSubmit={handleSubmit} className="auth-form category-form">
                    <div className="field">
                        <label htmlFor="category-name">
                            {editingId ? 'Edit category name' : 'New category name'}
                        </label>
                        <input
                            id="category-name"
                            type="text"
                            value={form.name}
                            onChange={(event) => {
                                setForm((prev) => ({ ...prev, name: event.target.value }))
                                setError('')
                            }}
                            placeholder="Electronics"
                            maxLength={120}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="category-description">
                            Description <span className="optional">(optional)</span>
                        </label>
                        <input
                            id="category-description"
                            type="text"
                            value={form.description}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, description: event.target.value }))
                            }
                            placeholder="Short description"
                        />
                    </div>

                    <label className="checkbox-field" htmlFor="category-active">
                        <input
                            id="category-active"
                            type="checkbox"
                            checked={form.is_active}
                            onChange={(event) =>
                                setForm((prev) => ({ ...prev, is_active: event.target.checked }))
                            }
                        />
                        <span>Active</span>
                    </label>

                    <div className="form-actions">
                        {editingId ? (
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={cancelEdit}
                                disabled={isBusy}
                            >
                                Cancel edit
                            </button>
                        ) : null}
                        <button type="submit" className="btn btn-primary btn-sm" disabled={isBusy}>
                            {isBusy
                                ? 'Saving...'
                                : editingId
                                  ? 'Update category'
                                  : 'Add category'}
                        </button>
                    </div>
                </form>

                <div className="section-divider">
                    <span>Existing categories ({categories.length})</span>
                </div>

                {categories.length === 0 ? (
                    <p className="subtitle empty-inline">No categories yet.</p>
                ) : (
                    <ul className="category-list">
                        {categories.map((cat) => (
                            <li key={cat.id} className="category-list-item">
                                <div className="category-item-info">
                                    <strong>{cat.name}</strong>
                                    <span className="category-meta">
                                        {cat.product_count ?? 0} product
                                        {(cat.product_count ?? 0) === 1 ? '' : 's'}
                                        {!cat.is_active ? ' · Inactive' : ''}
                                    </span>
                                </div>
                                <div className="category-item-actions">
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => startEdit(cat)}
                                        disabled={isBusy}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        onClick={() => handleDelete(cat)}
                                        disabled={isBusy}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}
