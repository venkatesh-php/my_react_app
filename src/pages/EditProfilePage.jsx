import { useState } from 'react'
import { ApiError } from '../api/authApi'
import { useAuth } from '../context/authContext'

function buildInitialForm(user) {
    return {
        first_name: user?.first_name || '',
        last_name: user?.last_name || '',
        phone_number: user?.phone_number || '',
        bio: user?.bio || '',
    }
}

export function EditProfilePage({ navigate }) {
    const { user, updateProfile } = useAuth()
    const [form, setForm] = useState(() => buildInitialForm(user))
    const [fieldErrors, setFieldErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const initial = buildInitialForm(user)
    const hasChanges =
        form.first_name !== initial.first_name ||
        form.last_name !== initial.last_name ||
        form.phone_number !== initial.phone_number ||
        form.bio !== initial.bio

    function handleChange(event) {
        const { name, value } = event.target
        setForm((prev) => ({ ...prev, [name]: value }))
        setFieldErrors((prev) => ({ ...prev, [name]: '' }))
        setFormError('')
    }

    function validate() {
        const errors = {}
        if (form.first_name.trim().length > 150) {
            errors.first_name = 'First name must be 150 characters or fewer.'
        }
        if (form.last_name.trim().length > 150) {
            errors.last_name = 'Last name must be 150 characters or fewer.'
        }
        if (form.phone_number.trim().length > 20) {
            errors.phone_number = 'Phone number must be 20 characters or fewer.'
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
            await updateProfile(form)
            navigate('/')
        } catch (error) {
            if (error instanceof ApiError) {
                setFieldErrors(error.fieldErrors || {})
                setFormError(error.message)
            } else {
                setFormError('Something went wrong while updating your profile.')
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <section className="auth-card auth-card-wide" aria-labelledby="edit-profile-heading">
            <div className="card-header">
                <p className="eyebrow">Account settings</p>
                <h1 id="edit-profile-heading">Edit profile</h1>
                <p className="subtitle">
                    Update your personal details. Changes are saved directly to your Django
                    account.
                </p>
            </div>

            {formError ? (
                <div className="alert alert-error" role="alert">
                    {formError}
                </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
                <div className="field">
                    <label htmlFor="edit-email">Email address</label>
                    <input
                        id="edit-email"
                        type="email"
                        value={user?.email || ''}
                        readOnly
                        disabled
                        aria-describedby="edit-email-hint"
                    />
                    <p id="edit-email-hint" className="field-hint">
                        Email address is read-only and cannot be changed here.
                    </p>
                </div>

                <div className="field-row">
                    <div className="field">
                        <label htmlFor="edit-first-name">First name</label>
                        <input
                            id="edit-first-name"
                            name="first_name"
                            type="text"
                            value={form.first_name}
                            onChange={handleChange}
                            placeholder="Jane"
                            autoComplete="given-name"
                            maxLength={150}
                            aria-invalid={Boolean(fieldErrors.first_name)}
                        />
                        {fieldErrors.first_name ? (
                            <p className="field-error" role="alert">
                                {fieldErrors.first_name}
                            </p>
                        ) : null}
                    </div>

                    <div className="field">
                        <label htmlFor="edit-last-name">Last name</label>
                        <input
                            id="edit-last-name"
                            name="last_name"
                            type="text"
                            value={form.last_name}
                            onChange={handleChange}
                            placeholder="Doe"
                            autoComplete="family-name"
                            maxLength={150}
                            aria-invalid={Boolean(fieldErrors.last_name)}
                        />
                        {fieldErrors.last_name ? (
                            <p className="field-error" role="alert">
                                {fieldErrors.last_name}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="field">
                    <label htmlFor="edit-phone">Phone number</label>
                    <input
                        id="edit-phone"
                        name="phone_number"
                        type="tel"
                        value={form.phone_number}
                        onChange={handleChange}
                        placeholder="+1 555 0100"
                        autoComplete="tel"
                        maxLength={20}
                        aria-invalid={Boolean(fieldErrors.phone_number)}
                    />
                    {fieldErrors.phone_number ? (
                        <p className="field-error" role="alert">
                            {fieldErrors.phone_number}
                        </p>
                    ) : null}
                </div>

                <div className="field">
                    <label htmlFor="edit-bio">Bio</label>
                    <textarea
                        id="edit-bio"
                        name="bio"
                        rows={4}
                        value={form.bio}
                        onChange={handleChange}
                        placeholder="Tell us a little about yourself..."
                        aria-invalid={Boolean(fieldErrors.bio)}
                    />
                    {fieldErrors.bio ? (
                        <p className="field-error" role="alert">
                            {fieldErrors.bio}
                        </p>
                    ) : null}
                </div>

                <div className="form-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate('/')}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isSubmitting || !hasChanges}
                    >
                        {isSubmitting ? 'Saving...' : 'Save changes'}
                    </button>
                </div>
            </form>
        </section>
    )
}
