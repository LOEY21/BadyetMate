import { 
  Home, 
  PiggyBank, 
  Tags, 
  Target, 
  CreditCard, 
  ArrowLeftRight,
  DollarSign
} from 'lucide-react'
import { Button } from './ui/button'
import { cn } from './ui/utils'

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'budget', label: 'Budget', icon: PiggyBank },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'savings', label: 'Savings Goals', icon: Target },
  { id: 'debt', label: 'Debt Management', icon: CreditCard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
]

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-8">
          <DollarSign className="h-8 w-8 text-primary" />
          <h1 className="text-xl">FinanceTracker</h1>
        </div>
        
        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'default' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3',
                  activeTab === item.id && 'bg-primary text-primary-foreground'
                )}
                onClick={() => onTabChange(item.id)}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}