import React, { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  transactions?: any[]
  budgets?: any[]
  initialMonth?: string // YYYY-MM
  onSelectDate: (date: string) => void // YYYY-MM-DD
}

const toKey = (d: Date) => d.toISOString().slice(0, 10)

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0)

const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function buildMonthGrid(month: Date) {
  const start = startOfMonth(month)
  // start week on Sunday
  const startDay = start.getDay()
  const gridStart = addDays(start, -startDay)
  const end = endOfMonth(month)
  const endDay = end.getDay()
  const gridEnd = addDays(end, 6 - endDay)

  const weeks: Date[][] = []
  let cur = new Date(gridStart)
  while (cur <= gridEnd) {
    const week: Date[] = []
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cur))
      cur = addDays(cur, 1)
    }
    weeks.push(week)
  }
  return weeks
}

export default function CalendarDialog({ open, onOpenChange, transactions = [], budgets = [], initialMonth, onSelectDate }: Props) {
  const startMonth = initialMonth ? new Date(initialMonth + '-01') : new Date()
  const [month, setMonth] = useState<Date>(startOfMonth(startMonth))

  const weeks = useMemo(() => buildMonthGrid(month), [month])

  const txMap = useMemo(() => {
    const m: Record<string, any[]> = {}
    for (const t of transactions || []) {
      const key = (t.date || t.created_at || '').toString().slice(0, 10)
      if (!key) continue
      ;(m[key] = m[key] || []).push(t)
    }
    return m
  }, [transactions])

  const bdgMap = useMemo(() => {
    const m: Record<string, any[]> = {}
    for (const b of budgets || []) {
      // mark days where budget is active (between start_date and end_date)
      try {
        const start = new Date(b.start_date)
        const end = new Date(b.end_date)
        let cur = new Date(start)
        while (cur <= end) {
          const key = toKey(cur)
          ;(m[key] = m[key] || []).push(b)
          cur = addDays(cur, 1)
        }
      } catch (err) {
        // fallback: if start_date equals some date
        const key = (b.start_date || b.created_at || '').toString().slice(0, 10)
        if (key) (m[key] = m[key] || []).push(b)
      }
    }
    return m
  }, [budgets])

  const gotoPrev = () => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
  const gotoNext = () => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
  const gotoToday = () => setMonth(startOfMonth(new Date()))

  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl w-full">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={gotoPrev}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm font-semibold">{month.toLocaleString(undefined, { month: 'long' })} {month.getFullYear()}</div>
                <Button variant="ghost" size="sm" onClick={gotoNext}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <div>
                <Button variant="outline" size="sm" onClick={gotoToday}>Today</Button>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="p-3">
          <div className="grid grid-cols-7 gap-1 text-xs text-muted-foreground mb-2">
            {weekdays.map((d) => (
              <div key={d} className="text-center py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {weeks.map((week, wi) => (
              <React.Fragment key={wi}>
                {week.map((day) => {
                  const key = toKey(day)
                  const isCurrentMonth = day.getMonth() === month.getMonth()
                  const txs = txMap[key] || []
                  const bdgs = bdgMap[key] || []
                  const isToday = key === toKey(new Date())
                  return (
                    <button
                      key={key}
                      onClick={() => onSelectDate(key)}
                      className={`h-20 p-2 flex flex-col justify-between border rounded-md text-left ${isCurrentMonth ? 'bg-card' : 'bg-transparent text-muted-foreground'} ${isToday ? 'ring-2 ring-primary/40' : ''}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="text-sm font-medium">{day.getDate()}</div>
                        <div className="text-xs text-muted-foreground">{bdgs.length > 0 && <span className="inline-block bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px]">{bdgs.length} B</span>}</div>
                      </div>
                      <div className="flex items-end justify-start gap-1">
                        {txs.slice(0, 3).map((t: any, idx: number) => (
                          <div key={idx} className={`h-2 w-2 rounded-full ${t.type === 'expense' ? 'bg-red-500' : 'bg-green-500'}`} title={`${t.type}: ${t.amount}`} />
                        ))}
                        {txs.length > 3 && <div className="text-[10px] text-muted-foreground">+{txs.length - 3}</div>}
                      </div>
                    </button>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
