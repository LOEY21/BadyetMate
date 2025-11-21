import { useState, useEffect, createContext, useContext, ReactNode } from 'react'
import { projectId, publicAnonKey } from '../utils/supabase/info'

interface User {
  id: string
  email: string
  name: string
  birthdate?: string
  gender?: string
}

interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  signup: (name: string, email: string, password: string, birthdate: string, gender: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null
  })

  // Check for existing session on mount
  useEffect(() => {
    checkSession()
  }, [])

  const checkSession = async () => {
    try {
      const accessToken = localStorage.getItem('access_token')
      if (!accessToken) {
        setAuthState(prev => ({ ...prev, loading: false }))
        return
      }

      // Verify the token with Supabase
      const response = await fetch(`https://${projectId}.supabase.co/auth/v1/user`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'apikey': publicAnonKey
        }
      })

      if (response.ok) {
        const userData = await response.json()
        setAuthState({
          user: {
            id: userData.id,
            email: userData.email,
            name: userData.user_metadata?.name || 'User',
            birthdate: userData.user_metadata?.birthdate,
            gender: userData.user_metadata?.gender
          },
          loading: false,
          error: null
        })
      } else {
        // Token is invalid, clear it
        localStorage.removeItem('access_token')
        setAuthState(prev => ({ ...prev, loading: false }))
      }
    } catch (error) {
      console.error('Session check error:', error)
      localStorage.removeItem('access_token')
      setAuthState(prev => ({ ...prev, loading: false }))
    }
  }

  const login = async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const response = await fetch(`https://${projectId}.supabase.co/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': publicAnonKey
        },
        body: JSON.stringify({
          email,
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error_description || data.message || 'Login failed')
      }

      // Store the access token
      localStorage.setItem('access_token', data.access_token)

      // Update auth state
      setAuthState({
        user: {
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.name || 'User',
          birthdate: data.user.user_metadata?.birthdate,
          gender: data.user.user_metadata?.gender
        },
        loading: false,
        error: null
      })
    } catch (error: any) {
      console.error('Login error:', error)
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Login failed. Please try again.'
      }))
      throw error
    }
  }

  const signup = async (name: string, email: string, password: string, birthdate: string, gender: string) => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      // Create user via our server endpoint
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-9741f83a/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          name,
          email,
          password,
          birthdate,
          gender
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed')
      }

      // Auto-login after successful signup
      await login(email, password)
    } catch (error: any) {
      console.error('Signup error:', error)
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Signup failed. Please try again.'
      }))
      throw error
    }
  }

  const logout = async () => {
    try {
      const accessToken = localStorage.getItem('access_token')
      
      if (accessToken) {
        // Sign out from Supabase
        await fetch(`https://${projectId}.supabase.co/auth/v1/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'apikey': publicAnonKey
          }
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Always clear local state
      localStorage.removeItem('access_token')
      setAuthState({
        user: null,
        loading: false,
        error: null
      })
    }
  }

  const clearError = () => {
    setAuthState(prev => ({ ...prev, error: null }))
  }

  const refreshUser = async () => {
    await checkSession()
  }

  const contextValue: AuthContextType = {
    ...authState,
    login,
    signup,
    logout,
    clearError,
    refreshUser
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}