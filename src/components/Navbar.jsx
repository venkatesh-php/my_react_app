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
              <span className="nav-user" title={user?.email}>
                {user?.first_name || user?.email}
              </span>
              <a
                href="/"
                className={`nav-link${path === '/' ? ' active' : ''}`}
                onClick={(event) => {
                  event.preventDefault()
                  navigate('/')
                }}
              >
                Account
              </a>
              <a
                href="/profile/edit"
                className={`nav-link${path === '/profile/edit' ? ' active' : ''}`}
                onClick={(event) => {
                  event.preventDefault()
                  navigate('/profile/edit')
                }}
              >
                Edit profile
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
