import React, { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { Alert, AlertDescription } from './ui/alert'
import { Target, DollarSign, AlertTriangle, TrendingUp, Plus, Calendar, CheckCircle } from 'lucide-react'
import { formatCurrency, getAmountColorClass } from '../utils/currency'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { cn } from './ui/utils'
import apiClient from '../utils/api'

export interface Debt {
  id: number
  name: string
  creditor?: string
  total_amount: number
  remaining_amount: number
  interest_rate: number
  minimum_payment: number
  due_date?: string
  payment_strategy: 'snowball' | 'avalanche' | 'custom'
  status: 'active' | 'paid_off' | 'consolidated'
  paid_off_at?: string
  percentage: number
  months_to_payoff?: number
  start_date?: string
  end_date?: string
  is_active?: boolean
  recent_payments?: { id: number; amount: number; payment_date: string }[]
}

export interface Budget {
  id: number
  category_name: string
  category_color?: string
  amount: number
  spent: number
  period: 'weekly' | 'monthly' | 'yearly'
  status?: string
  is_active?: boolean
}

export interface Goal {
  id: number
  name: string
  target_amount: number
  current_amount: number
  deadline?: string
  status: 'active' | 'completed' | 'paused'
  percentage?: number
  description?: string
  category?: string
}

type SwipeableDebtBudgetSummaryProps = {
  onAddPayment?: (debt: any) => void
  onNavigateToDebtTab?: () => void
  onNavigateToBudgets?: () => void
}

export function SwipeableDebtBudgetSummary({ 
  onAddPayment, 
  onNavigateToDebtTab, 
  onNavigateToBudgets 
}: SwipeableDebtBudgetSummaryProps) {
  const [currentView, setCurrentView] = useState<'debt' | 'budget' | 'goals'>('debt')
  const [debts, setDebts] = useState<Debt[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [touchStart, setTouchStart] = useState(0)
  const [touchEnd, setTouchEnd] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false)
  const [goalsDialogOpen, setGoalsDialogOpen] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [debtsRes, budgetsRes, goalsRes] = await Promise.all([
        apiClient.getDebts(),
        apiClient.getBudgets(),
        apiClient.getGoals()
      ])

      if (debtsRes && (debtsRes as any).success) {
        setDebts((debtsRes as any).debts || (debtsRes as any).data || [])
      }
      if (budgetsRes && (budgetsRes as any).success) {
        const budgetData = (budgetsRes as any).budgets || (budgetsRes as any).data || []
        setBudgets(budgetData)
      }
      if (goalsRes && (goalsRes as any).success) {
        const goalData = (goalsRes as any).goals || (goalsRes as any).data || []
        setGoals(goalData)
      }
    } catch (error) {
      console.error('Failed to load debt and budget summary:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return
    
    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > 50
    const isRightSwipe = distance < -50

    if (isLeftSwipe && currentView === 'debt') {
      switchView('budget')
    } else if (isRightSwipe && currentView === 'budget') {
      switchView('debt')
    } else if (isLeftSwipe && currentView === 'budget') {
      switchView('goals')
    } else if (isRightSwipe && currentView === 'goals') {
      switchView('budget')
    }
  }

  const switchView = (view: 'debt' | 'budget' | 'goals') => {
    if (view === currentView) return
    setIsTransitioning(true)
    setTimeout(() => {
      setCurrentView(view)
      setIsTransitioning(false)
    }, 150)
  }

  // Debt calculations
  const totalDebt = debts.reduce((sum, d) => sum + d.remaining_amount, 0)
  const totalPaid = debts.reduce((sum, d) => sum + (d.total_amount - d.remaining_amount), 0)
  const activeDebts = debts.filter(d => d.status === 'active')
  const paidOffCount = debts.filter(d => d.status === 'paid_off').length

  const weightedAPR = debts.length > 0
    ? debts.reduce((sum, d) => sum + d.interest_rate * d.remaining_amount, 0) / (totalDebt || 1)
    : 0

  const totalMinPayment = debts
    .filter(d => d.status === 'active')
    .reduce((sum, d) => sum + d.minimum_payment, 0)

  // Budget calculations
  const totalBudgeted = budgets.reduce((sum, b) => sum + (b.amount || 0), 0)
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0)
  const budgetUsed = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0

  const overBudgetCount = budgets.filter((b) => (b.amount || 0) > 0 && (b.spent || 0) >= (b.amount || 0)).length
  const avgUtilization = (() => {
    const usable = budgets.filter((b) => (b.amount || 0) > 0)
    if (usable.length === 0) return 0
    const sumPct = usable.reduce((s, b) => s + ((b.spent || 0) / (b.amount || 1)) * 100, 0)
    return sumPct / usable.length
  })()

  // Goals calculations
  const activeGoals = goals.filter((g: any) => String(g.status || '') === 'active')
  const completedGoals = goals.filter((g: any) => String(g.status || '') === 'completed')
  const totalGoals = goals.length
  const totalGoalProgress = activeGoals.reduce((sum, g: any) => sum + Number(g.current_amount || 0), 0)
  const totalGoalTarget = activeGoals.reduce((sum, g: any) => sum + Number(g.target_amount || 0), 0)
  const goalsCompletionRate = totalGoalTarget > 0 ? (totalGoalProgress / totalGoalTarget) * 100 : 0

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Financial Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Loading summary...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card 
      ref={cardRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden select-none"
    >
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          {currentView === 'debt' ? 'Debt Summary' : currentView === 'budget' ? 'Budget Summary' : 'Goals Summary'}
        </CardTitle>
        <div className="flex gap-2">
          <Button 
            variant={currentView === 'debt' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => switchView('debt')}
          >
            Debt
          </Button>
          <Button 
            variant={currentView === 'budget' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => switchView('budget')}
          >
            Budget
          </Button>
          <Button 
            variant={currentView === 'goals' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => switchView('goals')}
          >
            Goals
          </Button>
        </div>
      </CardHeader>
      
      <div className="relative">
        {/* Debt View */}
        <div className={`transition-all duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'} ${currentView === 'debt' ? 'block' : 'hidden'}`}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Total Debt</span>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold text-destructive">{formatCurrency(totalDebt)}</div>
                <div className="text-xs text-muted-foreground">Remaining balance</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Total Paid</span>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
                <div className="text-xl font-semibold text-green-500">{formatCurrency(totalPaid)}</div>
                <div className="text-xs text-muted-foreground">Progress made</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Active Debts</span>
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                </div>
                <div className="text-xl font-semibold">{activeDebts.length}</div>
                <div className="text-xs text-muted-foreground">Need attention</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Avg Interest</span>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{weightedAPR.toFixed(1)}%</div>
                <div className="text-xs text-muted-foreground">Weighted APR</div>
              </div>
            </div>

            {activeDebts.length > 0 && (
              <div className="space-y-3">
                <div className="text-sm font-medium">Next Payment Due</div>
                {activeDebts.slice(0, 2).map((debt) => (
                  <div key={debt.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                    <div>
                      <div className="font-medium text-sm">{debt.name}</div>
                      <div className="text-xs text-muted-foreground">Due: {debt.due_date ? new Date(debt.due_date).toLocaleDateString() : 'N/A'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{formatCurrency(debt.minimum_payment)}</div>
                      <div className="text-xs text-muted-foreground">Min payment</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button 
                size="sm" 
                onClick={() => onNavigateToDebtTab?.()}
                className="flex-1"
              >
                Manage Debts
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation()
                  if (activeDebts.length > 0) onAddPayment?.(activeDebts[0])
                }}
              >
                <Plus className="h-4 w-4" />
                Pay
              </Button>
            </div>
          </CardContent>
        </div>

        {/* Budget View */}
        <div className={`transition-all duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'} ${currentView === 'budget' ? 'block' : 'hidden'}`}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Budgeted</span>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{formatCurrency(totalBudgeted)}</div>
                <div className="text-xs text-muted-foreground">This period</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Spent</span>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className={`text-xl font-semibold ${getAmountColorClass(-totalSpent)}`}>
                  {formatCurrency(totalSpent)}
                </div>
                <div className="text-xs text-muted-foreground">{budgetUsed.toFixed(1)}% used</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Remaining</span>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
                <div className={`text-xl font-semibold ${getAmountColorClass(totalBudgeted - totalSpent)}`}>
                  {formatCurrency(totalBudgeted - totalSpent)}
                </div>
                <div className="text-xs text-muted-foreground">{(100 - budgetUsed).toFixed(1)}% left</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Avg Utilization</span>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{avgUtilization.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">Across categories</div>
              </div>
            </div>

            <div className="mt-2">
              <Progress
                value={budgetUsed}
                className={cn(
                  "h-2",
                  budgetUsed >= 100
                    ? "bg-destructive/20 [&>[data-slot=progress-indicator]]:bg-destructive"
                    : budgetUsed >= 80
                      ? "bg-yellow-100 [&>[data-slot=progress-indicator]]:bg-yellow-500"
                      : "bg-green-100 [&>[data-slot=progress-indicator]]:bg-green-500"
                )}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div>Over budget: {overBudgetCount}</div>
              <div>Categories: {budgets.length}</div>
            </div>

            {overBudgetCount > 0 && (
              <Alert className="border-l-4 border-l-yellow-500">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="text-sm font-medium">Budget Alert</div>
                  <div className="text-xs">{overBudgetCount} budget{overBudgetCount > 1 ? 's' : ''} exceeded</div>
                </AlertDescription>
              </Alert>
            )}

            <Button 
              size="sm" 
              onClick={() => onNavigateToBudgets?.()}
              className="w-full"
            >
              Manage Budgets
            </Button>
          </CardContent>
        </div>

        {/* Goals View */}
        <div className={`transition-all duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'} ${currentView === 'goals' ? 'block' : 'hidden'}`}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Active Goals</span>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{activeGoals.length}</div>
                <div className="text-xs text-muted-foreground">In progress</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Completed Goals</span>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
                <div className="text-xl font-semibold text-green-500">{completedGoals.length}</div>
                <div className="text-xs text-muted-foreground">Achieved</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Total Goals</span>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{totalGoals}</div>
                <div className="text-xs text-muted-foreground">All time</div>
              </div>

              <div className="p-3 rounded-md border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Completion Rate</span>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-xl font-semibold">{Math.round(goalsCompletionRate)}%</div>
                <div className="text-xs text-muted-foreground">Overall progress</div>
              </div>
            </div>

            <div className="mt-2">
              <Progress
                value={goalsCompletionRate}
                className={cn(
                  "h-2",
                  goalsCompletionRate >= 80
                    ? "bg-green-100 [&>[data-slot=progress-indicator]]:bg-green-500"
                    : goalsCompletionRate >= 40
                      ? "bg-yellow-100 [&>[data-slot=progress-indicator]]:bg-yellow-500"
                      : "bg-muted [&>[data-slot=progress-indicator]]:bg-muted-foreground"
                )}
              />
            </div>

            {activeGoals.length > 0 && (
              <div className="space-y-3">
                <div className="text-sm font-medium">Top Active Goals</div>
                {activeGoals.slice(0, 3).map((g: any) => (
                  <div key={g.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                    <div>
                      <div className="font-medium text-sm">{String(g.name || 'Goal')}</div>
                      <div className="text-xs text-muted-foreground">{formatCurrency(Number(g.current_amount || 0))} / {formatCurrency(Number(g.target_amount || 0))}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{Math.round((Number(g.current_amount || 0) / Number(g.target_amount || 1)) * 100)}%</div>
                      <div className="text-xs text-muted-foreground">progress</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button 
              size="sm" 
              onClick={() => onNavigateToBudgets?.()}
              className="w-full"
            >
              Manage Goals
            </Button>
          </CardContent>
        </div>
      </div>

      {/* Swipe indicator */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
        <div className="w-2 h-2 rounded-full bg-green-500" />
      </div>

      {/* Budget Summary Dialog */}
      <Dialog open={budgetDialogOpen} onOpenChange={setBudgetDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Budget Summary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Budgeted</div>
                <div className="text-lg font-semibold">{formatCurrency(totalBudgeted)}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Spent</div>
                <div className={`text-lg font-semibold ${getAmountColorClass(-totalSpent)}`}>{formatCurrency(totalSpent)}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Remaining</div>
                <div className={`text-lg font-semibold ${getAmountColorClass(totalBudgeted - totalSpent)}`}>{formatCurrency(totalBudgeted - totalSpent)}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Avg utilization</div>
                <div className="text-lg font-semibold">{avgUtilization.toFixed(0)}%</div>
              </div>
            </div>
            <Progress
              value={budgetUsed}
              className={cn(
                'h-2',
                budgetUsed >= 100
                  ? 'bg-destructive/20 [&>[data-slot=progress-indicator]]:bg-destructive'
                  : budgetUsed >= 80
                    ? 'bg-yellow-100 [&>[data-slot=progress-indicator]]:bg-yellow-500'
                    : 'bg-green-100 [&>[data-slot=progress-indicator]]:bg-green-500'
              )}
            />
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <div>Over budget: {overBudgetCount}</div>
              <div>Categories: {budgets.length}</div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Goals Summary Dialog */}
      <Dialog open={goalsDialogOpen} onOpenChange={setGoalsDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Goals Summary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Active Goals</div>
                <div className="text-lg font-semibold">{activeGoals.length}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Completed Goals</div>
                <div className="text-lg font-semibold">{completedGoals.length}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Total Goals</div>
                <div className="text-lg font-semibold">{totalGoals}</div>
              </div>
              <div className="p-3 rounded-md border">
                <div className="text-sm text-muted-foreground">Completion Rate</div>
                <div className="text-lg font-semibold">{Math.round(goalsCompletionRate)}%</div>
              </div>
            </div>
            <Progress
              value={goalsCompletionRate}
              className={cn(
                'h-2',
                goalsCompletionRate >= 80
                  ? 'bg-green-100 [&>[data-slot=progress-indicator]]:bg-green-500'
                  : goalsCompletionRate >= 40
                    ? 'bg-yellow-100 [&>[data-slot=progress-indicator]]:bg-yellow-500'
                    : 'bg-muted [&>[data-slot=progress-indicator]]:bg-muted-foreground'
              )}
            />
            {activeGoals.length > 0 && (
              <div className="space-y-2">
                {activeGoals.slice(0, 3).map((g: any) => (
                  <div key={g.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{String(g.name || 'Goal')}</span>
                    <span className="font-medium">
                      {formatCurrency(Number(g.current_amount || 0))} / {formatCurrency(Number(g.target_amount || 0))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}