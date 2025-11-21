export interface BudgetItem {
  name: string
  value: number
  budgeted: number
  color?: string
}

export interface MonthlySpending {
  month: string
  amount: number
}

export interface DashboardData {
  budgets: BudgetItem[]
  monthlySpending: MonthlySpending[]
  goalsCompleted: number
  goalsTotal: number
}