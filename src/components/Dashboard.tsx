import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line } from 'recharts'
import { DollarSign, TrendingUp, TrendingDown, Target, Lightbulb, AlertTriangle, CheckCircle, Info } from 'lucide-react'
import { formatCurrency, getAmountColorClass } from '../utils/currency'
import { BudgetStatusCard } from './BudgetStatusCard'
import { IncomeBalanceSummary } from './IncomeBalanceSummary'
import { cn } from './ui/utils'
import { DebtSummaryCard } from './DebtSummaryCard'
import { SwipeableDebtBudgetSummary } from './SwipeableDebtBudgetSummary'
import { useTransactions } from '../context/TransactionsContext'

// Remove all embedded default/sample data. The component now accepts optional props
// and renders helpful placeholders when data is not provided.
type BudgetItem = {
  name: string
  value: number
  budgeted: number
  color?: string
}

type MonthlySpending = {
  month: string
  amount: number
}

type DashboardProps = {
  budgetData?: BudgetItem[] | null
  monthlySpending?: MonthlySpending[] | null
  goalsCompleted?: number | null
  goalsTotal?: number | null
  onOpenIncomeModal?: () => void
  onAddDebtPayment?: (debt: any) => void
  onNavigateToDebtTab?: () => void
  onNavigateToBudgets?: () => void
}

export function Dashboard(props?: DashboardProps) {
  // Add console logs to debug incoming data
  console.log('Dashboard Props:', {
    budgetData: props?.budgetData,
    monthlySpending: props?.monthlySpending,
    goalsCompleted: props?.goalsCompleted,
    goalsTotal: props?.goalsTotal
  })

  // Data must come from props (or a parent loader). No more embedded demo/sample inputs.
  const budgetData = props?.budgetData ?? []
  const monthlySpending = props?.monthlySpending ?? []
  const goalsCompleted = props?.goalsCompleted ?? null
  const goalsTotal = props?.goalsTotal ?? null

  const { transactions } = useTransactions()
  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const thisMonthDailySpending = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1
    const total = (transactions || []).reduce((sum, t: any) => {
      const raw = (t.date || t.created_at || '')
      const key = raw && raw.includes(' ') && !raw.includes('T') ? raw.replace(' ', 'T') : raw
      const d = key ? new Date(key) : undefined
      if (!d) return sum
      if ((t.type || '').toLowerCase() !== 'expense') return sum
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === day
        ? sum + Number(t.amount || 0)
        : sum
    }, 0)
    return { day, amount: total }
  })

  const totalBudgeted = budgetData.reduce((sum, item) => sum + (item.budgeted || 0), 0)
  const totalSpent = budgetData.reduce((sum, item) => sum + (item.value || 0), 0)
  const budgetUsed = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0

  // Generate recommendations; if there's no data, return a single prompt recommendation.
  const generateRecommendations = () => {
    const recommendations: any[] = []

    if (!budgetData || budgetData.length === 0) {
      recommendations.push({
        type: 'info',
        icon: Info,
        category: 'No data',
        title: 'No budgets yet',
        message: 'Add budgets or connect your account to start getting recommendations.',
        action: 'Go to Budgets to add your first budget'
      })
      return recommendations
    }

    // analyze categories
    budgetData.forEach((item) => {
      const usagePercentage = item.budgeted > 0 ? (item.value / item.budgeted) * 100 : 0
      if (usagePercentage > 90) {
        recommendations.push({
          type: 'warning',
          icon: AlertTriangle,
          category: item.name,
          title: `${item.name} Budget Alert`,
          message: `You've used ${usagePercentage.toFixed(0)}% of your ${item.name.toLowerCase()} budget. Consider reducing expenses in this category.`,
          action: `Review recent ${item.name} transactions`
        })
      } else if (usagePercentage < 50) {
        recommendations.push({
          type: 'success',
          icon: CheckCircle,
          category: item.name,
          title: `Good job on ${item.name}!`,
          message: `You're using ${usagePercentage.toFixed(0)}% of the ${item.name} budget. Consider moving surplus to savings.`,
          action: `Allocate to savings or emergency fund`
        })
      }
    })

    if (budgetUsed > 85) {
      recommendations.push({
        type: 'warning',
        icon: AlertTriangle,
        category: 'Overall',
        title: 'Budget Overrun Risk',
        message: `You've used ${budgetUsed.toFixed(1)}% of your total budget. Focus on essential expenses only.`,
        action: 'Review and reduce non-essential spending'
      })
    } else if (budgetUsed > 0 && budgetUsed < 70) {
      recommendations.push({
        type: 'info',
        icon: Lightbulb,
        category: 'Overall',
        title: 'Savings Opportunity',
        message: `You're under budget by ${(100 - budgetUsed).toFixed(1)}%. Consider boosting your savings.`,
        action: `Increase emergency fund by ${formatCurrency(totalBudgeted - totalSpent)}`
      })
    }

    if (monthlySpending && monthlySpending.length >= 3) {
      const lastThreeMonths = monthlySpending.slice(-3)
      const averageSpending = lastThreeMonths.reduce((s, m) => s + (m.amount || 0), 0) / 3
      const currentMonth = lastThreeMonths[lastThreeMonths.length - 1]?.amount || 0
      if (averageSpending > 0 && currentMonth > averageSpending * 1.1) {
        recommendations.push({
          type: 'warning',
          icon: TrendingUp,
          category: 'Trend',
          title: 'Spending Increase Detected',
          message: `This month's spending is ${((currentMonth / averageSpending - 1) * 100).toFixed(0)}% higher than your 3-month average.`,
          action: 'Review recent transactions for unusual expenses'
        })
      }
    }

    recommendations.push({
      type: 'info',
      icon: Info,
      category: 'Tip',
      title: 'Savings tip',
      message: 'Try a small weekly savings plan and increase contributions when possible.',
      action: 'Start small and increase gradually'
    })

    return recommendations.slice(0, 5)
  }

  const recommendations = generateRecommendations()

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <h2>Financial Overview</h2>
        <p className="text-muted-foreground text-sm">Kumusta ang inyong pera? Your financial health at a glance</p>
      </div>

      {/* Income & Balance Summary */}
      <IncomeBalanceSummary onEditIncome={props?.onOpenIncomeModal} />

      {/* Swipeable Debt/Budget/Goals Summary */}
      <SwipeableDebtBudgetSummary 
        onAddPayment={props?.onAddDebtPayment} 
        onNavigateToDebtTab={props?.onNavigateToDebtTab}
        onNavigateToBudgets={props?.onNavigateToBudgets}
      />

      {/* Goals Test Component - Temporary for testing */}
      {/* <GoalsTest /> */}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Budget</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl">{formatCurrency(totalBudgeted)}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Spent</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl ${getAmountColorClass(-totalSpent)}`}>
              {formatCurrency(totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground">{budgetUsed.toFixed(1)}% of budget</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Remaining</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl ${getAmountColorClass(totalBudgeted - totalSpent)}`}>
              {formatCurrency(totalBudgeted - totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground">{(100 - budgetUsed).toFixed(1)}% remaining</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Savings Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl">{goalsCompleted !== null && goalsTotal !== null ? `${goalsCompleted}/${goalsTotal}` : '—'}</div>
            <p className="text-xs text-muted-foreground">{goalsTotal ? 'Goals on track' : 'No goals yet'}</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {/* AI-Powered Financial Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              BadyetMate Recommendations
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Personalized insights based on your spending patterns
            </p>
          </CardHeader>
            <CardContent className="space-y-3">
            {recommendations.map((rec, index) => {
              const IconComponent = rec.icon
              const getAlertVariant = () => {
                switch (rec.type) {
                  case 'warning': return 'destructive'
                  case 'success': return 'default'
                  case 'info': return 'default'
                  default: return 'default'
                }
              }
              
              return (
                <Alert key={index} variant={getAlertVariant()} className="border-l-4 border-l-primary">
                  <IconComponent className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{rec.title}</h4>
                        <Badge variant="outline" className="text-xs">
                          {rec.category}
                        </Badge>
                      </div>
                      <p className="text-sm">{rec.message}</p>
                      {rec.action && (
                        <p className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                          💡 {rec.action}
                        </p>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )
            })}
          </CardContent>
        </Card>



        <Card>
          <CardHeader>
            <CardTitle>This Month Spending</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={thisMonthDailySpending}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip formatter={(value) => [formatCurrency(Number(value)), 'Spent']} />
                <Line type="monotone" dataKey="amount" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
