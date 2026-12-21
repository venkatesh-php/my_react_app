import { useState } from 'react'
import { ApiError, resendVerificationEmail } from '../api/authApi'
import { useAuth } from '../context/authContext'

function formatDate(isoString) {
    if (!isoString) return '—'
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return isoString
    return date.toLocaleString()
}

export function DashboardPage({ navigate }) {
    const { user, notice, clearNotice, refreshProfile } = useAuth()
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [isResending, setIsResending] = useState(false)
    const [error, setError] = useState('')
    const [refreshMessage, setRefreshMessage] = useState('')
    const [resendMessage, setResendMessage] = useState('')

    async function handleRefresh() {
        setIsRefreshing(true)
        setError('')
        setRefreshMessage('')
        try {
            await refreshProfile()
            setRefreshMessage('Profile synced from Django API.')
        } catch (err) {
            setError(
                err instanceof ApiError ? err.message : 'Could not refresh your profile.',
            )
        } finally {
            setIsRefreshing(false)
        }
    }

    async function handleResendVerification() {
        if (!user?.email) return
        setIsResending(true)
        setError('')
        setResendMessage('')
        try {
            const data = await resendVerificationEmail(user.email)
            setResendMessage(
                data?.message || 'A new verification email has been sent to your inbox.',
            )
        } catch (err) {
            setError(
                err instanceof ApiError
                    ? err.message
                    : 'Could not resend verification email.',
            )
        } finally {
            setIsResending(false)
        }
    }

    const displayName = user?.full_name || user?.email || 'Account'

    return (
        <section className="dashboard-card" aria-labelledby="account-heading">
            <div className="dashboard-header">
                <div>
                    <p className="eyebrow">Authenticated session</p>
                    <h1 id="account-heading">{displayName}</h1>
                    <p className="subtitle">{user?.email}</p>
                </div>
                <span
                    className={`badge ${user?.is_email_verified ? 'badge-verified' : 'badge-pending'}`}
                >
                    {user?.is_email_verified ? 'Email verified' : 'Verification pending'}
                </span>
            </div>

            {notice ? (
                <div className="alert alert-success alert-dismissible" role="status">
                    <span>{notice}</span>
                    <button
                        type="button"
                        className="alert-close"
                        onClick={clearNotice}
                        aria-label="Dismiss notification"
                    >
                        &times;
                    </button>
                </div>
            ) : null}

            {!user?.is_email_verified ? (
                <div className="alert alert-warning verify-banner" role="status">
                    <div>
                        <strong>Verify your email address.</strong> We sent a verification link
                        to <strong>{user?.email}</strong>.
                    </div>
                    <div className="verify-banner-actions">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={handleResendVerification}
                            disabled={isResending}
                        >
                            {isResending ? 'Sending...' : 'Resend email'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-link btn-sm"
                            onClick={() => navigate('/verify-email')}
                        >
                            Enter code
                        </button>
                    </div>
                </div>
            ) : null}

            {resendMessage ? (
                <div className="alert alert-success" role="status">
                    {resendMessage}
                </div>
            ) : null}

            {refreshMessage ? (
                <div className="alert alert-info" role="status">
                    {refreshMessage}
                </div>
            ) : null}

            {error ? (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            ) : null}

            <dl className="profile-grid">
                <div className="profile-item">
                    <dt>User ID</dt>
                    <dd>{user?.id ?? '—'}</dd>
                </div>
                <div className="profile-item">
                    <dt>Email</dt>
                    <dd>{user?.email || '—'}</dd>
                </div>
                <div className="profile-item">
                    <dt>First name</dt>
                    <dd>{user?.first_name || '—'}</dd>
                </div>
                <div className="profile-item">
                    <dt>Last name</dt>
                    <dd>{user?.last_name || '—'}</dd>
                </div>
                <div className="profile-item">
                    <dt>Phone number</dt>
                    <dd>{user?.phone_number || '—'}</dd>
                </div>
                <div className="profile-item">
                    <dt>Joined</dt>
                    <dd>{formatDate(user?.date_joined)}</dd>
                </div>
                <div className="profile-item">
                    <dt>Last login</dt>
                    <dd>{formatDate(user?.last_login)}</dd>
                </div>
                <div className="profile-item">
                    <dt>Bio</dt>
                    <dd>{user?.bio || '—'}</dd>
                </div>
            </dl>

            <div className="dashboard-actions">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate('/products')}
                >
                    Products
                </button>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                >
                    {isRefreshing ? 'Refreshing...' : 'Refresh profile'}
                </button>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate('/profile/edit')}
                >
                    Edit profile
                </button>
                <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => navigate('/logout')}
                >
                    Logout
                </button>
            </div>
        </section>
    )
}
