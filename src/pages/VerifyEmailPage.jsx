import { useEffect, useRef, useState } from 'react'
import {
    ApiError,
    resendVerificationEmail,
    verifyEmail,
} from '../api/authApi'
import { useAuth } from '../context/authContext'

function readQueryParams() {
    const params = new URLSearchParams(window.location.search)
    return {
        uid: params.get('uid') || '',
        token: params.get('token') || '',
    }
}

export function VerifyEmailPage({ navigate }) {
    const { user, isAuthenticated, refreshProfile } = useAuth()
    const [initialParams] = useState(readQueryParams)
    const verifyPromiseRef = useRef(null)
    const isAuthenticatedRef = useRef(isAuthenticated)

    useEffect(() => {
        isAuthenticatedRef.current = isAuthenticated
    }, [isAuthenticated])

    const hasQueryCredentials = Boolean(initialParams.uid && initialParams.token)
    const [status, setStatus] = useState(hasQueryCredentials ? 'verifying' : 'idle')
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    const [manualForm, setManualForm] = useState({
        uid: initialParams.uid,
        token: initialParams.token,
    })
    const [isVerifyingManual, setIsVerifyingManual] = useState(false)

    const [resendEmail, setResendEmail] = useState(user?.email || '')
    const [resendStatus, setResendStatus] = useState('')
    const [resendError, setResendError] = useState('')
    const [isResending, setIsResending] = useState(false)

    useEffect(() => {
        if (!hasQueryCredentials) return

        let active = true

        if (!verifyPromiseRef.current) {
            verifyPromiseRef.current = verifyEmail({
                uid: initialParams.uid,
                token: initialParams.token,
            })
        }

        verifyPromiseRef.current
            .then(async (data) => {
                if (isAuthenticatedRef.current) {
                    try {
                        await refreshProfile()
                    } catch {
                        // Verification succeeded even if profile refresh failed.
                    }
                }
                if (active) {
                    setStatus('success')
                    setMessage(data?.message || 'Email verified successfully.')
                }
            })
            .catch((err) => {
                if (active) {
                    setStatus('error')
                    setError(
                        err instanceof ApiError
                            ? err.message
                            : 'Verification link is invalid or expired.',
                    )
                }
            })

        return () => {
            active = false
        }
    }, [hasQueryCredentials, initialParams.uid, initialParams.token, refreshProfile])

    async function handleManualVerify(event) {
        event.preventDefault()
        setError('')
        setMessage('')

        if (!manualForm.uid.trim() || !manualForm.token.trim()) {
            setError('Both uid and token are required.')
            return
        }

        setIsVerifyingManual(true)
        try {
            const data = await verifyEmail(manualForm)
            if (isAuthenticated) {
                try {
                    await refreshProfile()
                } catch {
                    // Ignore refresh errors after successful verification.
                }
            }
            setStatus('success')
            setMessage(data?.message || 'Email verified successfully.')
        } catch (err) {
            setStatus('error')
            setError(
                err instanceof ApiError
                    ? err.message
                    : 'Could not verify your email with the provided details.',
            )
        } finally {
            setIsVerifyingManual(false)
        }
    }

    async function handleResend(event) {
        event.preventDefault()
        setResendStatus('')
        setResendError('')

        const targetEmail = (resendEmail || user?.email || '').trim()
        if (!targetEmail) {
            setResendError('Please enter your email address.')
            return
        }

        setIsResending(true)
        try {
            const data = await resendVerificationEmail(targetEmail)
            setResendStatus(
                data?.message ||
                    'If an unverified account with that email exists, a new verification link has been sent.',
            )
        } catch (err) {
            setResendError(
                err instanceof ApiError
                    ? err.message
                    : 'Could not resend verification email.',
            )
        } finally {
            setIsResending(false)
        }
    }

    if (status === 'verifying') {
        return (
            <section className="auth-card loading-card" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                <h1>Verifying email...</h1>
                <p className="subtitle">
                    Confirming your verification link with the Django server.
                </p>
            </section>
        )
    }

    if (status === 'success') {
        return (
            <section className="auth-card" aria-labelledby="verify-success-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-success" aria-hidden="true">
                        &#10003;
                    </div>
                    <h1 id="verify-success-heading">Email verified</h1>
                    <p className="subtitle">{message}</p>
                </div>

                <div className="button-group">
                    {isAuthenticated ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate('/')}
                        >
                            Go to account
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate('/login')}
                        >
                            Sign in
                        </button>
                    )}
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card auth-card-wide" aria-labelledby="verify-heading">
            <div className="card-header">
                {status === 'error' ? (
                    <div className="status-icon status-icon-error" aria-hidden="true">
                        !
                    </div>
                ) : (
                    <p className="eyebrow">Email verification</p>
                )}
                <h1 id="verify-heading">
                    {status === 'error' ? 'Verification failed' : 'Verify your email'}
                </h1>
                <p className="subtitle">
                    {status === 'error'
                        ? 'This verification link could not be validated. You can paste a new uid/token below or request another email.'
                        : 'Open the verification link from your email, or paste the uid and token values below.'}
                </p>
            </div>

            {error ? (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            ) : null}

            <form onSubmit={handleManualVerify} noValidate className="auth-form">
                <div className="field">
                    <label htmlFor="verify-uid">UID</label>
                    <input
                        id="verify-uid"
                        name="uid"
                        type="text"
                        value={manualForm.uid}
                        onChange={(event) => {
                            setManualForm((prev) => ({ ...prev, uid: event.target.value }))
                            setError('')
                        }}
                        placeholder="Paste uid from email"
                        required
                    />
                </div>

                <div className="field">
                    <label htmlFor="verify-token">Token</label>
                    <input
                        id="verify-token"
                        name="token"
                        type="text"
                        value={manualForm.token}
                        onChange={(event) => {
                            setManualForm((prev) => ({ ...prev, token: event.target.value }))
                            setError('')
                        }}
                        placeholder="Paste token from email"
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isVerifyingManual}
                >
                    {isVerifyingManual ? 'Verifying...' : 'Verify email'}
                </button>
            </form>

            <div className="section-divider">
                <span>Need a new link?</span>
            </div>

            {resendStatus ? (
                <div className="alert alert-success" role="status">
                    {resendStatus}
                </div>
            ) : null}

            {resendError ? (
                <div className="alert alert-error" role="alert">
                    {resendError}
                </div>
            ) : null}

            <form onSubmit={handleResend} noValidate className="auth-form">
                <div className="field">
                    <label htmlFor="resend-email">Email address</label>
                    <input
                        id="resend-email"
                        type="email"
                        value={resendEmail || user?.email || ''}
                        onChange={(event) => {
                            setResendEmail(event.target.value)
                            setResendError('')
                            setResendStatus('')
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-secondary"
                    disabled={isResending}
                >
                    {isResending ? 'Sending...' : 'Resend verification email'}
                </button>
            </form>

            <p className="card-footer">
                {isAuthenticated ? (
                    <a
                        href="/"
                        onClick={(event) => {
                            event.preventDefault()
                            navigate('/')
                        }}
                    >
                        Back to account
                    </a>
                ) : (
                    <a
                        href="/login"
                        onClick={(event) => {
                            event.preventDefault()
                            navigate('/login')
                        }}
                    >
                        Back to login
                    </a>
                )}
            </p>
        </section>
    )
}
