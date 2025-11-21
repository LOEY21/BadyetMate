import React, { useMemo, useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Plus, Trash2, Edit } from 'lucide-react'
import { formatCurrency } from '../utils/currency'
import { useTransactions } from '../context/TransactionsContext'
import AddTransactionModal from './AddTransactionModal'

type Props = {
  open: boolean
  onClose: () => void
  date: string // YYYY-MM-DD
}

export default function DailyTransactionsView({ open, onClose, date }: Props) {
  const { transactions, addTransaction, deleteTransaction } = useTransactions()
  const [addOpen, setAddOpen] = useState(false)

  // Filter transactions for the provided date (compare by YYYY-MM-DD)
  const byDate = useMemo(() => {
    if (!date) return []
    return (transactions || []).filter((t: any) => {
      const key = (t.date || t.created_at || t.createdAt || '').slice(0, 10)
      return key === date
    }).sort((a: any, b: any) => new Date(b.date || b.created_at || 0).getTime() - new Date(a.date || a.created_at || 0).getTime())
  }, [transactions, date])

  const totals = useMemo(() => {
    let spent = 0
    let income = 0
    for (const t of byDate) {
      const amt = Number(t.amount || 0)
      if ((t.type || '').toLowerCase() === 'expense') spent += amt
      else income += amt
    }
    return { spent, income, net: income - spent }
  }, [byDate])

  useEffect(() => {
    // close add modal when dialog closes
    if (!open) setAddOpen(false)
  }, [open])

  const handleAddSave = async (payload: any) => {
    // payload: { amount, note?, date?, category_id? }
    try {
      await addTransaction({ ...payload, type: payload.amount < 0 ? 'expense' : 'income' })
    } catch (err) {
      console.error('Add txn failed', err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v: boolean) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-2xl w-full">
        <DialogHeader>
          <DialogTitle>Transactions — {date}</DialogTitle>
        </DialogHeader>

        <div className="p-3">
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div className="p-3 rounded-md border bg-card">
              <div className="text-xs text-muted-foreground">Total Spent</div>
              <div className="text-lg font-semibold text-red-600">-{formatCurrency(totals.spent)}</div>
            </div>
            <div className="p-3 rounded-md border bg-card">
              <div className="text-xs text-muted-foreground">Total Income</div>
              <div className="text-lg font-semibold text-green-600">{formatCurrency(totals.income)}</div>
            </div>
            <div className="p-3 rounded-md border bg-card">
              <div className="text-xs text-muted-foreground">Net</div>
              <div className={`text-lg font-semibold ${totals.net < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(totals.net)}</div>
            </div>
          </div>

          <div className="max-h-[50vh] overflow-auto space-y-2">
            {byDate.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">No transactions for this date.</div>
            ) : (
              byDate.map((t: any) => (
                <div key={t.id || `${t.amount}-${t.date}-${Math.random()}`} className="p-3 rounded-md border bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                      {/* category icon placeholder: first letter */}
                      {(t.category_name || t.category || 'U').toString().charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-medium truncate">{t.description || t.note || t.category_name || 'Transaction'}</div>
                        <Badge className="hidden sm:inline-block">{t.category_name || t.category || 'Other'}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{new Date(t.date || t.created_at || t.createdAt || 0).toLocaleString()} {t.note ? `· ${t.note}` : ''}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`text-sm font-semibold ${t.type === 'expense' ? 'text-red-600' : 'text-green-600'}`}>{t.type === 'expense' ? '-' : '+'}{formatCurrency(t.amount)}</div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={async () => {
                        // edit: open add modal with defaults (AddTransactionModal doesn't support edit currently)
                        // For now open add modal prefilled date
                        setAddOpen(true)
                      }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={async () => {
                        if (!t.id) return
                        const ok = confirm('Delete this transaction?')
                        if (!ok) return
                        try {
                          await deleteTransaction(t.id)
                        } catch (err) {
                          console.error('Delete failed', err)
                        }
                      }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Floating add button */}
          <div className="fixed bottom-8 right-8">
            <Button onClick={() => setAddOpen(true)} className="rounded-full h-12 w-12 flex items-center justify-center shadow-lg">
              <Plus className="h-5 w-5" />
            </Button>
          </div>

          <AddTransactionModal open={addOpen} onClose={() => setAddOpen(false)} onSave={handleAddSave} defaultCategoryId={null} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
