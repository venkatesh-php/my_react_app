import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/authApi'
import { GITHUB_STATE_KEY } from '../components/SocialAuthButtons'
import { useAuth } from '../context/authContext'

function readGitHubCallbackParams() {
    const params = new URLSearchParams(window.location.search)
    return {
        code: params.get('code') || '',
        state: params.get('state') || '',
        error: params.get('error') || '',
        errorDescription: params.get('error_description') || '',
    }
}

export function GitHubCallbackPage({ navigate }) {
    const { loginWithGitHub } = useAuth()
    const [params] = useState(readGitHubCallbackParams)
    const exchangePromiseRef = useRef(null)
    const [error, setError] = useState(() => {
        if (params.error) {
            return params.errorDescription || 'GitHub sign-in was cancelled or denied.'
        }
        if (!params.code) {
            return 'Missing GitHub authorization code. Please try signing in again.'
        }
        return ''
    })

    useEffect(() => {
        if (params.error || !params.code) return

        let active = true

        if (!exchangePromiseRef.current) {
            const expectedState = sessionStorage.getItem(GITHUB_STATE_KEY) || ''
            sessionStorage.removeItem(GITHUB_STATE_KEY)

            if (!expectedState || params.state !== expectedState) {
                exchangePromiseRef.current = Promise.reject(
                    new ApiError('GitHub OAuth state verification failed. Please try signing in again.'),
                )
            } else {
                const redirectUri = `${window.location.origin}/social/github/callback`
                exchangePromiseRef.current = loginWithGitHub({
                    code: params.code,
                    redirect_uri: redirectUri,
                })
            }
        }

        exchangePromiseRef.current
            .then(() => {
                if (active) {
                    navigate('/', { replace: true })
                }
            })
            .catch((err) => {
                if (active) {
                    setError(
                        err instanceof ApiError
                            ? err.message
                            : 'GitHub sign-in failed. Please try again.',
                    )
                }
            })

        return () => {
            active = false
        }
    }, [loginWithGitHub, navigate, params.code, params.error, params.state])

    if (error) {
        return (
            <section className="auth-card" aria-labelledby="github-error-heading">
                <div className="card-header">
                    <div className="status-icon status-icon-error" aria-hidden="true">
                        !
                    </div>
                    <h1 id="github-error-heading">GitHub sign-in failed</h1>
                    <p className="subtitle">{error}</p>
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate('/login', { replace: true })}
                    >
                        Back to sign in
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="auth-card loading-card" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <h1>Signing in with GitHub...</h1>
            <p className="subtitle">Completing authentication with the Django server.</p>
        </section>
    )
}
