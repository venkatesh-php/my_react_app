export function Navbar({ path, navigate, isAuthenticated, user }) {
    return (
        <header className="navbar">
            <div className="navbar-inner">
                <a
                    href={isAuthenticated ? '/' : '/login'}
                    className="brand"
                    onClick={(event) => {
                        event.preventDefault()
                        navigate(isAuthenticated ? '/' : '/login')
                    }}
                >
                    <span className="brand-mark" aria-hidden="true">
                        A
                    </span>
                    <span className="brand-text">Auth Portal</span>
                </a>

                <nav className="nav-links" aria-label="Primary">
                    {isAuthenticated ? (
                        <>
                            <a
                                href="/"
                                className={`nav-link nav-user${path === '/' ? ' active' : ''}`}
                                title={user?.email}
                                onClick={(event) => {
                                    event.preventDefault()
                                    navigate('/')
                                }}
                            >
                                {user?.first_name || user?.email}
                            </a>
                            <a
                                href="/logout"
                                className={`nav-link nav-link-danger${path === '/logout' ? ' active' : ''}`}
                                onClick={(event) => {
                                    event.preventDefault()
                                    navigate('/logout')
                                }}
                            >
                                Logout
                            </a>
                        </>
                    ) : (
                        <>
                            <a
                                href="/login"
                                className={`nav-link${path === '/login' ? ' active' : ''}`}
                                onClick={(event) => {
                                    event.preventDefault()
                                    navigate('/login')
                                }}
                            >
                                Login
                            </a>
                            <a
                                href="/register"
                                className={`nav-link nav-link-primary${path === '/register' ? ' active' : ''}`}
                                onClick={(event) => {
                                    event.preventDefault()
                                    navigate('/register')
                                }}
                            >
                                Register
                            </a>
                        </>
                    )}
                </nav>
            </div>
        </header>
    )
}
