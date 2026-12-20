import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/authApi'
import { useAuth } from '../context/authContext'

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
const GITHUB_CLIENT_ID = (import.meta.env.VITE_GITHUB_CLIENT_ID || '').trim()
const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client'
export const GITHUB_STATE_KEY = 'github_oauth_state'

let googleScriptPromise = null

function loadGoogleScript() {
    if (window.google?.accounts?.id) {
        return Promise.resolve()
    }
    if (googleScriptPromise) {
        return googleScriptPromise
    }
    googleScriptPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`)
        if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true })
            existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In.')), { once: true })
            return
        }
        const script = document.createElement('script')
        script.src = GOOGLE_GSI_SRC
        script.async = true
        script.defer = true
        script.onload = () => resolve()
        script.onerror = () => {
            googleScriptPromise = null
            reject(new Error('Failed to load Google Sign-In script.'))
        }
        document.head.appendChild(script)
    })
    return googleScriptPromise
}

function generateOAuthState() {
    const bytes = new Uint8Array(24)
    window.crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function GoogleIcon() {
    return (
        <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.89l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
            />
            <path
                fill="#FBBC05"
                d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1Z"
            />
            <path
                fill="#EA4335"
                d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.18 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1c.94-2.84 3.59-4.95 6.71-4.95Z"
            />
        </svg>
    )
}

function GitHubIcon() {
    return (
        <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
        </svg>
    )
}

export function SocialAuthButtons({ navigate, onError }) {
    const { loginWithGoogle } = useAuth()
    const googleContainerRef = useRef(null)
    const onErrorRef = useRef(onError)
    const [isGoogleReady, setIsGoogleReady] = useState(false)
    const [isBusy, setIsBusy] = useState(false)
    const [localError, setLocalError] = useState('')

    useEffect(() => {
        onErrorRef.current = onError
    }, [onError])

    function reportError(message) {
        setLocalError(message)
        if (onErrorRef.current) {
            onErrorRef.current(message)
        }
    }

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return

        let active = true
        loadGoogleScript()
            .then(() => {
                if (!active || !googleContainerRef.current || !window.google?.accounts?.id) {
                    return
                }

                window.google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: async (response) => {
                        if (!response?.credential) {
                            setLocalError('Google did not return a sign-in credential.')
                            onErrorRef.current?.('Google did not return a sign-in credential.')
                            return
                        }
                        setIsBusy(true)
                        setLocalError('')
                        try {
                            await loginWithGoogle(response.credential)
                            navigate('/')
                        } catch (error) {
                            const message =
                                error instanceof ApiError
                                    ? error.message
                                    : 'Google sign-in failed. Please try again.'
                            setLocalError(message)
                            onErrorRef.current?.(message)
                        } finally {
                            setIsBusy(false)
                        }
                    },
                })

                googleContainerRef.current.innerHTML = ''
                window.google.accounts.id.renderButton(googleContainerRef.current, {
                    theme: 'outline',
                    size: 'large',
                    shape: 'rectangular',
                    text: 'continue_with',
                    width: Math.min(360, googleContainerRef.current.offsetWidth || 320),
                })
                setIsGoogleReady(true)
            })
            .catch(() => {
                if (active) {
                    setIsGoogleReady(false)
                }
            })

        return () => {
            active = false
        }
    }, [loginWithGoogle, navigate])

    function handleGoogleFallbackClick() {
        if (!GOOGLE_CLIENT_ID) {
            reportError(
                'Google login is not configured yet. Set VITE_GOOGLE_CLIENT_ID in .env and GOOGLE_OAUTH_CLIENT_ID in D:\\my_django_project\\.env.',
            )
            return
        }
        window.google?.accounts?.id?.prompt()
    }

    function handleGitHubClick() {
        setLocalError('')
        if (!GITHUB_CLIENT_ID) {
            reportError(
                'GitHub login is not configured yet. Set VITE_GITHUB_CLIENT_ID in .env and GITHUB_OAUTH_CLIENT_ID / GITHUB_OAUTH_CLIENT_SECRET in D:\\my_django_project\\.env.',
            )
            return
        }

        const state = generateOAuthState()
        sessionStorage.setItem(GITHUB_STATE_KEY, state)

        const redirectUri = `${window.location.origin}/social/github/callback`
        const params = new URLSearchParams({
            client_id: GITHUB_CLIENT_ID,
            redirect_uri: redirectUri,
            scope: 'read:user user:email',
            state,
        })
        window.location.assign(`https://github.com/login/oauth/authorize?${params.toString()}`)
    }

    return (
        <div className="social-section">
            <div className="section-divider">
                <span>or continue with</span>
            </div>

            {localError ? (
                <div className="alert alert-error social-alert" role="alert">
                    {localError}
                </div>
            ) : null}

            <div className="social-buttons">
                {GOOGLE_CLIENT_ID ? (
                    <div
                        ref={googleContainerRef}
                        className={`google-gsi-slot${isGoogleReady ? ' ready' : ''}`}
                    />
                ) : null}

                {!GOOGLE_CLIENT_ID || !isGoogleReady ? (
                    <button
                        type="button"
                        className="btn btn-social"
                        onClick={handleGoogleFallbackClick}
                        disabled={isBusy}
                    >
                        <GoogleIcon />
                        <span>{isBusy ? 'Signing in...' : 'Continue with Google'}</span>
                    </button>
                ) : null}

                <button
                    type="button"
                    className="btn btn-social"
                    onClick={handleGitHubClick}
                    disabled={isBusy}
                >
                    <GitHubIcon />
                    <span>Continue with GitHub</span>
                </button>
            </div>
        </div>
    )
}
