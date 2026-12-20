import { useState } from 'react'
import { ApiError, confirmPasswordReset } from '../api/authApi'
import { PasswordField } from '../components/PasswordField'

function readQueryParams() {
    const params = new URLSearchParams(window.location.search)
    return {
        uid: params.get('uid') || '',
        token: params.get('token') || '',
    }
}

export function ResetPasswordPage({ navigate }) {
    const [initialParams] = useState(readQueryParams)
    const hasQueryCredentials = Boolean(initialParams.uid && initialParams.token)

    const [form, setForm] = useState({
        uid: initialParams.uid,
        token: initialParams.token,
        new_password: '',
        new_password_confirm: '',
    })
    const [fieldErrors, setFieldErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    function handleChange(event) {
        const { name, value } = event.target
        setForm((prev) => ({ ...prev, [name]: value }))
        setFieldErrors((prev) => ({ ...prev, [name]: '' }))
        setFormError('')
    }

    function validate() {
        const errors = {}
        if (!form.uid.trim()) {
            errors.uid = 'Reset UID is required.'
        }
        if (!form.token.trim()) {
            errors.token = 'Reset token is required.'
        }
        if (!form.new_password) {
            errors.new_password = 'New password is required.'
        } else if (form.new_password.length < 8) {
            errors.new_password = 'Password must be at least 8 characters long.'
        }
        if (!form.new_password_confirm) {
            errors.new_password_confirm = 'Please confirm your new password.'
        } else if (form.new_password !== form.new_password_confirm) {
            errors.new_password_confirm = 'Passwords do not match.'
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
            const data = await confirmPasswordReset(form)
            setSuccessMessage(
                data?.message ||
                    'Password has been reset successfully. You can now log in.',
            )
        } catch (error) {
            if (error instanceof ApiError) {
                setFieldErrors(error.fieldErrors || {})
                setFormError(error.message)
            } else {
                setFormError('Something went wrong while resetting your password.')
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    if (successMessage) {
        return (
            <section className="auth-card" aria-labelledby="reset-success-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-success" aria-hidden="true">
                        &#10003;
                    </div>
                    <h1 id="reset-success-heading">Password updated</h1>
                    <p className="subtitle">{successMessage}</p>
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login')}
                    >
                        Sign in with new password
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card" aria-labelledby="reset-heading">
            <div className="card-header">
                <p className="eyebrow">Account recovery</p>
                <h1 id="reset-heading">Reset password</h1>
                <p className="subtitle">
                    {hasQueryCredentials
                        ? 'Choose a strong new password for your account.'
                        : 'Paste the uid and token from your reset email and choose a new password.'}
                </p>
            </div>

            {formError ? (
                <div className="alert alert-error" role="alert">
                    {formError}
                </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
                {!hasQueryCredentials ? (
                    <>
                        <div className="field">
                            <label htmlFor="reset-uid">UID</label>
                            <input
                                id="reset-uid"
                                name="uid"
                                type="text"
                                value={form.uid}
                                onChange={handleChange}
                                placeholder="Paste uid from reset email"
                                required
                                aria-invalid={Boolean(fieldErrors.uid)}
                            />
                            {fieldErrors.uid ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.uid}
                                </p>
                            ) : null}
                        </div>

                        <div className="field">
                            <label htmlFor="reset-token">Token</label>
                            <input
                                id="reset-token"
                                name="token"
                                type="text"
                                value={form.token}
                                onChange={handleChange}
                                placeholder="Paste token from reset email"
                                required
                                aria-invalid={Boolean(fieldErrors.token)}
                            />
                            {fieldErrors.token ? (
                                <p className="field-error" role="alert">
                                    {fieldErrors.token}
                                </p>
                            ) : null}
                        </div>
                    </>
                ) : null}

                <PasswordField
                    id="reset-new-password"
                    name="new_password"
                    label="New password"
                    value={form.new_password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    error={fieldErrors.new_password}
                    hint="Use at least 8 characters and avoid common or numeric-only passwords."
                />

                <PasswordField
                    id="reset-new-password-confirm"
                    name="new_password_confirm"
                    label="Confirm new password"
                    value={form.new_password_confirm}
                    onChange={handleChange}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    error={fieldErrors.new_password_confirm}
                />

                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Resetting password...' : 'Reset password'}
                </button>
            </form>

            <p className="card-footer">
                Need a new link?{' '}
                <a
                    href="/forgot-password"
                    onClick={(event) => {
                        event.preventDefault()
                        navigate('/forgot-password')
                    }}
                >
                    Request password reset
                </a>
            </p>
        </section>
    )
}
