// Use Vite env variable when available; fall back to a relative path so the app
// can talk to the PHP backend served by Apache during development.
// Use a loose access to import.meta.env to avoid TS errors in environments
// where the Vite types are not present. Consumers can set VITE_API_BASE in
// a .env file (e.g. VITE_API_BASE="http://localhost/myproject/src/backend/api").
    export const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE ?? 'http://192.168.18.24/Finance%20Tracking%20Application%20(2)%20-%20Copy/src/backend/api'
    
interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      let url = `${this.baseUrl}${endpoint}`

      // Merge headers carefully so callers can override defaults
      const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {})
      
      // Add auth token from localStorage if available
      // For Capacitor compatibility, add token as query parameter if Authorization header doesn't work
      const token = typeof window !== 'undefined' ? localStorage.getItem('badyetmate_token') : null
      
      if (token) {
        // Try both methods: header and query parameter
        headers['Authorization'] = `Bearer ${token}`
        
        // Also add token as query parameter for Capacitor WebView compatibility
        const separator = url.includes('?') ? '&' : '?'
        url += `${separator}token=${encodeURIComponent(token)}`
        
        console.log('Added auth token:', {
          viaHeader: true,
          viaQuery: true,
          endpoint,
          tokenLength: token.length
        })
      } else {
        console.log('No auth token in localStorage', { endpoint })
      }

      console.log('Request details:', {
        url: url.substring(0, 100) + '...',
        method: options.method || 'GET',
        hasAuth: !!token
      })

      const response = await fetch(url, {
        credentials: 'include',
        ...options,
        headers,
      })

      // Be defensive when parsing JSON. Some PHP endpoints may return empty
      // bodies or non-JSON; check Content-Type first.
      const contentType = response.headers.get('content-type') || ''
      let data: any = null

      if (contentType.includes('application/json')) {
        // Safe JSON parse
        try {
          data = await response.json()
        } catch (e) {
          return { success: false, error: 'Invalid JSON response from server' }
        }
      } else {
        // Non-JSON responses
        const text = await response.text()
        if (!response.ok) {
          return { success: false, error: text || `HTTP ${response.status}` }
        }
        // If OK but not JSON, return a success wrapper
        return { success: true, data: (text || null) as any }
      }

      if (!response.ok) {
        return {
          success: false,
          error: (data && (data.error || data.message)) || `HTTP ${response.status}`,
        }
      }

      return data
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  // Auth methods
  async login(email: string, password: string) {
    return this.request('/auth/login.php', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  }

  async register(email: string, password: string, name: string) {
    return this.request('/auth/register.php', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })
  }

  async logout() {
    return this.request('/auth/logout.php', {
      method: 'POST',
    })
  }

  async getMe() {
    return this.request('/auth/me.php')
  }

  // Preferences (stored on PHP backend)
  async getPreferences() {
    return this.request('/user/preferences.php')
  }

  async savePreferences(preferences: any) {
    return this.request('/user/preferences.php', {
      method: 'POST',
      body: JSON.stringify(preferences),
    })
  }

  // User methods
  async updateProfile(data: { name?: string; email?: string }) {
    return this.request('/user/update-profile.php', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async changePassword(data: { current_password: string; new_password: string }) {
    return this.request('/user/change-password.php', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // Transaction methods
  async getTransactions(params?: {
    limit?: number
    offset?: number
    start_date?: string
    end_date?: string
  }) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const query = searchParams.toString()
    const endpoint = `/transactions/get.php${query ? `?${query}` : ''}`
    
    return this.request(endpoint)
  }

  async createTransaction(transaction: {
    amount: number
    type: 'income' | 'expense'
    description: string
    category_id?: number
    budget_id?: number
    goal_id?: number
    debt_id?: number
    date?: string
  }) {
    return this.request('/transactions/create.php', {
      method: 'POST',
      body: JSON.stringify(transaction),
    })
  }

  async updateTransaction(id: number, transaction: {
    amount?: number
    type?: 'income' | 'expense'
    description?: string
    category_id?: number
    date?: string
  }) {
    return this.request(`/transactions/update.php`, {
      method: 'PUT',
      body: JSON.stringify({ id, ...transaction }),
    })
  }

  async deleteTransaction(id: number) {
    return this.request(`/transactions/delete.php`, {
      method: 'DELETE',
      body: JSON.stringify({ id }),
    })
  }

  // Budget methods
  async getBudgets() {
    return this.request('/budgets/get.php')
  }

  async createBudget(budget: {
    category_id: number
    amount: number
    period: 'daily' | 'weekly' | 'monthly' | 'yearly'
    start_date?: string
    end_date?: string
    interval_count?: number
  }) {
    return this.request('/budgets/create.php', {
      method: 'POST',
      body: JSON.stringify(budget),
    })
  }

  async updateBudget(id: number, budget: {
    amount?: number
    category_id?: number
    period?: 'daily' | 'weekly' | 'monthly' | 'yearly'
    start_date?: string
    end_date?: string
    is_active?: boolean
  }) {
    return this.request('/budgets/update.php', {
      method: 'PUT',
      body: JSON.stringify({ id, ...budget }),
    })
  }

  async deleteBudget(id: number) {
    return this.request(`/budgets/delete.php?id=${id}`, {
      method: 'DELETE',
    })
  }

  // Goals methods
  async getGoals() {
    return this.request('/goals/get.php')
  }

  async createGoal(goal: {
    name: string
    target_amount: number
    current_amount?: number
    target_date?: string
    description?: string
    icon?: string
    color?: string
    priority?: 'low' | 'medium' | 'high'
  }) {
    return this.request('/goals/create.php', {
      method: 'POST',
      body: JSON.stringify(goal),
    })
  }

  async updateGoal(id: number, goal: {
    name?: string
    target_amount?: number
    current_amount?: number
    target_date?: string
    description?: string
    icon?: string
    color?: string
    priority?: 'low' | 'medium' | 'high'
    status?: 'in_progress' | 'completed' | 'paused'
  }) {
    return this.request('/goals/update.php', {
      method: 'PUT',
      body: JSON.stringify({ id, ...goal }),
    })
  }

  async deleteGoal(id: number) {
    return this.request(`/goals/delete.php?id=${id}`, {
      method: 'DELETE',
    })
  }

  // Debt methods
  async getDebts() {
    return this.request('/debts/get.php')
  }

  async createDebt(debt: {
    name: string
    creditor?: string
    total_amount: number
    remaining_amount?: number
    interest_rate?: number
    minimum_payment: number
    due_date?: string
    payment_strategy?: 'snowball' | 'avalanche' | 'custom'
  }) {
    return this.request('/debts/create.php', {
      method: 'POST',
      body: JSON.stringify(debt),
    })
  }

  async updateDebt(id: number, debt: {
    name?: string
    creditor?: string
    total_amount?: number
    remaining_amount?: number
    interest_rate?: number
    minimum_payment?: number
    due_date?: string
    payment_strategy?: 'snowball' | 'avalanche' | 'custom'
    status?: 'active' | 'paid_off' | 'consolidated'
  }) {
    return this.request('/debts/update.php', {
      method: 'PUT',
      body: JSON.stringify({ id, ...debt }),
    })
  }

  async deleteDebt(id: number) {
    return this.request(`/debts/delete.php?id=${id}`, {
      method: 'DELETE',
    })
  }

  async addDebtPayment(payment: {
    debt_id: number
    amount: number
    payment_date: string
  }) {
    return this.request('/debts/add-payment.php', {
      method: 'POST',
      body: JSON.stringify(payment),
    })
  }

  async deleteDebtPayment(id: number) {
    return this.request(`/debts/delete-payment.php?id=${id}`, {
      method: 'DELETE',
    })
  }

  // Categories methods
  async getCategories() {
    return this.request('/categories/get.php')
  }

  async createCategory(category: {
    name: string
    type: 'income' | 'expense'
    icon?: string
    color?: string
  }) {
    return this.request('/categories/create.php', {
      method: 'POST',
      body: JSON.stringify(category),
    })
  }

  // Dashboard methods
  async getDashboardData() {
    return this.request('/dashboard/get.php')
  }

  async getSpendingSummary(startDate: string, endDate: string) {
    return this.request(`/transactions/summary.php?start_date=${startDate}&end_date=${endDate}`)
  }
}

export const apiClient = new ApiClient(API_BASE_URL)

// Export individual methods for easier use
export const {
  login,
  register,
  logout,
  getMe,
  updateProfile,
  changePassword,
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  getDebts,
  createDebt,
  updateDebt,
  deleteDebt,
  deleteDebtPayment,
  addDebtPayment,
  getCategories,
  createCategory,
  getDashboardData,
  getSpendingSummary,
  getPreferences,
  savePreferences,
} = apiClient

export default apiClient