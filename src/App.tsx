import { useState } from 'react'
import { PhpAuthProvider, usePhpAuth } from './hooks/usePhpAuth'
import { ThemeProvider } from './hooks/useTheme'
import { AccessibilityProvider, useAccessibility, useTranslation } from './hooks/useAccessibility'
import { AuthWrapper } from './components/auth/AuthWrapper'
import { MobileNavigation } from './components/MobileNavigation'
import { Dashboard } from './components/Dashboard'
import { IncomeSetupModal } from './components/IncomeSetupModal'
import { BudgetManager } from './components/BudgetManager'
import { CategoriesManager } from './components/CategoriesManager'
import { SavingsGoals } from './components/SavingsGoals'
import { DebtManager } from './components/DebtManager'
import { Transactions } from './components/Transactions'
import { ProfilePage } from './components/ProfilePage'
import { AnimatedLogo } from './components/AnimatedLogo'
import { Toaster } from './components/ui/sonner'
import { Button } from './components/ui/button'
import { User, ArrowLeft, Bell, MoreHorizontal, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react'
import { NotificationsModal } from './components/NotificationsModal'
// Removed figma asset import (not available in this environment).

import apiClient from './utils/api'
import { useEffect } from 'react'
import type { DashboardData, BudgetItem, MonthlySpending } from './types/dashboard'
import { useTransactions } from './context/TransactionsContext'
import { IncomeProvider } from './context/IncomeContext'
import { NotificationsProvider, useNotifications } from './context/NotificationsContext'
import { useIncome } from './context/IncomeContext'

function MainApp() {
  const { user, loading } = usePhpAuth()
  const { announceForScreenReader, playFeedbackSound, triggerHapticFeedback } = useAccessibility()
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showAccountView, setShowAccountView] = useState(false)
  const [previousTab, setPreviousTab] = useState('dashboard')
  const [isOnProfileMainView, setIsOnProfileMainView] = useState(true)
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [transactionFilter, setTransactionFilter] = useState<'all' | 'budget' | 'goal' | 'transaction'>('all')
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    budgets: [],
    monthlySpending: [],
    goalsCompleted: 0,
    goalsTotal: 0
  })
  const { transactions, addTransaction, refreshTransactions } = useTransactions()
  const { notifications, unreadCount, addNotification, markAllRead, clearAll } = useNotifications()
  const [autoBudgetRan, setAutoBudgetRan] = useState(false)
  const [autoDebtRan, setAutoDebtRan] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const { monthlyIncome } = useIncome()

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log('Fetching dashboard data...')
        const [budgetsResponse, goalsResponse] = await Promise.all([
          apiClient.getBudgets(),
          apiClient.getGoals()
        ]) as [any, any] // Type assertion for API responses

        console.log('Budget Response:', budgetsResponse)
        console.log('Goals Response:', goalsResponse)

        const budgetItems: BudgetItem[] = []
        const monthlySpending: MonthlySpending[] = []
        
        if (budgetsResponse?.success && Array.isArray(budgetsResponse.budgets)) {
          budgetsResponse.budgets.forEach((budget: any) => {
            console.log('Processing budget:', budget)
            // Ensure spent is a number, default to 0 if undefined
            const spent = typeof budget.spent === 'number' ? budget.spent : 0
            // Ensure amount is a number, default to 0 if undefined
            const amount = typeof budget.amount === 'number' ? budget.amount : 0

            if (budget.category_name) {
              budgetItems.push({
                name: budget.category_name,
                value: spent,
                budgeted: amount,
                color: budget.category_color || `hsl(${budgetItems.length * 45}, 70%, 50%)`
              })
            }
          })
          console.log('Processed budget items:', budgetItems)

          // Calculate monthly spending
          const currentDate = new Date()
          for (let i = 5; i >= 0; i--) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1)
            const monthYear = date.toLocaleString('default', { month: 'short', year: '2-digit' })
            monthlySpending.push({
              month: monthYear,
              amount: Math.random() * 50000 // Replace with actual data when available
            })
          }
        }

        let completed = 0
        let total = 0
        
        if (goalsResponse?.success && Array.isArray(goalsResponse.goals)) {
          completed = goalsResponse.goals.filter((goal: any) => goal.status === 'completed').length
          total = goalsResponse.goals.length
        }

        setDashboardData({
          budgets: budgetItems,
          monthlySpending,
          goalsCompleted: completed,
          goalsTotal: total
        })
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      }
    }

    if (user && !loading) {
      fetchDashboardData()
    }
  }, [user, loading])
  useEffect(() => {
    try {
      const totalBudgeted = (dashboardData?.budgets || []).reduce((s, b: any) => s + (Number((b as any).budgeted || 0)), 0)
      if (!monthlyIncome || monthlyIncome <= 0) {
        const key = `income_unset_${new Date().toISOString().slice(0,10)}`
        const flagged = localStorage.getItem(key)
        if (!flagged) { addNotification({ title: 'Monthly income not set', message: undefined, feature: 'income', type: 'warning' }); localStorage.setItem(key, '1') }
      } else if (totalBudgeted > monthlyIncome) {
        addNotification({ title: 'Budgets exceed income', message: `₱${totalBudgeted.toLocaleString()} > ₱${monthlyIncome.toLocaleString()}`, feature: 'budget', type: 'warning' })
      } else if (totalBudgeted > monthlyIncome * 0.9) {
        addNotification({ title: 'Budgets near income limit', message: `₱${totalBudgeted.toLocaleString()} of ₱${monthlyIncome.toLocaleString()}`, feature: 'budget', type: 'warning' })
      }
    } catch {}
  }, [dashboardData, monthlyIncome])

  // Automated budget & debt scheduler
  useEffect(() => {
    if (!user || loading) return
    if (autoBudgetRan && autoDebtRan) return
    const todayDateOnly = new Date().toISOString().slice(0,10)

    const computeEndDate = (startDateStr: string | undefined, period: string | undefined, intv: number = 1) => {
      if (!startDateStr) return undefined
      try {
        const start = new Date(startDateStr + 'T00:00:00')
        const end = new Date(start)
        const interval = Math.max(1, Number(intv || 1))
        if (period === 'daily') {
          end.setDate(end.getDate() + (interval - 1))
        } else if (period === 'weekly') {
          end.setDate(end.getDate() + (interval * 7 - 1))
        } else if (period === 'monthly') {
          end.setMonth(end.getMonth() + interval)
          end.setDate(end.getDate() - 1)
        } else if (period === 'yearly') {
          end.setFullYear(end.getFullYear() + interval)
          end.setDate(end.getDate() - 1)
        }
        return end.toISOString().slice(0, 10)
      } catch {
        return undefined
      }
    }

    const computeOccurrenceDates = (startDateStr: string | undefined, endDateStr: string | undefined, period: string | undefined, intv: number = 1) => {
      if (!startDateStr || !endDateStr) return [] as string[]
      try {
        const start = new Date(startDateStr + 'T00:00:00')
        const end = new Date(endDateStr + 'T00:00:00')
        const dates: string[] = []
        const interval = Math.max(1, Number(intv || 1))
        const cur = new Date(start)
        while (cur.getTime() <= end.getTime()) {
          dates.push(cur.toISOString().slice(0, 10))
          if (period === 'daily') {
            cur.setDate(cur.getDate() + interval)
          } else if (period === 'weekly') {
            cur.setDate(cur.getDate() + interval * 7)
          } else if (period === 'monthly') {
            cur.setMonth(cur.getMonth() + interval)
          } else if (period === 'yearly') {
            cur.setFullYear(cur.getFullYear() + interval)
          } else {
            break
          }
        }
        return dates
      } catch {
        return [] as string[]
      }
    }

    const ensureAutoBudgetTransactions = async () => {
      try {
        const prefsRes = await apiClient.getPreferences()
        const prefs = (prefsRes as any)?.preferences || (prefsRes as any)?.data || {}
        const autoIds: number[] = Array.isArray((prefs as any).autoDeductBudgetIds) ? (prefs as any).autoDeductBudgetIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
        if (autoIds.length === 0) { setAutoBudgetRan(true); return }
        const customIntervals = (prefs as any).customBudgetIntervals || {}

        const budgetsRes = await apiClient.getBudgets()
        const budgets: any[] = (budgetsRes as any)?.budgets || (budgetsRes as any)?.data || []

        for (const b of budgets) {
          if (!autoIds.includes(Number(b.id))) continue
          const id = Number(b.id)
          const period = (b.period || 'monthly').toString()
          let start = (b.start_date ? String(b.start_date).slice(0,10) : todayDateOnly)
          const intv = Number((customIntervals as any)[String(id)] || 1)
          let end = (b.end_date ? String(b.end_date).slice(0,10) : computeEndDate(start, period, intv))

          const todayTs = new Date(todayDateOnly + 'T00:00:00').getTime()
          const endTs = new Date((end || todayDateOnly) + 'T00:00:00').getTime()
          // If current cycle has ended, roll forward to a new cycle starting today
          if (todayTs > endTs) {
            start = todayDateOnly
            end = computeEndDate(start, period, intv) || todayDateOnly
            try {
              await apiClient.updateBudget(id, { start_date: start, end_date: end })
            } catch {}
          }

          // Query server for transactions in the cycle to avoid duplication on refresh
          let hasTxnInCycle = false
          try {
            const txRes = await apiClient.getTransactions({ start_date: start, end_date: end, limit: 100 })
            const items: any[] = (txRes as any)?.transactions || (txRes as any)?.data || []
            hasTxnInCycle = items.some((t: any) => Number((t as any).budget_id) === id)
          } catch {}

          if (!hasTxnInCycle) {
            const description = `Automated Budget: ${b.category_name || 'Budget'}`
            const amt = Number(b.amount || 0)
            if (amt > 0) {
              await addTransaction({ amount: amt, type: 'expense', description, category_id: Number(b.category_id) || undefined, budget_id: id, date: new Date().toISOString() })
              addNotification({ title: 'Automated budget expense recorded', message: `${b.category_name || 'Budget'} • ₱${amt.toLocaleString()}`, feature: 'budget', type: 'success' })
            }
          }
        }

        await refreshTransactions()
      } catch (err) {
        console.error('Auto budget scheduler error', err)
      } finally {
        setAutoBudgetRan(true)
      }
    }

    const ensureAutoDebtPayments = async () => {
      try {
        const prefsRes = await apiClient.getPreferences()
        const prefs = (prefsRes as any)?.preferences || (prefsRes as any)?.data || {}
        const autoIds: number[] = Array.isArray((prefs as any).autoPayDebtIds) ? (prefs as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
        if (autoIds.length === 0) return
        const customIntervals = (prefs as any).customDebtIntervals || {}
        const periods = (prefs as any).debtPeriods || {}
        const starts = (prefs as any).debtStartDates || {}

        const debtsRes = await apiClient.getDebts()
        const debts: any[] = (debtsRes as any)?.debts || (debtsRes as any)?.data || []

        for (const d of debts) {
          const id = Number(d.id)
          if (!autoIds.includes(id)) continue
          const period = String((periods as any)[String(id)] || 'monthly')
          let start = String((starts as any)[String(id)] || todayDateOnly)
          const intv = Number((customIntervals as any)[String(id)] || 1)
          let end = computeEndDate(start, period, intv)

          const todayTs = new Date(todayDateOnly + 'T00:00:00').getTime()
          const endTs = new Date((end || todayDateOnly) + 'T00:00:00').getTime()
          if (todayTs > endTs) {
            start = todayDateOnly
            end = computeEndDate(start, period, intv) || todayDateOnly
            try {
              // store rolled start in preferences
              await apiClient.savePreferences({ ...(prefs || {}), debtStartDates: { ...(starts || {}), [String(id)]: start } })
            } catch {}
          }

          let hasTxnInCycle = false
          try {
            const txRes = await apiClient.getTransactions({ start_date: start, end_date: end, limit: 100 })
            const items: any[] = (txRes as any)?.transactions || (txRes as any)?.data || []
            hasTxnInCycle = items.some((t: any) => Number((t as any).debt_id) === id)
          } catch {}
          try {
            const debtsRes2 = await apiClient.getDebts()
            const debts2: any[] = (debtsRes2 as any)?.debts || (debtsRes2 as any)?.data || []
            const target = debts2.find((x: any) => Number(x?.id) === id)
            const pays: any[] = Array.isArray(target?.recent_payments) ? target.recent_payments : []
            const inRange = pays.some((p: any) => {
              const pd = String((p?.payment_date || '')).slice(0,10)
              return pd >= start && pd <= (end || start)
            })
            const todayHas = pays.some((p: any) => String((p?.payment_date || '')).slice(0,10) === todayDateOnly)
            hasTxnInCycle = hasTxnInCycle || inRange || todayHas
          } catch {}

          try {
            const skipKey = `skip_auto_debt_${id}_${todayDateOnly}`
            const shouldSkip = localStorage.getItem(skipKey)
            if (shouldSkip) { continue }
          } catch {}

          const occDates = computeOccurrenceDates(start, (end || todayDateOnly), period, intv)
          const shouldPayToday = occDates.includes(todayDateOnly)
          if (!shouldPayToday) { continue }

          if (!hasTxnInCycle) {
            const description = `Automated Debt Payment: ${d.name || 'Debt'}`
            const amt = Number(d.minimum_payment || 0)
            if (amt > 0) {
              try { await apiClient.addDebtPayment({ debt_id: id, amount: amt, payment_date: todayDateOnly }) } catch {}
              await addTransaction({ amount: amt, type: 'expense', description, debt_id: id, date: new Date().toISOString() })
              addNotification({ title: 'Automated debt payment recorded', message: `${d.name || 'Debt'} • ₱${amt.toLocaleString()}`, feature: 'debt', type: 'success' })
            }
          }
        }

        await refreshTransactions()
      } catch (err) {
        console.error('Auto debt scheduler error', err)
      } finally {
        setAutoDebtRan(true)
      }
    }

    // Run once on app load
    if (!autoBudgetRan) ensureAutoBudgetTransactions()
    if (!autoDebtRan) ensureAutoDebtPayments()
  }, [user, loading, autoBudgetRan])
  useEffect(() => {
    const now = new Date()
    const next = new Date(now)
    next.setHours(24,0,0,0)
    const delay = Math.max(0, next.getTime() - now.getTime())
    const t1 = window.setTimeout(() => { setAutoBudgetRan(false); setAutoDebtRan(false) }, delay)
    const t2 = window.setInterval(() => { setAutoBudgetRan(false); setAutoDebtRan(false) }, 86400000)
    return () => { clearTimeout(t1); clearInterval(t2) }
  }, [])

  // Show auth wrapper if not authenticated
  if (!user && !loading) {
    return <AuthWrapper />
  }

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <AnimatedLogo />
      </div>
    )
  }

  const handleBackClick = () => {
    // Provide feedback for accessibility
    playFeedbackSound('click')
    triggerHapticFeedback('light')
    
    if (showAccountView) {
      // Check if ProfilePage can handle the back navigation internally
      const profilePageBackHandler = (window as any).profilePageBackHandler
      if (profilePageBackHandler && profilePageBackHandler()) {
        // ProfilePage handled the navigation internally
        announceForScreenReader('Navigated back to account settings')
        return
      }
      
      // If we're on the main profile view, exit account view
      if (isOnProfileMainView) {
        setActiveTab(previousTab)
        setShowAccountView(false)
        announceForScreenReader(`Returned to ${previousTab} tab`)
      }
    }
  }

  const renderActiveComponent = () => {
    // If in account view, show ProfilePage with account view context
    if (showAccountView) {
      return (
        <ProfilePage 
          inAccountView={true} 
          onNavigationChange={setIsOnProfileMainView}
        />
      )
    }
    
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard 
          budgetData={dashboardData.budgets}
          monthlySpending={dashboardData.monthlySpending}
          goalsCompleted={dashboardData.goalsCompleted}
          goalsTotal={dashboardData.goalsTotal}
          onOpenIncomeModal={() => setIncomeModalOpen(true)}
          onAddDebtPayment={() => setActiveTab('debt')}
          onNavigateToDebtTab={() => setActiveTab('debt')}
          onNavigateToBudgets={() => setActiveTab('budget')}
        />
      case 'budget':
        return <BudgetManager onNavigateToTransactions={() => { setTransactionFilter('budget'); setActiveTab('transactions') }} />
      case 'categories':
        return <CategoriesManager />
      case 'savings':
        return <SavingsGoals onNavigateToTransactions={() => { setTransactionFilter('goal'); setActiveTab('transactions') }} />
      case 'debt':
        return <DebtManager onNavigateToTransactions={() => { setTransactionFilter('debt'); setActiveTab('transactions') }} />
      case 'transactions':
        return <Transactions initialFilter={transactionFilter} />
      default:
        return <Dashboard 
          budgetData={dashboardData.budgets}
          monthlySpending={dashboardData.monthlySpending}
          goalsCompleted={dashboardData.goalsCompleted}
          goalsTotal={dashboardData.goalsTotal}
        />
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Skip Links for Accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <a href="#navigation" className="skip-link">
        Skip to navigation
      </a>
      
      {/* Mobile Header */}
      <header className="relative overflow-hidden" role="banner">
        {/* Background Gradient */}
        <div className="absolute inset-0 header-gradient opacity-20"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent opacity-30"></div>
        
        {/* Header Content */}
        <div className="relative backdrop-blur-enhanced bg-card/90 border-b border-border/50 px-6 py-6 flex items-center justify-between header-spacious mobile-header-spacing">
          {/* Left: Logo or Back Button */}
          <div className="flex items-center">
            {showAccountView ? (
              <Button
                variant="ghost"
                size="lg"
                onClick={handleBackClick}
                className="flex items-center gap-3 text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-all duration-200 rounded-full px-4 py-3"
                aria-label={`${t('back')} to previous page`}
              >
                <ArrowLeft className="h-6 w-6" />
                <span className="font-medium text-base">{t('back')}</span>
              </Button>
            ) : (
              <div className="flex items-center gap-4">
                <div className="relative logo-container">
                  <AnimatedLogo />
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow-sm">
                    <div className="w-2.5 h-2.5 bg-white rounded-full status-pulse"></div>
                  </div>
                </div>
                <div className="flex flex-col header-mobile-hidden">
                  <span className="text-sm font-bold text-foreground">BadyetMate</span>
                  <span className="text-xs text-muted-foreground font-medium tracking-wide">
                    Personal Finance
                  </span>
                </div>
              </div>
            )}
          </div>
          
          {/* Center: Personalized Greeting */}
          {!showAccountView && (
            <div className="flex-1 text-center px-4">
              <div className="flex flex-col items-center">
                <span className="text-sm text-muted-foreground font-medium">
                  {(() => {
                    const hour = new Date().getHours()
                    if (hour < 12) return 'Good morning'
                    if (hour < 17) return 'Good afternoon'
                    return 'Good evening'
                  })()}
                </span>
                <span className="text-xl greeting-text mt-1">
                  {user?.name?.split(' ')[0] || 'Ka BadyetMate'}
                </span>
              </div>
            </div>
          )}
          
          {/* Account View Title with enhanced styling */}
          {showAccountView && (
            <div className="flex-1 text-center px-4">
              <div className="flex flex-col items-center">
                <span className="text-sm text-muted-foreground font-medium">Settings</span>
                <span className="text-xl font-bold text-foreground mt-1">My Account</span>
                <div className="flex items-center gap-1 mt-2">
                  <div className="w-8 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent rounded-full"></div>
                </div>
              </div>
            </div>
          )}
          
          {/* Right: My Account Button with enhancements */}
          {!showAccountView && (
            <div className="flex items-center gap-2">
              {/* Quick Balance Preview */}
              <div className="hidden sm:flex flex-col items-end mr-2">
                <span className="text-xs text-muted-foreground font-medium">Balance</span>
                <span className="text-sm font-bold balance-preview">₱25,430</span>
              </div>
              
              <Button
                variant="ghost"
                size="lg"
                className="relative p-3 header-button hover:bg-primary/10 transition-all duration-200 rounded-full"
                aria-label="Notifications"
                onClick={() => setNotificationsOpen(true)}
              >
                <div className="relative">
                  <Bell className="w-6 h-6 text-muted-foreground" />
                  {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 min-w-4 h-4 bg-destructive rounded-full flex items-center justify-center notification-badge px-1">
                      <span className="text-xs text-white font-bold">{Math.min(unreadCount, 99)}</span>
                    </div>
                  )}
                </div>
              </Button>
              
              {/* My Account Button */}
              <Button
                variant="ghost"
                size="lg"
                onClick={() => {
                  playFeedbackSound('click')
                  triggerHapticFeedback('light')
                  setPreviousTab(activeTab)
                  setShowAccountView(true)
                  setIsOnProfileMainView(true)
                  announceForScreenReader('Opened account settings')
                }}
                className="relative flex items-center gap-3 header-button hover:bg-primary/10 transition-all duration-200 rounded-full px-4 py-3 group"
                aria-label="Open my account settings"
              >
                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent-foreground rounded-full flex items-center justify-center avatar-glow">
                    <User className="h-5 w-5 text-white" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-card rounded-full status-pulse"></div>
                </div>
                <div className="hidden sm:flex flex-col items-start">
                  <span className="text-xs text-muted-foreground font-medium">Account</span>
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {user?.name?.split(' ')[0] || 'User'}
                  </span>
                </div>
              </Button>
            </div>
          )}
          
          {/* Right spacer when in account view */}
          {showAccountView && (
            <div className="w-24 flex justify-end">
              <Button
                variant="ghost"
                size="lg"
                className="p-3 header-button hover:bg-primary/10 transition-all duration-200 rounded-full"
                aria-label="Header menu"
              >
                <MoreHorizontal className="w-6 h-6 text-muted-foreground" />
              </Button>
            </div>
          )}
        </div>
        
        {/* Subtle Bottom Glow */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>
      </header>
      
      {/* Main Content */}
      <main id="main-content" className={`flex-1 overflow-auto ${showAccountView ? 'pb-4' : 'pb-20'}`} role="main" aria-label="Main content">
        {renderActiveComponent()}
      </main>
      
      {/* Bottom Navigation - Hidden in Account View */}
      {!showAccountView && (
        <nav id="navigation" role="navigation" aria-label="Main navigation">
          <MobileNavigation activeTab={activeTab} onTabChange={setActiveTab} />
        </nav>
      )}
      
      {/* Toast Notifications */}
      <Toaster />
      <NotificationsModal open={notificationsOpen} onOpenChange={setNotificationsOpen} />
      <IncomeSetupModal isOpen={incomeModalOpen} onClose={() => setIncomeModalOpen(false)} />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <PhpAuthProvider>
          <IncomeProvider>
            <NotificationsProvider>
              <MainApp />
            </NotificationsProvider>
          </IncomeProvider>
        </PhpAuthProvider>
      </AccessibilityProvider>
    </ThemeProvider>
  )
}