import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { Alert, AlertDescription } from './ui/alert'
import { Target, DollarSign, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react'
import { formatCurrency, getAmountColorClass } from '../utils/currency'
import { cn } from './ui/utils'
import apiClient from '../utils/api'

export interface Goal {
  id: number
  name: string
  target_amount: number
  current_amount: number
  deadline?: string
  status: 'active' | 'completed' | 'paused'
  percentage: number
  category?: string
}

type GoalsAndBudgetsSummaryProps = {
  onNavigateToSavings?: () => void
  onNavigateToBudgets?: () => void
}

export function GoalsAndBudgetsSummary({ onNavigateToSavings, onNavigateToBudgets }: GoalsAndBudgetsSummaryProps) {
  const [goals, setGoals] = useState<Goal[]>([])
  const [budgets, setBudgets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [goalsRes, budgetsRes] = await Promise.all([
        apiClient.getGoals(),
        apiClient.getBudgets()
      ])

      if (goalsRes && (goalsRes as any).success) {
        setGoals((goalsRes as any).goals || (goalsRes as any).data || [])
      }
      if (budgetsRes && (budgetsRes as any).success) {
        setBudgets((budgetsRes as any).budgets || (budgetsRes as any).data || [])
      }
    } catch (error) {
      console.error('Failed to load goals and budgets summary:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeGoals = goals.filter(g => g.status === 'active')
  const completedGoals = goals.filter(g => g.status === 'completed')
  const totalGoals = goals.length

  const totalGoalProgress = activeGoals.reduce((sum, g) => sum + (g.current_amount || 0), 0)
  const totalGoalTarget = activeGoals.reduce((sum, g) => sum + (g.target_amount || 0), 0)
  const goalsCompletionRate = totalGoalTarget > 0 ? (totalGoalProgress / totalGoalTarget) * 100 : 0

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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Goals & Budgets Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Loading summary...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Goals & Budgets Summary
        </CardTitle>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => onNavigateToSavings?.()}>Savings</Button>
          <Button variant="ghost" size="sm" onClick={() => onNavigateToBudgets?.()}>Budgets</Button>
          <Button variant="ghost" size="sm" onClick={loadData}>Refresh</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Goals Section */}
          <div className="p-3 rounded-md border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Goals</span>
              <Target className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="mt-2 flex items-end justify-between">
              <div className="text-xl font-semibold">{completedGoals.length}/{totalGoals}</div>
              <div className="text-xs text-muted-foreground">{Math.round(goalsCompletionRate)}%</div>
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
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <div>Active: {activeGoals.length}</div>
              <div>Completed: {completedGoals.length}</div>
            </div>
            {activeGoals.length > 0 && (
              <div className="mt-3 space-y-2">
                {activeGoals.slice(0, 2).map((goal) => (
                  <div key={goal.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{goal.name}</span>
                    <span className={cn("font-medium", getAmountColorClass(goal.current_amount - goal.target_amount))}>
                      {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
                    </span>
                  </div>
                ))}
                {activeGoals.length > 2 && (
                  <div className="text-xs text-muted-foreground">+{activeGoals.length - 2} more goals</div>
                )}
              </div>
            )}
          </div>

          {/* Budgets Section */}
          <div className="p-3 rounded-md border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Budgets</span>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-muted-foreground">Budgeted</div>
                <div className="font-semibold">{formatCurrency(totalBudgeted)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Spent</div>
                <div className={getAmountColorClass(-totalSpent)}>{formatCurrency(totalSpent)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Remaining</div>
                <div className={getAmountColorClass(totalBudgeted - totalSpent)}>{formatCurrency(totalBudgeted - totalSpent)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Avg utilization</div>
                <div className="font-semibold">{avgUtilization.toFixed(0)}%</div>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <div>Over budget: {overBudgetCount}</div>
              <div>Categories: {budgets.length}</div>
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
            {overBudgetCount > 0 && (
              <Alert className="mt-3 border-l-4 border-l-yellow-500">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="text-sm font-medium">Budget Alert</div>
                  <div className="text-xs">{overBudgetCount} budget{overBudgetCount > 1 ? 's' : ''} exceeded</div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}