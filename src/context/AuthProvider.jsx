import { useCallback, useEffect, useState } from 'react'
import {
    clearTokens,
    fetchProfile,
    githubSocialLogin,
    googleSocialLogin,
    hasStoredTokens,
    loginUser,
    logoutUser,
    registerUser,
    updateProfile as updateProfileApi,
} from '../api/authApi'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [isLoading, setIsLoading] = useState(() => hasStoredTokens())
    const [notice, setNotice] = useState('')

    useEffect(() => {
        let active = true

        async function loadCurrentUser() {
            if (!hasStoredTokens()) {
                setIsLoading(false)
                return
            }

            try {
                const profile = await fetchProfile()
                if (!profile?.is_email_verified) {
                    clearTokens()
                    if (active) {
                        setUser(null)
                    }
                    return
                }
                if (active) {
                    setUser(profile)
                }
            } catch {
                clearTokens()
                if (active) {
                    setUser(null)
                }
            } finally {
                if (active) {
                    setIsLoading(false)
                }
            }
        }

        loadCurrentUser()
        return () => {
            active = false
        }
    }, [])

    const register = useCallback(async (payload) => {
        const data = await registerUser(payload)
        if (data.verificationRequired) {
            setUser(null)
            setNotice('')
            return data
        }
        setUser(data.user)
        setNotice(data.message || 'Registration successful.')
        return data
    }, [])

    const login = useCallback(async (payload) => {
        const data = await loginUser(payload)
        if (data.verificationRequired) {
            setUser(null)
            setNotice('')
            return data
        }
        setUser(data.user)
        setNotice('Logged in successfully.')
        return data
    }, [])

    const loginWithGoogle = useCallback(async (idToken) => {
        const data = await googleSocialLogin(idToken)
        setUser(data.user)
        setNotice(data.message || 'Signed in with Google successfully.')
        return data
    }, [])

    const loginWithGitHub = useCallback(async (payload) => {
        const data = await githubSocialLogin(payload)
        setUser(data.user)
        setNotice(data.message || 'Signed in with GitHub successfully.')
        return data
    }, [])

    const logout = useCallback(async () => {
        const result = await logoutUser()
        setUser(null)
        setNotice('')
        return result
    }, [])

    const refreshProfile = useCallback(async () => {
        const profile = await fetchProfile()
        setUser(profile)
        return profile
    }, [])

    const updateProfile = useCallback(async (payload) => {
        const profile = await updateProfileApi(payload)
        setUser(profile)
        setNotice('Profile updated successfully.')
        return profile
    }, [])

    const clearNotice = useCallback(() => {
        setNotice('')
    }, [])

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        notice,
        clearNotice,
        register,
        login,
        loginWithGoogle,
        loginWithGitHub,
        logout,
        refreshProfile,
        updateProfile,
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
