import { useState } from 'react'
import { LoginForm } from './LoginForm'
import { SignupForm } from './SignupForm'
import { usePhpAuth } from '../../hooks/usePhpAuth'

export function AuthWrapper() {
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { login, register } = usePhpAuth()

  const clearError = () => setError(null)

  const handleLogin = async (email: string, password: string) => {
    clearError()
    setLoading(true)
    try {
      const result = await login(email, password)
      if (result.error) {
        setError(result.error)
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (name: string, email: string, password: string, birthdate: string, gender: string) => {
    clearError()
    setLoading(true)
    try {
      const result = await register(email, password, name, birthdate, gender)
      if (result.error) {
        setError(result.error)
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const switchToSignup = () => {
    clearError()
    setIsLogin(false)
  }

  const switchToLogin = () => {
    clearError()
    setIsLogin(true)
  }

  if (isLogin) {
    return (
      <LoginForm
        onLogin={handleLogin}
        onSwitchToSignup={switchToSignup}
        loading={loading}
        error={error}
      />
    )
  }

  return (
    <SignupForm
      onSignup={handleSignup}
      onSwitchToLogin={switchToLogin}
      loading={loading}
      error={error}
    />
  )
}