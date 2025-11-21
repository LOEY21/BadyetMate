import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

type NotificationType = 'info' | 'success' | 'warning' | 'error'

type NotificationItem = {
  id: string
  title: string
  message?: string
  feature?: string
  type: NotificationType
  timestamp: number
  read: boolean
}

type Ctx = {
  notifications: NotificationItem[]
  unreadCount: number
  addNotification: (n: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void
  markAsRead: (id: string) => void
  markAllRead: () => void
  clearAll: () => void
}

const NotificationsContext = createContext<Ctx | undefined>(undefined)

const storageKey = 'badyetmate_notifications'

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<NotificationItem[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) {
        setItems(parsed.map((x: any) => ({
          id: String(x.id),
          title: String(x.title || ''),
          message: typeof x.message === 'string' ? x.message : undefined,
          feature: typeof x.feature === 'string' ? x.feature : undefined,
          type: (x.type === 'success' || x.type === 'warning' || x.type === 'error') ? x.type : 'info',
          timestamp: Number(x.timestamp || Date.now()),
          read: !!x.read,
        })))
      }
    } catch {}
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
    } catch {}
  }, [items])

  const addNotification: Ctx['addNotification'] = (n) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const item: NotificationItem = {
      id,
      title: n.title,
      message: n.message,
      feature: n.feature,
      type: n.type,
      timestamp: Date.now(),
      read: false,
    }
    setItems((xs) => [item, ...xs].slice(0, 200))
  }

  const markAsRead: Ctx['markAsRead'] = (id) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, read: true } : x)))
  }

  const markAllRead: Ctx['markAllRead'] = () => {
    setItems((xs) => xs.map((x) => ({ ...x, read: true })))
  }

  const clearAll: Ctx['clearAll'] = () => {
    setItems([])
  }

  const unreadCount = useMemo(() => items.filter((x) => !x.read).length, [items])

  return (
    <NotificationsContext.Provider value={{ notifications: items, unreadCount, addNotification, markAsRead, markAllRead, clearAll }}>
      {children}
    </NotificationsContext.Provider>
  )
}

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider')
  return ctx
}