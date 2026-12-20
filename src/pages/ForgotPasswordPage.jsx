import { useState } from 'react'
import { ApiError, requestPasswordReset } from '../api/authApi'

export function ForgotPasswordPage({ navigate }) {
    const [email, setEmail] = useState('')
    const [fieldError, setFieldError] = useState('')
    const [formError, setFormError] = useState('')
    const [submittedMessage, setSubmittedMessage] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()
        setFieldError('')
        setFormError('')

        const trimmed = email.trim()
        if (!trimmed) {
            setFieldError('Email address is required.')
            return
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setFieldError('Enter a valid email address.')
            return
        }

        setIsSubmitting(true)
        try {
            const data = await requestPasswordReset(trimmed)
            setSubmittedMessage(
                data?.message ||
                    'If an account with that email exists, a password reset link has been sent.',
            )
        } catch (error) {
            if (error instanceof ApiError) {
                setFieldError(error.fieldErrors?.email || '')
                setFormError(error.fieldErrors?.email ? '' : error.message)
            } else {
                setFormError('Something went wrong while requesting a password reset.')
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    if (submittedMessage) {
        return (
            <section className="auth-card" aria-labelledby="forgot-sent-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-success" aria-hidden="true">
                        &#10003;
                    </div>
                    <h1 id="forgot-sent-heading">Check your email</h1>
                    <p className="subtitle">{submittedMessage}</p>
                </div>

                <div className="alert alert-info" role="status">
                    Open the reset link sent to <strong>{email.trim()}</strong> to choose
                    a new password.
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login')}
                    >
                        Back to sign in
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate('/reset-password')}
                    >
                        Enter reset code manually
                    </button>
                    <button
                        type="button"
                        className="btn btn-link"
                        onClick={() => setSubmittedMessage('')}
                    >
                        Try a different email
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card" aria-labelledby="forgot-heading">
            <div className="card-header">
                <p className="eyebrow">Account recovery</p>
                <h1 id="forgot-heading">Forgot password?</h1>
                <p className="subtitle">
                    Enter your email address and we&apos;ll send you a link to reset your
                    password.
                </p>
            </div>

            {formError ? (
                <div className="alert alert-error" role="alert">
                    {formError}
                </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
                <div className="field">
                    <label htmlFor="forgot-email">Email address</label>
                    <input
                        id="forgot-email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value)
                            setFieldError('')
                            setFormError('')
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={fieldError ? 'forgot-email-error' : undefined}
                    />
                    {fieldError ? (
                        <p id="forgot-email-error" className="field-error" role="alert">
                            {fieldError}
                        </p>
                    ) : null}
                </div>

                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending reset link...' : 'Send reset link'}
                </button>
            </form>

            <p className="card-footer">
                Remember your password?{' '}
                <a
                    href="/login"
                    onClick={(event) => {
                        event.preventDefault()
                        navigate('/login')
                    }}
                >
                    Back to sign in
                </a>
            </p>
        </section>
    )
}
