import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { formatCurrency } from '../utils/currency'
import { cn } from './ui/utils'

interface BudgetStatusCardProps {
  category: string
  spent: number
  budgeted: number
  icon?: string
  color?: string
}

export function BudgetStatusCard({ category, spent, budgeted, icon = '💰', color = '#10b981' }: BudgetStatusCardProps) {
  const percentage = (spent / budgeted) * 100
  const remaining = budgeted - spent

  const getStatusColor = (percent: number) => {
    if (percent >= 100) return 'bg-red-100 text-red-700'
    if (percent >= 80) return 'bg-yellow-100 text-yellow-700'
    return 'bg-green-100 text-green-700'
  }

  const getProgressClass = (percent: number) => {
    if (percent >= 100) return 'bg-destructive/20 [&>[data-slot=progress-indicator]]:bg-destructive'
    if (percent >= 80) return 'bg-yellow-100 [&>[data-slot=progress-indicator]]:bg-yellow-500'
    return 'bg-green-100 [&>[data-slot=progress-indicator]]:bg-green-500'
  }

  const getStatusText = (percent: number) => {
    if (percent >= 100) return '🟥 Over Budget'
    if (percent >= 80) return '🟨 Near Limit'
    return '🟩 Under Budget'
  }

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <span>{icon}</span>
            </div>
            <CardTitle className="text-base font-medium">{category}</CardTitle>
          </div>
          <Badge className={getStatusColor(percentage)}>
            {getStatusText(percentage)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span>Spent: {formatCurrency(spent)}</span>
            <span>Budget: {formatCurrency(budgeted)}</span>
          </div>
          
          <Progress 
            value={Math.min(percentage, 100)} 
            className={cn("h-2", getProgressClass(percentage))}
          />
          
          <div className="flex justify-between text-sm">
            <span>
              {percentage.toFixed(1)}% used
            </span>
            <span className={remaining >= 0 ? 'text-green-600' : 'text-red-600'}>
              {remaining >= 0 ? 'Remaining: ' : 'Over by: '}
              {formatCurrency(Math.abs(remaining))}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}