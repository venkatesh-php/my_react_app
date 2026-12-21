import { useCallback, useEffect, useState } from 'react'
import { API_BASE } from './api/authApi'
import { Navbar } from './components/Navbar'
import { useAuth } from './context/authContext'
import { DashboardPage } from './pages/DashboardPage'
import { EditProfilePage } from './pages/EditProfilePage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { GitHubCallbackPage } from './pages/GitHubCallbackPage'
import { LoginPage } from './pages/LoginPage'
import { LogoutPage } from './pages/LogoutPage'
import { ProductsPage } from './pages/ProductsPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import './App.css'

const KNOWN_PATHS = new Set([
    '/',
    '/login',
    '/register',
    '/logout',
    '/profile/edit',
    '/products',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
    '/social/github/callback',
])

function normalizePath(pathname) {
    if (!pathname || pathname === '/') return '/'
    return pathname.replace(/\/+$/, '') || '/'
}

function App() {
    const { user, isAuthenticated, isLoading } = useAuth()
    const [path, setPath] = useState(() => normalizePath(window.location.pathname))

    const navigate = useCallback((nextPath, { replace = false } = {}) => {
        const normalized = normalizePath(nextPath)
        if (replace) {
            window.history.replaceState(null, '', normalized)
        } else if (window.location.pathname !== normalized) {
            window.history.pushState(null, '', normalized)
        }
        setPath(normalized)
    }, [])

    useEffect(() => {
        function handlePopState() {
            setPath(normalizePath(window.location.pathname))
        }

        window.addEventListener('popstate', handlePopState)
        return () => window.removeEventListener('popstate', handlePopState)
    }, [])

    let resolvedPath = path
    if (!isLoading) {
        if (!KNOWN_PATHS.has(path)) {
            resolvedPath = isAuthenticated ? '/' : '/login'
        } else if (isAuthenticated && (path === '/login' || path === '/register')) {
            resolvedPath = '/'
        } else if (!isAuthenticated && (path === '/' || path === '/profile/edit')) {
            resolvedPath = '/login'
        }
    }

    useEffect(() => {
        if (!isLoading && resolvedPath !== window.location.pathname) {
            window.history.replaceState(null, '', resolvedPath)
        }
    }, [isLoading, resolvedPath])

    let page
    if (isLoading) {
        page = (
            <section className="auth-card loading-card" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                <p className="subtitle">Checking your session...</p>
            </section>
        )
    } else if (resolvedPath === '/verify-email') {
        page = <VerifyEmailPage navigate={navigate} />
    } else if (resolvedPath === '/forgot-password') {
        page = <ForgotPasswordPage navigate={navigate} />
    } else if (resolvedPath === '/reset-password') {
        page = <ResetPasswordPage navigate={navigate} />
    } else if (resolvedPath === '/social/github/callback') {
        page = <GitHubCallbackPage navigate={navigate} />
    } else if (resolvedPath === '/products') {
        page = <ProductsPage navigate={navigate} />
    } else if (resolvedPath === '/register') {
        page = <RegisterPage navigate={navigate} />
    } else if (resolvedPath === '/logout') {
        page = <LogoutPage navigate={navigate} />
    } else if (resolvedPath === '/profile/edit' && isAuthenticated) {
        page = <EditProfilePage navigate={navigate} />
    } else if (resolvedPath === '/' && isAuthenticated) {
        page = <DashboardPage navigate={navigate} />
    } else {
        page = <LoginPage navigate={navigate} />
    }

    return (
        <div className="app-shell">
            <Navbar
                path={resolvedPath}
                navigate={navigate}
                isAuthenticated={isAuthenticated}
                user={user}
            />
            <main
                className={`main-content${resolvedPath === '/products' ? ' main-content-top' : ''}`}
            >
                {page}
            </main>
            <footer className="app-footer">
                Connected to Django API: <code>{API_BASE}</code>
            </footer>
        </div>
    )
}

export default App
