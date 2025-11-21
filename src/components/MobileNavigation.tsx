import { 
  Home, 
  PiggyBank, 
  Tags, 
  Target, 
  CreditCard, 
  ArrowLeftRight
} from 'lucide-react'
import { useMemo, useEffect } from 'react'
import { cn } from './ui/utils'
import { useAccessibility, useTranslation } from '../hooks/useAccessibility'
import { useNotifications } from '../context/NotificationsContext'

interface MobileNavigationProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const navItems = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'budget', label: 'Budget', icon: PiggyBank },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'savings', label: 'Goals', icon: Target },
  { id: 'debt', label: 'Debt', icon: CreditCard },
]

export function MobileNavigation({ activeTab, onTabChange }: MobileNavigationProps) {
  const { notifications, markAsRead } = useNotifications()
  const counts = useMemo(() => {
    const map: Record<string, number> = { budget: 0, transactions: 0, savings: 0, debt: 0 }
    notifications.forEach((n) => {
      const f = (n.feature || '').toString()
      if (!map.hasOwnProperty(f)) return
      if (f === activeTab) return
      if (!n.read) map[f] += 1
    })
    return map
  }, [notifications, activeTab])
  useEffect(() => {
    notifications.forEach((n) => {
      if ((n.feature || '') === activeTab && !n.read) markAsRead(n.id)
    })
  }, [activeTab, notifications])
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 py-2 safe-area-pb">
      <div className="flex justify-around items-center">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          const badgeCount = counts[item.id] || 0
          
          return (
            <button
              key={item.id}
              onClick={() => {
                notifications.forEach((n) => {
                  if ((n.feature || '') === item.id && !n.read) markAsRead(n.id)
                })
                onTabChange(item.id)
              }}
              className={cn(
                'flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 flex-1',
                isActive 
                  ? 'text-primary bg-primary/10' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              <span className="relative inline-block">
                <Icon className={cn('h-5 w-5 mb-1', isActive && 'text-primary')} />
                {badgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-white rounded-full inline-flex items-center justify-center text-[8px] font-bold">
                    {Math.min(badgeCount, 99)}
                  </span>
                )}
              </span>
              <span className={cn(
                'text-xs truncate', 
                isActive ? 'text-primary font-medium' : 'text-muted-foreground'
              )}>
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}