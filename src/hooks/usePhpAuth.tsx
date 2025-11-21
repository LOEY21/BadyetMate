import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

interface User {
  id: string
  email: string
  name: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ error?: string }>
  register: (email: string, password: string, name: string, birthdate: string, gender: string) => Promise<{ error?: string }>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

// Prefer the shared API_BASE_URL from `src/utils/api.ts` so the app can be
// configured with VITE_API_BASE and the frontend/backend stay in sync.
import { API_BASE_URL } from '../utils/api'

export function PhpAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('badyetmate_token') : null
      let url = `${API_BASE_URL}/auth/me.php`
      if (token) {
        const sep = url.includes('?') ? '&' : '?'
        url = `${url}${sep}token=${encodeURIComponent(token)}`
      }
      console.log('Checking auth with URL:', url)
      const response = await fetch(url, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      console.log('Auth check response status:', response.status)

      if (response.ok) {
        // Defensive parse: only parse JSON when content-type says so
        const ct = response.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          const data = await response.json()
          console.log('Auth check successful, user:', data.user)
          if (data.success && data.user) {
            setUser(data.user)
          }
        } else {
          // Read and log the full response body to help debugging backend HTML/errors
          const text = await response.text()
          console.warn('me.php returned non-JSON response', response.status, text)
        }
      } else {
        console.log('Auth check failed with status:', response.status)
      }
    } catch (error) {
      console.error('Auth check error:', error, {
        message: error instanceof Error ? error.message : String(error)
      })
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    console.log('Login attempt with email:', email)
    console.log('API_BASE_URL:', API_BASE_URL)
    
    // Try GET first (works reliably in current environment)
    try {
      const url = `${API_BASE_URL}/auth/login.php?${new URLSearchParams({ email, password }).toString()}`
      console.log('Attempting GET request to:', url)
      const getResp = await fetch(url, { 
        method: 'GET',
        credentials: 'include', 
        cache: 'no-store',
        headers: {
          'Accept': 'application/json',
        }
      })
      console.log('GET response status:', getResp.status)
      console.log('GET response headers:', {
        contentType: getResp.headers.get('content-type'),
        corsOrigin: getResp.headers.get('access-control-allow-origin'),
      })
      
      const ct = getResp.headers.get('content-type') || ''
      if (getResp.ok && ct.includes('application/json')) {
        const data = await getResp.json()
        console.log('GET response data:', data)
        if (data.success) {
          // Store auth token in localStorage for Capacitor compatibility
          if (data.token) {
            localStorage.setItem('badyetmate_token', data.token)
            console.log('Auth token saved to localStorage')
          }
          setUser(data.user)
          return {}
        }
        // Fall through to POST attempt if server returned error
      } else if (!getResp.ok) {
        const text = await getResp.text()
        console.log('GET response not OK, body:', text)
      }
    } catch (error) {
      console.error('GET request failed:', error, {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      })
    }

    // Then try POST (form-encoded)
    try {
      const postUrl = `${API_BASE_URL}/auth/login.php`
      console.log('Attempting POST request to:', postUrl)
      const postResp = await fetch(postUrl, {
        method: 'POST',
        credentials: 'include',
        headers: { 
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: new URLSearchParams({ email, password }).toString(),
      })
      console.log('POST response status:', postResp.status)
      console.log('POST response headers:', {
        contentType: postResp.headers.get('content-type'),
        corsOrigin: postResp.headers.get('access-control-allow-origin'),
      })
      
      const ct2 = postResp.headers.get('content-type') || ''
      if (!ct2.includes('application/json')) {
        const text = await postResp.text()
        console.log('POST response is not JSON:', text)
        return { error: 'Server returned non-JSON response' }
      }
      const data2 = await postResp.json()
      console.log('POST response data:', data2)
      if (postResp.ok && data2.success) {
        // Store auth token in localStorage for Capacitor compatibility
        if (data2.token) {
          localStorage.setItem('badyetmate_token', data2.token)
          console.log('Auth token saved to localStorage')
        }
        setUser(data2.user)
        return {}
      }
      return { error: data2.error || 'Login failed' }
    } catch (error) {
      console.error('Login error - POST failed:', error)
      console.error('Error details:', {
        message: error instanceof Error ? error.message : String(error),
        type: error instanceof Error ? error.name : typeof error,
        stack: error instanceof Error ? error.stack : undefined
      })
      return { error: `Network error: ${error instanceof Error ? error.message : 'Unknown error'}` }
    }
  }

  const register = async (email: string, password: string, name: string, birthdate: string, gender: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register.php`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          email,
          password,
          name,
          date_of_birth: birthdate,
          gender,
        }).toString(),
      })

      const ct = response.headers.get('content-type') || ''
      if (!ct.includes('application/json')) {
        return { error: 'Invalid response from server' }
      }

      const data = await response.json()

      if (response.ok && data.success) {
        // Store auth token in localStorage for Capacitor compatibility
        if (data.token) {
          localStorage.setItem('badyetmate_token', data.token)
          console.log('Registration token saved to localStorage')
        }
        setUser(data.user)
        return {}
      } else {
        return { error: data.error || 'Registration failed' }
      }
    } catch (error) {
      console.error('Registration error:', error)
      return { error: 'Network error. Please try again.' }
    }
  }

  const logout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout.php`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
    }
  }

  const refreshUser = async () => {
    // Re-run the auth check to refresh the user object
    await checkAuth()
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function usePhpAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('usePhpAuth must be used within a PhpAuthProvider')
  }
  return context
}