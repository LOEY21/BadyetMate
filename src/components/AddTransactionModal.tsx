import React, { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Label } from './ui/label'
import { CurrencyInput } from './ui/currency-input'
import { Button } from './ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select'

type NewTxnPayload = {
  amount: number
  note?: string
  date?: string
  category_id?: number
}

type Props = {
  open: boolean
  onClose: () => void
  defaultCategoryId?: number | null
  onSave: (payload: NewTxnPayload) => Promise<void>
}

const DEFAULT_CATEGORIES = ['Food', 'Bills', 'Transport', 'Shopping', 'Health', 'Entertainment', 'Other']

export default function AddTransactionModal({ open, onClose, defaultCategoryId, onSave }: Props) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [dateInput, setDateInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [categoryId, setCategoryId] = useState<number | null>(defaultCategoryId ?? null)

  // Initialize date input when modal opens
  useEffect(() => {
    if (open) {
      setAmount('')
      setNote('')
      setCategoryId(defaultCategoryId ?? null)
      
      // Get current local time and format for datetime-local input
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      setDateInput(`${year}-${month}-${day}T${hours}:${minutes}`)
    }
  }, [open, defaultCategoryId])

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    // sanitize amount: allow users to type thousand separators or currency symbols
    const cleaned = amount.toString().replace(/[^0-9.\-]+/g, '')
    const numeric = Number(cleaned)
    if (Number.isNaN(numeric) || numeric <= 0) {
      alert('Enter a valid amount')
      return
    }
    setLoading(true)
    try {
      // Convert dateInput to ISO string for storage
      const d = new Date(dateInput)
      const isoDate = d.toISOString()
      await onSave({ amount: numeric, note: note || undefined, date: isoDate, category_id: categoryId ?? undefined })
      onClose()
    } catch (err) {
      console.error('Save txn error', err)
      alert('Failed to add transaction')
    } finally {
      setLoading(false)
    }
  }

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDateInput(e.target.value)
  }

  if (!open) return null

  return (
    <Dialog open={open} onOpenChange={(v: boolean) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add transaction</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 p-2">
          <div>
            <Label>Amount (₱)</Label>
            <CurrencyInput autoFocus value={amount} onChange={(formatted, numericValue) => setAmount(numericValue.toString())} placeholder="0.00" />
          </div>

          <div>
            <Label>Category (optional)</Label>
            <Select value={String(categoryId ?? '')} onValueChange={(v: string) => setCategoryId(v ? Number(v) : null)}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {DEFAULT_CATEGORIES.map((c, i) => (
                  <SelectItem key={c} value={String(i + 1)}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Note (optional)</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Grab ride" />
          </div>

          <div>
            <Label>Date & time</Label>
            <Input type="datetime-local" value={dateInput} onChange={handleDateChange} />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
