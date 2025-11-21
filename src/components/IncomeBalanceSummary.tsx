import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { useIncome } from '../context/IncomeContext'
import { useTransactions } from '../context/TransactionsContext'
import { formatCurrency, getAmountColorClass } from '../utils/currency'
import { DollarSign, TrendingDown, AlertTriangle, Edit2 } from 'lucide-react'
import apiClient from '../utils/api'

interface IncomeBalanceSummaryProps {
  onEditIncome?: () => void
}

export function IncomeBalanceSummary({ onEditIncome }: IncomeBalanceSummaryProps) {
  const { monthlyIncome, loading: incomeLoading } = useIncome()
  const { transactions } = useTransactions()
  const [budgets, setBudgets] = useState<any[]>([])
  const [debts, setDebts] = useState<any[]>([])
  const [goals, setGoals] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const [budgetRes, debtRes, goalRes] = await Promise.all([
          apiClient.getBudgets(),
          apiClient.getDebts(),
          apiClient.getGoals()
        ])

        setBudgets((budgetRes as any)?.budgets || [])
        setDebts((debtRes as any)?.debts || [])
        setGoals((goalRes as any)?.goals || [])
      } catch (error) {
        console.error('Failed to load financial data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  // Calculate total expenses from transactions
  const totalExpenses = transactions
    .filter((tx) => (tx.type || 'expense') === 'expense')
    .reduce((sum, tx) => sum + (tx.amount || 0), 0)

  // Calculate budget allocations
  const totalBudgeted = budgets.reduce((sum, b) => sum + (b.amount || 0), 0)

  // Calculate debt payments
  const totalDebtRemaining = debts.reduce((sum, d) => sum + (d.remaining_amount || 0), 0)

  // Calculate goal allocations
  const totalGoalTarget = goals.reduce((sum, g) => sum + (g.target_amount || 0), 0)
  const totalGoalCurrent = goals.reduce((sum, g) => sum + (g.current_amount || 0), 0)

  const remainingBalance = monthlyIncome - totalExpenses

  // Calculate percentage used
  const incomeUsedPercentage = monthlyIncome > 0 ? (totalExpenses / monthlyIncome) * 100 : 0

  if (incomeLoading || isLoading) {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">Loading income data...</div>
        </CardContent>
      </Card>
    )
  }

  if (!monthlyIncome) {
    return (
      <Card className="border-yellow-500/30 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500" />
              Set Up Your Income
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            To get accurate financial insights and calculate your remaining balance, please set up your monthly income.
          </p>
          <Button
            onClick={onEditIncome}
            variant="default"
            className="gap-2"
          >
            <DollarSign className="w-4 h-4" />
            Set Monthly Income
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Income & Balance Summary
          </CardTitle>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onEditIncome}
          className="gap-2"
        >
          <Edit2 className="w-4 h-4" />
          Edit Income
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Main Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Monthly Income */}
          <div className="bg-card rounded-lg p-3 border border-border/50">
            <p className="text-xs text-muted-foreground font-medium mb-1">Monthly Income</p>
            <p className="text-lg font-bold text-primary">{formatCurrency(monthlyIncome)}</p>
          </div>

          {/* Total Expenses */}
          <div className="bg-card rounded-lg p-3 border border-border/50">
            <p className="text-xs text-muted-foreground font-medium mb-1">Total Expenses</p>
            <p className="text-lg font-bold text-red-600 dark:text-red-400">
              -{formatCurrency(totalExpenses)}
            </p>
          </div>

          {/* Remaining Balance */}
          <div className={`bg-card rounded-lg p-3 border-2 ${remainingBalance >= 0 ? 'border-green-500/30' : 'border-red-500/30'}`}>
            <p className="text-xs text-muted-foreground font-medium mb-1">Remaining Balance</p>
            <p className={`text-lg font-bold ${remainingBalance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {formatCurrency(remainingBalance)}
            </p>
          </div>

          {/* Income Used % */}
          <div className="bg-card rounded-lg p-3 border border-border/50">
            <p className="text-xs text-muted-foreground font-medium mb-1">Income Used</p>
            <p className={`text-lg font-bold ${incomeUsedPercentage > 90 ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'}`}>
              {incomeUsedPercentage.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Breakdown */}
        <div className="bg-card rounded-lg p-3 border border-border/50 space-y-2">
          <p className="text-sm font-semibold text-foreground">Financial Breakdown</p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Budget Allocations:</span>
              <span className="font-medium">{formatCurrency(totalBudgeted)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Debt Remaining:</span>
              <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(totalDebtRemaining)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Goals Target:</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">{formatCurrency(totalGoalTarget)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Goals Saved:</span>
              <span className="font-medium text-green-600 dark:text-green-400">{formatCurrency(totalGoalCurrent)}</span>
            </div>
          </div>
        </div>

        {/* Health Status */}
        {remainingBalance < 0 && (
          <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-900 dark:text-red-200">Over Budget</p>
                <p className="text-xs text-red-800 dark:text-red-300">You're spending {formatCurrency(Math.abs(remainingBalance))} more than your income. Review your expenses.</p>
              </div>
            </div>
          </div>
        )}

        {incomeUsedPercentage > 85 && remainingBalance >= 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-yellow-900 dark:text-yellow-200">High Spending</p>
                <p className="text-xs text-yellow-800 dark:text-yellow-300">You've used {incomeUsedPercentage.toFixed(1)}% of your income. Consider reducing discretionary expenses.</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
