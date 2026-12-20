import { useState } from 'react'
import { ApiError, resendVerificationEmail } from '../api/authApi'
import { PasswordField } from '../components/PasswordField'
import { SocialAuthButtons } from '../components/SocialAuthButtons'
import { useAuth } from '../context/authContext'

const INITIAL_FORM = {
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    password_confirm: '',
}

export function RegisterPage({ navigate }) {
    const { register } = useAuth()
    const [form, setForm] = useState(INITIAL_FORM)
    const [fieldErrors, setFieldErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [verificationPending, setVerificationPending] = useState(null)
    const [isResending, setIsResending] = useState(false)
    const [resendMessage, setResendMessage] = useState('')
    const [resendError, setResendError] = useState('')

    function handleChange(event) {
        const { name, value } = event.target
        setForm((prev) => ({ ...prev, [name]: value }))
        setFieldErrors((prev) => ({ ...prev, [name]: '' }))
        setFormError('')
    }

    function validate() {
        const errors = {}
        if (!form.email.trim()) {
            errors.email = 'Email is required.'
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            errors.email = 'Enter a valid email address.'
        }
        if (!form.password) {
            errors.password = 'Password is required.'
        } else if (form.password.length < 8) {
            errors.password = 'Password must be at least 8 characters long.'
        }
        if (!form.password_confirm) {
            errors.password_confirm = 'Please confirm your password.'
        } else if (form.password !== form.password_confirm) {
            errors.password_confirm = 'Passwords do not match.'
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
            const data = await register(form)
            if (data?.verificationRequired) {
                setVerificationPending({
                    email: data.user?.email || form.email.trim(),
                    message:
                        data.message ||
                        'Registration successful. Please verify your email address before signing in.',
                })
                return
            }
            navigate('/')
        } catch (error) {
            if (error instanceof ApiError) {
                setFieldErrors(error.fieldErrors || {})
                setFormError(error.message)
            } else {
                setFormError('Something went wrong while creating your account.')
            }
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handleResend() {
        if (!verificationPending?.email) return
        setIsResending(true)
        setResendMessage('')
        setResendError('')
        try {
            const data = await resendVerificationEmail(verificationPending.email)
            setResendMessage(
                data?.message ||
                    'If an unverified account with that email exists, a new verification link has been sent.',
            )
        } catch (error) {
            setResendError(
                error instanceof ApiError
                    ? error.message
                    : 'Could not resend verification email.',
            )
        } finally {
            setIsResending(false)
        }
    }

    if (verificationPending) {
        return (
            <section className="auth-card" aria-labelledby="verify-required-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-warning" aria-hidden="true">
                        !
                    </div>
                    <h1 id="verify-required-heading">Check your email</h1>
                    <p className="subtitle">
                        {verificationPending.message}
                    </p>
                </div>

                <div className="alert alert-warning" role="status">
                    We sent a verification link to{' '}
                    <strong>{verificationPending.email}</strong>. Please click that link
                    to activate your account before logging into the portal.
                </div>

                {resendMessage ? (
                    <div className="alert alert-success" role="status">
                        {resendMessage}
                    </div>
                ) : null}

                {resendError ? (
                    <div className="alert alert-error" role="alert">
                        {resendError}
                    </div>
                ) : null}

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login')}
                    >
                        Go to sign in
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleResend}
                        disabled={isResending}
                    >
                        {isResending ? 'Sending...' : 'Resend verification email'}
                    </button>
                    <button
                        type="button"
                        className="btn btn-link"
                        onClick={() => navigate('/verify-email')}
                    >
                        Enter verification code manually
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card auth-card-wide" aria-labelledby="register-heading">
            <div className="card-header">
                <p className="eyebrow">Get started</p>
                <h1 id="register-heading">Create an account</h1>
                <p className="subtitle">
                    Register below to create your account. A verification email will be sent
                    to your email address.
                </p>
            </div>

            {formError ? (
                <div className="alert alert-error" role="alert">
                    {formError}
                </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="auth-form">
                <div className="field-row">
                    <div className="field">
                        <label htmlFor="register-first-name">First name</label>
                        <input
                            id="register-first-name"
                            name="first_name"
                            type="text"
                            value={form.first_name}
                            onChange={handleChange}
                            placeholder="Jane"
                            autoComplete="given-name"
                            aria-invalid={Boolean(fieldErrors.first_name)}
                        />
                        {fieldErrors.first_name ? (
                            <p className="field-error" role="alert">
                                {fieldErrors.first_name}
                            </p>
                        ) : null}
                    </div>

                    <div className="field">
                        <label htmlFor="register-last-name">Last name</label>
                        <input
                            id="register-last-name"
                            name="last_name"
                            type="text"
                            value={form.last_name}
                            onChange={handleChange}
                            placeholder="Doe"
                            autoComplete="family-name"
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
                    <label htmlFor="register-email">
                        Email address <span className="required">*</span>
                    </label>
                    <input
                        id="register-email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(fieldErrors.email)}
                    />
                    {fieldErrors.email ? (
                        <p className="field-error" role="alert">
                            {fieldErrors.email}
                        </p>
                    ) : null}
                </div>

                <div className="field">
                    <label htmlFor="register-phone">
                        Phone number <span className="optional">(optional)</span>
                    </label>
                    <input
                        id="register-phone"
                        name="phone_number"
                        type="tel"
                        value={form.phone_number}
                        onChange={handleChange}
                        placeholder="+1 555 0100"
                        autoComplete="tel"
                        aria-invalid={Boolean(fieldErrors.phone_number)}
                    />
                    {fieldErrors.phone_number ? (
                        <p className="field-error" role="alert">
                            {fieldErrors.phone_number}
                        </p>
                    ) : null}
                </div>

                <PasswordField
                    id="register-password"
                    name="password"
                    label="Password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    error={fieldErrors.password}
                    hint="Use at least 8 characters and avoid common or numeric-only passwords."
                />

                <PasswordField
                    id="register-password-confirm"
                    name="password_confirm"
                    label="Confirm password"
                    value={form.password_confirm}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    error={fieldErrors.password_confirm}
                />

                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating account...' : 'Create account'}
                </button>
            </form>

            <SocialAuthButtons navigate={navigate} />

            <p className="card-footer">
                Already have an account?{' '}
                <a
                    href="/login"
                    onClick={(event) => {
                        event.preventDefault()
                        navigate('/login')
                    }}
                >
                    Sign in
                </a>
            </p>
        </section>
    )
}
