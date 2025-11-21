import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'
import { CurrencyInput } from './ui/currency-input'
import { Label } from './ui/label'
import { useIncome } from '../context/IncomeContext'
import { toast } from 'sonner'
import { DollarSign } from 'lucide-react'
import { useNotifications } from '../context/NotificationsContext'

interface IncomeSetupModalProps {
  isOpen: boolean
  onClose: () => void
}

export function IncomeSetupModal({ isOpen, onClose }: IncomeSetupModalProps) {
  const { monthlyIncome, setMonthlyIncome, loading } = useIncome()
  const [income, setIncome] = useState<string>('')
  const [isSaving, setIsSaving] = useState(false)
  const { addNotification } = useNotifications()

  useEffect(() => {
    if (monthlyIncome > 0) {
      setIncome(monthlyIncome.toString())
    }
  }, [monthlyIncome, isOpen])

  const handleSave = async () => {
    if (!income || parseFloat(income) <= 0) {
      toast.error('Please enter a valid income amount')
      return
    }

    setIsSaving(true)
    const success = await setMonthlyIncome(parseFloat(income))
    setIsSaving(false)

    if (success) {
      toast.success('Monthly income updated successfully!')
      addNotification({ title: 'Monthly income updated', message: `₱${parseFloat(income).toLocaleString()}`, feature: 'income', type: 'success' })
      onClose()
    } else {
      toast.error('Failed to save monthly income')
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Monthly Income Setup
          </DialogTitle>
          <DialogDescription>
            Enter your monthly income. This will help us calculate your available budget and track your financial health.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="income" className="text-base font-semibold">
              Monthly Income
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold text-muted-foreground">₱</span>
              <CurrencyInput
                id="income"
                placeholder="Enter your monthly income"
                value={income}
                onChange={(formatted, numericValue) => setIncome(numericValue.toString())}
                className="text-lg"
                disabled={loading || isSaving}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              This amount will be used to calculate your available budget, remaining balance, and financial recommendations.
            </p>
          </div>

          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
            <p className="text-sm text-foreground">
              <span className="font-semibold">How it works:</span> We'll deduct all your expenses from this income to show you how much you have left for the month.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || loading || !income}
            className="gap-2"
          >
            {isSaving ? 'Saving...' : 'Save Income'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
