import { useState } from 'react'
import { ApiError } from '../api/authApi'
import { PasswordField } from '../components/PasswordField'
import { useAuth } from '../context/authContext'

export function LoginPage({ navigate }) {
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')

    const nextErrors = {}
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.'
    }
    if (!form.password) {
      nextErrors.password = 'Password is required.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      await login(form)
      navigate('/')
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors || {})
        setFormError(error.message)
      } else {
        setFormError('Something went wrong while signing in.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-card" aria-labelledby="login-heading">
      <div className="card-header">
        <p className="eyebrow">Welcome back</p>
        <h1 id="login-heading">Sign in</h1>
        <p className="subtitle">
          Log in with your email and password to access your account.
        </p>
      </div>

      {formError ? (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
          />
          {fieldErrors.email ? (
            <p id="login-email-error" className="field-error" role="alert">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={fieldErrors.password}
        />

        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="card-footer">
        Don&apos;t have an account?{' '}
        <a
          href="/register"
          onClick={(event) => {
            event.preventDefault()
            navigate('/register')
          }}
        >
          Create one
        </a>
      </p>
    </section>
  )
}
