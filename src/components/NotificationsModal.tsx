import { useState, useMemo } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'
import { useNotifications } from '../context/NotificationsContext'
import { CheckCircle, AlertTriangle, XCircle, Info, Clock } from 'lucide-react'

export function NotificationsModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { notifications, unreadCount, markAllRead, clearAll, markAsRead } = useNotifications()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const items = useMemo(() => {
    const sorted = [...notifications].sort((a, b) => b.timestamp - a.timestamp)
    return filter === 'unread' ? sorted.filter((x) => !x.read) : sorted
  }, [notifications, filter])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg w-full">
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>View all notifications from your features</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2 py-2">
          <div className="flex items-center gap-2">
            <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')}>All</Button>
            <Button variant={filter === 'unread' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('unread')}>Unread ({unreadCount})</Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
            <Button variant="ghost" size="sm" onClick={clearAll}>Clear</Button>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y">
          {items.length === 0 ? (
            <div className="px-2 py-6 text-center text-muted-foreground">No notifications</div>
          ) : (
            items.map((n) => (
              <div key={n.id} className="flex items-start gap-3 px-2 py-3">
                {n.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : n.type === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                ) : n.type === 'error' ? (
                  <XCircle className="w-5 h-5 text-red-600" />
                ) : (
                  <Info className="w-5 h-5 text-muted-foreground" />
                )}
                <div className="flex-1">
                  <div className="text-sm font-medium">{n.title}</div>
                  {n.message && <div className="text-xs text-muted-foreground">{n.message}</div>}
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(n.timestamp).toLocaleString()}</span>
                    {n.feature && <span>• {n.feature}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!n.read && (
                    <Button size="sm" variant="outline" onClick={() => markAsRead(n.id)}>Mark read</Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}