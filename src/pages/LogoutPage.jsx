import { useState } from 'react'
import { useAuth } from '../context/authContext'

export function LogoutPage({ navigate }) {
    const { user, isAuthenticated, logout } = useAuth()
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const [result, setResult] = useState(null)

    async function handleConfirmLogout() {
        setIsLoggingOut(true)
        const logoutResult = await logout()
        setResult(logoutResult)
        setIsLoggingOut(false)
    }

    if (result) {
        return (
            <section className="auth-card" aria-labelledby="logout-done-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-success" aria-hidden="true">
                        &#10003;
                    </div>
                    <h1 id="logout-done-heading">Signed out</h1>
                    <p className="subtitle">{result.message}</p>
                </div>

                <div className={`alert ${result.serverRevoked ? 'alert-success' : 'alert-info'}`}>
                    {result.serverRevoked
                        ? 'Your refresh token was blacklisted on the Django server and cleared from this browser.'
                        : 'Local access and refresh tokens have been removed from this browser.'}
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login')}
                    >
                        Sign in again
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate('/register')}
                    >
                        Create a new account
                    </button>
                </div>
            </section>
        )
    }

    if (!isAuthenticated) {
        return (
            <section className="auth-card" aria-labelledby="logout-idle-heading">
                <div className="card-header">
                    <p className="eyebrow">Session status</p>
                    <h1 id="logout-idle-heading">You&apos;re signed out</h1>
                    <p className="subtitle">
                        There is no active session on this browser right now.
                    </p>
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login')}
                    >
                        Go to login
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate('/register')}
                    >
                        Register
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card" aria-labelledby="logout-heading">
            <div className="card-header">
                <p className="eyebrow">End session</p>
                <h1 id="logout-heading">Sign out?</h1>
                <p className="subtitle">
                    You are currently signed in as <strong>{user?.email}</strong>. Signing out
                    will blacklist your refresh token on the Django server and remove your tokens
                    from this browser.
                </p>
            </div>

            <div className="button-group">
                <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleConfirmLogout}
                    disabled={isLoggingOut}
                >
                    {isLoggingOut ? 'Signing out...' : 'Confirm logout'}
                </button>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate('/')}
                    disabled={isLoggingOut}
                >
                    Cancel
                </button>
            </div>
        </section>
    )
}
