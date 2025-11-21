import React, { useMemo, useState, useRef, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Badge } from './ui/badge'
import { formatCurrency } from '../utils/currency'
import { useTransactions } from '../context/TransactionsContext'
import { useTheme } from '../hooks/useTheme'
import AddTransactionModal from './AddTransactionModal'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  transactions?: any[]
  budgets?: any[]
  initialMonth?: string // YYYY-MM
  onSelectDate?: (date: string) => void // YYYY-MM-DD
}

const toKey = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const fromKey = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

const fromMonthKey = (s: string) => {
  const [y, m] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, 1)
}

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0)

const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function buildMonthGrid(month: Date) {
  const start = startOfMonth(month)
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

export default function InteractiveCalendar({
  open,
  onOpenChange,
  transactions = [],
  budgets = [],
  initialMonth,
  onSelectDate,
}: Props) {
  const startMonth = initialMonth ? fromMonthKey(initialMonth) : new Date()
  const [month, setMonth] = useState<Date>(startOfMonth(startMonth))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [addTxnOpen, setAddTxnOpen] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [openTabs, setOpenTabs] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<string | null>(null)
  const [showMonthPicker, setShowMonthPicker] = useState(false)
  const [selectedPickerYear, setSelectedPickerYear] = useState<number | null>(null)
  const monthPickerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  
  const { addTransaction } = useTransactions()

  // Handle clicks outside the month picker to close it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(event.target as Node)) {
        setShowMonthPicker(false)
      }
    }

    if (showMonthPicker) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showMonthPicker])

  const weeks = useMemo(() => buildMonthGrid(month), [month])

  // Map transactions by date
  const txMap = useMemo(() => {
    const m: Record<string, any[]> = {}
    for (const t of transactions || []) {
      const key = (t.date || t.created_at || '').toString().slice(0, 10)
      if (!key) continue
      ;(m[key] = m[key] || []).push(t)
    }
    return m
  }, [transactions])

  // Map budgets by active date range
  const bdgMap = useMemo(() => {
    const m: Record<string, any[]> = {}
    for (const b of budgets || []) {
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
        const key = (b.start_date || b.created_at || '').toString().slice(0, 10)
        if (key) (m[key] = m[key] || []).push(b)
      }
    }
    return m
  }, [budgets])

  const gotoPrev = () => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
  const gotoNext = () => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
  const gotoToday = () => setMonth(startOfMonth(new Date()))

  const handleMonthYearClick = () => {
    setShowMonthPicker(!showMonthPicker)
    if (!showMonthPicker) {
      setSelectedPickerYear(null) // Reset year selection when opening
    }
  }

  const handleMonthSelect = (selectedMonth: number) => {
    const year = selectedPickerYear || month.getFullYear()
    setMonth(new Date(year, selectedMonth, 1))
    setShowMonthPicker(false)
    setSelectedPickerYear(null)
  }

  const handleYearSelect = (selectedYear: number) => {
    setSelectedPickerYear(selectedYear)
  }

  const getMonthNames = () => [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ]

  const getYearRange = () => {
    const currentYear = new Date().getFullYear()
    return Array.from({ length: 51 }, (_, i) => currentYear - 25 + i)
  }

  // Get data for selected date
  const selectedDateObj = selectedDate ? fromKey(selectedDate) : null
  const selectedTxns = selectedDate ? (txMap[selectedDate] || []) : []
  const selectedBdgs = selectedDate ? (bdgMap[selectedDate] || []) : []

  const totals = useMemo(() => {
    let spent = 0
    let income = 0
    for (const t of selectedTxns) {
      const amt = Number(t.amount || 0)
      if ((t.type || '').toLowerCase() === 'expense') spent += amt
      else income += amt
    }
    return { spent, income, net: income - spent }
  }, [selectedTxns])

  const handleDateClick = (date: Date) => {
    const dateStr = toKey(date)
    setSelectedDate(dateStr)
    // Open new tab for this date
    if (!openTabs.includes(dateStr)) {
      setOpenTabs([...openTabs, dateStr])
    }
    setActiveTab(dateStr)
  }

  const handleAddTxn = async (payload: any) => {
    if (selectedDate) {
      await addTransaction({ ...payload, date: selectedDate })
      setAddTxnOpen(false)
    }
  }

  const closeTab = (dateStr: string) => {
    const newTabs = openTabs.filter(tab => tab !== dateStr)
    setOpenTabs(newTabs)
    if (activeTab === dateStr) {
      setActiveTab(newTabs.length > 0 ? newTabs[0] : null)
    }
  }

  const monthLabel = month.toLocaleString('default', { month: 'long', year: 'numeric' })

  // Add CSS animations for smooth transitions
  const animationStyles = `
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fadeIn {
      animation: fadeIn 0.3s ease-out;
    }
  `

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: animationStyles }} />
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 border-0 max-w-4xl w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] flex items-center justify-center bg-card dark:bg-card border-border dark:border-border">
        <DialogTitle className="sr-only">Calendar</DialogTitle>
        <div 
          className="p-4 sm:p-6 rounded-lg shadow-lg w-full 
            bg-card dark:bg-card 
            border border-border dark:border-border
            text-foreground dark:text-foreground
            transition-colors duration-200"
          style={{ 
            maxHeight: '85vh',
            minHeight: 'auto',
            overflow: 'hidden', 
            display: 'flex', 
            flexDirection: 'column',
            gap: '1rem',
            maxWidth: '900px'
          }}
        >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 sm:gap-4 pb-3 sm:pb-4 
              border-b border-border dark:border-border">
              <div className="flex-1 min-w-0">
                <h2 
                  className="text-xl sm:text-2xl font-bold text-foreground dark:text-foreground cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  onClick={handleMonthYearClick}
                >
                  {monthLabel}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground dark:text-muted-foreground truncate">
                  View transactions and budgets by date
                </p>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={gotoPrev}
                  className="h-8 w-8 p-0"
                  title="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={gotoToday}
                  className="px-2 sm:px-3 h-8 text-xs sm:text-sm whitespace-nowrap"
                  title="Go to today"
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={gotoNext}
                  className="h-8 w-8 p-0"
                  title="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Month/Year Picker Popup */}
            {showMonthPicker && (
              <div 
                ref={monthPickerRef}
                className="absolute top-16 right-4 z-50 bg-card dark:bg-card border border-border dark:border-border rounded-lg shadow-lg p-3 w-80 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-600 scrollbar-track-gray-100 dark:scrollbar-track-slate-700 transition-all duration-200 ease-in-out"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-foreground dark:text-foreground transition-all duration-200">
                    {selectedPickerYear ? `Select Month for ${selectedPickerYear}` : 'Select Year'}
                  </h3>
                  <button
                    onClick={() => setShowMonthPicker(false)}
                    className="text-muted-foreground hover:text-foreground dark:text-muted-foreground dark:hover:text-foreground transition-colors"
                  >
                    ✕
                  </button>
                </div>
                
                {/* Year Selection View */}
                {!selectedPickerYear && (
                  <div className="animate-fadeIn">
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Choose a year</h4>
                    <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-600 scrollbar-track-gray-100 dark:scrollbar-track-slate-700">
                      {getYearRange().map((year) => (
                        <button
                          key={year}
                          onClick={() => handleYearSelect(year)}
                          className={`p-2 text-xs rounded border transition-all duration-150 transform hover:scale-105 ${
                            month.getFullYear() === year
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md'
                              : 'bg-background dark:bg-background border-border dark:border-border hover:bg-emerald-50 dark:hover:bg-emerald-900'
                          }`}
                        >
                          {year}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Month Selection View */}
                {selectedPickerYear && (
                  <div className="animate-fadeIn">
                    <div className="flex items-center mb-3">
                      <button
                        onClick={() => setSelectedPickerYear(null)}
                        className="text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 mr-2 transition-colors"
                      >
                        ← Back
                      </button>
                      <h4 className="text-sm font-medium text-muted-foreground">Choose a month</h4>
                    </div>
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-600 scrollbar-track-gray-100 dark:scrollbar-track-slate-700">
                      {getMonthNames().map((monthName, index) => (
                        <button
                          key={monthName}
                          onClick={() => handleMonthSelect(index)}
                          className={`p-2 text-xs rounded border transition-all duration-150 transform hover:scale-105 ${
                            month.getMonth() === index && month.getFullYear() === selectedPickerYear
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md'
                              : 'bg-background dark:bg-background border-border dark:border-border hover:bg-emerald-50 dark:hover:bg-emerald-900'
                          }`}
                        >
                          {monthName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-600 scrollbar-track-gray-100 dark:scrollbar-track-slate-700">
              <div className="space-y-3 sm:space-y-4 pr-2 sm:pr-4">
                {/* Calendar Grid */}
                <div className="space-y-1 sm:space-y-2">
                  {weeks.map((week, weekIdx) => (
                    <div key={weekIdx} className="grid grid-cols-7 gap-1 sm:gap-2 auto-rows-max">
                      {week.map((date, dayIdx) => {
                        const dateStr = toKey(date)
                        const isCurrentMonth = date.getMonth() === month.getMonth()
                        const isToday = dateStr === toKey(new Date())
                        const hasTxns = (txMap[dateStr] || []).length > 0
                        const hasBdgs = (bdgMap[dateStr] || []).length > 0
                        const isSelected = dateStr === selectedDate
                        const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]

                        return (
                          <button
                            key={dayIdx}
                            onClick={() => handleDateClick(date)}
                            className={`h-24 sm:h-28 p-1.5 sm:p-2.5 rounded-lg border-2 transition-all cursor-pointer flex flex-col justify-start text-left text-xs sm:text-sm ${
                              isSelected
                                ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-900 shadow-md'
                                : isToday
                                ? 'border-2 border-emerald-500 dark:border-emerald-400 bg-emerald-100 dark:bg-emerald-800 shadow-lg ring-2 ring-emerald-300 dark:ring-emerald-600'
                                : isCurrentMonth
                                ? 'border-border dark:border-border bg-card dark:bg-card hover:border-emerald-200 dark:hover:border-emerald-600 hover:shadow-sm'
                                : 'border-border dark:border-border bg-muted dark:bg-muted opacity-50'
                            }`}
                          >
                            {/* Date number (Left) and Day name (Right) */}
                            <div className="flex items-start justify-between gap-2 mb-1 sm:mb-2 w-full">
                              <div
                                className={`font-bold text-base sm:text-lg flex-shrink-0 ${
                                  isToday 
                                    ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-200 dark:bg-emerald-800 px-2.5 py-1 rounded-lg' 
                                    : isCurrentMonth 
                                    ? 'text-foreground dark:text-foreground' 
                                    : 'text-muted-foreground dark:text-muted-foreground'
                                }`}
                              >
                                {date.getDate()}
                              </div>
                              <div
                                className={`text-xs font-bold uppercase tracking-wide ${
                                  isToday 
                                    ? 'text-emerald-700 dark:text-emerald-300' 
                                    : isCurrentMonth 
                                    ? 'text-muted-foreground dark:text-muted-foreground' 
                                    : 'text-muted-foreground dark:text-muted-foreground opacity-60'
                                }`}
                              >
                                {dayName}
                              </div>
                            </div>

                            {/* Indicators */}
                            <div className="flex flex-wrap gap-0.5 h-6 items-start overflow-hidden">
                              {hasTxns && (
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500 dark:bg-orange-400" title="Has transactions" />
                              )}
                              {hasBdgs && (
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-purple-500 dark:bg-purple-400" title="Has budgets" />
                              )}
                            </div>

                            {/* Event preview */}
                            {(hasTxns || hasBdgs) && (
                              <div className="mt-2 sm:mt-3 px-1.5 py-1 flex items-center gap-1">
                                {hasTxns && (
                                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500 dark:bg-orange-400 animate-pulse" title="Has transactions" />
                                )}
                                {hasBdgs && (
                                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-purple-500 dark:bg-purple-400 animate-pulse" title="Has budgets" />
                                )}
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabs Section */}
            {openTabs.length > 0 && (
              <div className="border-t border-gray-200 dark:border-slate-700 pt-3 sm:pt-4 flex flex-col h-full">
                {/* Tab Headers */}
                <div className="flex items-center gap-2 mb-3 sm:mb-4 pb-2 border-b border-gray-200 dark:border-slate-700 overflow-x-auto">
                  {openTabs.map((tab) => (
                    <div
                      key={tab}
                      className={`flex items-center gap-1 px-3 py-2 rounded-t-lg cursor-pointer transition-colors whitespace-nowrap ${
                        activeTab === tab
                          ? 'bg-emerald-900 dark:bg-emerald-800 border border-emerald-400 dark:border-emerald-600 text-emerald-100 dark:text-emerald-300'
                          : 'bg-slate-700 dark:bg-slate-600 border border-slate-600 dark:border-slate-500 text-slate-100 dark:text-slate-300 hover:bg-slate-600 dark:hover:bg-slate-500'
                      }`}
                      onClick={() => setActiveTab(tab)}
                    >
                      <span className="text-xs sm:text-sm font-medium">
                        {fromKey(tab).toLocaleDateString('default', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          closeTab(tab)
                        }}
                        className="ml-1 hover:text-red-500 dark:hover:text-red-400 font-bold"
                        title="Close tab"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                {/* Tab Content */}
                {activeTab && (
                  <div className="flex-1 overflow-y-auto">
                    {(() => {
                      const tabDate = activeTab
                      const tabDateObj = fromKey(tabDate)
                      const tabTxns = txMap[tabDate] || []
                      const tabBdgs = bdgMap[tabDate] || []
                      const tabTotals = (() => {
                        let spent = 0
                        let income = 0
                        for (const t of tabTxns) {
                          const amt = Number(t.amount || 0)
                          if ((t.type || '').toLowerCase() === 'expense') spent += amt
                          else income += amt
                        }
                        return { spent, income, net: income - spent }
                      })()

                      return (
                        <div className="space-y-3 sm:space-y-4 pr-2 sm:pr-4">
                          {/* Date Header */}
                          <div className="bg-emerald-900 dark:bg-emerald-800 rounded-lg p-3 sm:p-4 border-2 border-emerald-400 dark:border-emerald-600">
                            <div className="text-xs text-emerald-100 dark:text-emerald-300 font-medium">Date</div>
                            <div className="text-base sm:text-lg font-bold text-emerald-100 dark:text-emerald-100 mt-1">
                              {tabDateObj.toLocaleDateString('default', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </div>
                          </div>

                          {/* Totals Summary */}
                          {tabTxns.length > 0 && (
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                              <div className="bg-green-900 dark:bg-green-800 rounded-lg p-2 sm:p-3 border border-green-700 dark:border-green-600">
                                <div className="text-xs text-green-100 dark:text-green-300 font-medium">Income</div>
                                <div className="text-sm sm:text-base font-bold text-green-100 dark:text-green-300 mt-1">
                                  {formatCurrency(tabTotals.income)}
                                </div>
                              </div>
                              <div className="bg-red-900 dark:bg-red-800 rounded-lg p-2 sm:p-3 border border-red-700 dark:border-red-600">
                                <div className="text-xs text-red-100 dark:text-red-300 font-medium">Expenses</div>
                                <div className="text-sm sm:text-base font-bold text-red-100 dark:text-red-300 mt-1">
                                  {formatCurrency(tabTotals.spent)}
                                </div>
                              </div>
                              <div className="bg-slate-700 dark:bg-slate-600 rounded-lg p-2 sm:p-3 border border-slate-600 dark:border-slate-500">
                                <div className="text-xs text-slate-100 dark:text-slate-300 font-medium">Net</div>
                                <div
                                  className={`text-sm sm:text-base font-bold mt-1 ${
                                    tabTotals.net >= 0 
                                      ? 'text-green-100 dark:text-green-300' 
                                      : 'text-red-100 dark:text-red-300'
                                  }`}
                                >
                                  {formatCurrency(tabTotals.net)}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Transactions List */}
                          {tabTxns.length > 0 && (
                            <div className="bg-slate-700 dark:bg-slate-600 rounded-lg p-2 sm:p-3 border border-slate-600 dark:border-slate-500">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-100 dark:text-slate-200 mb-2">
                                Transactions ({tabTxns.length})
                              </h4>
                              <div className="space-y-1.5">
                                {tabTxns.map((txn: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between bg-slate-800 dark:bg-slate-700 p-2 sm:p-2.5 rounded border border-slate-700 dark:border-slate-600 text-xs sm:text-sm"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-slate-100 dark:text-slate-200 truncate">{txn.description || 'Transaction'}</div>
                                      {txn.category && (
                                        <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                          {txn.category}
                                        </div>
                                      )}
                                    </div>
                                    <div
                                      className={`font-bold ml-2 whitespace-nowrap ${
                                        (txn.type || '').toLowerCase() === 'expense'
                                          ? 'text-red-600 dark:text-red-400'
                                          : 'text-green-600 dark:text-green-400'
                                      }`}
                                    >
                                      {(txn.type || '').toLowerCase() === 'expense' ? '-' : '+'}
                                      {formatCurrency(Math.abs(txn.amount))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Budgets List */}
                          {tabBdgs.length > 0 && (
                            <div className="bg-slate-700 dark:bg-slate-600 rounded-lg p-2 sm:p-3 border border-slate-600 dark:border-slate-500">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-100 dark:text-slate-200 mb-2">
                                Active Budgets ({tabBdgs.length})
                              </h4>
                              <div className="space-y-1.5">
                                {tabBdgs.map((bdg: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="bg-slate-800 dark:bg-slate-700 p-2 sm:p-2.5 rounded border border-slate-700 dark:border-slate-600 text-xs sm:text-sm"
                                  >
                                    <div className="flex items-center justify-between mb-1">
                                      <div className="font-medium text-slate-100 dark:text-slate-200 truncate">{bdg.category_name}</div>
                                      <Badge variant="secondary" className="text-xs dark:bg-slate-600 dark:text-slate-200">
                                        {bdg.period}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <div className="text-xs text-slate-400 dark:text-slate-500">
                                        {formatCurrency(bdg.spent)} / {formatCurrency(bdg.amount)}
                                      </div>
                                      <div className="text-xs font-semibold text-slate-300 dark:text-slate-400">
                                        {Math.round((bdg.spent / bdg.amount) * 100)}%
                                      </div>
                                    </div>
                                    {/* Progress bar */}
                                    <div className="mt-1.5 h-1.5 bg-slate-700 dark:bg-slate-500 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full ${
                                          (bdg.spent / bdg.amount) > 0.9
                                            ? 'bg-red-500'
                                            : (bdg.spent / bdg.amount) > 0.7
                                            ? 'bg-yellow-500'
                                            : 'bg-green-500'
                                        }`}
                                        style={{ width: `${Math.min((bdg.spent / bdg.amount) * 100, 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {tabTxns.length === 0 && tabBdgs.length === 0 && (
                            <div className="text-center py-6 text-gray-500 dark:text-slate-400">
                              <p className="text-xs sm:text-sm">No transactions or budgets for this date</p>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
            )}
          </div>

        {/* Add Transaction Modal */}
        {selectedDate && (
          <AddTransactionModal
            open={addTxnOpen}
            onClose={() => setAddTxnOpen(false)}
            onSave={handleAddTxn}
          />
        )}
      </DialogContent>
    </Dialog>
    </>
  )
}
