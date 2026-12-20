import { useState } from 'react'

export function PasswordField({
    id,
    name,
    label,
    value,
    onChange,
    placeholder,
    autoComplete,
    error,
    required = true,
    hint,
}) {
    const [visible, setVisible] = useState(false)

    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            <div className="password-wrapper">
                <input
                    id={id}
                    name={name}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
                />
                <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                >
                    {visible ? 'Hide' : 'Show'}
                </button>
            </div>
            {error ? (
                <p id={`${id}-error`} className="field-error" role="alert">
                    {error}
                </p>
            ) : hint ? (
                <p id={`${id}-hint`} className="field-hint">
                    {hint}
                </p>
            ) : null}
        </div>
    )
}
