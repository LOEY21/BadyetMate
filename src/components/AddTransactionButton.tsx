import React, { useState } from 'react'
import { Button } from './ui/button'
import { Plus } from 'lucide-react'
import AddTransactionModal from './AddTransactionModal'
import { useTransactions } from '../context/TransactionsContext'
import { toast } from 'sonner'

export default function AddTransactionButton() {
  const [open, setOpen] = useState(false)
  const { addTransaction, deleteTransaction } = useTransactions()

  const handleSave = async (payload: any) => {
    const res = await addTransaction(payload)
    if (res.success && res.transaction) {
      const id = res.transaction.id
      toast.success('Transaction added', {
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              if (id) {
                await deleteTransaction(id)
                toast('Transaction undone')
              }
            } catch (err) {
              toast.error('Failed to undo')
            }
          }
        }
      })
    } else {
      toast.error('Failed to add transaction')
    }
  }

  return (
    <>
      <div className="fixed right-6 bottom-6 z-50">
        <Button className="rounded-full p-3 shadow-lg" onClick={() => setOpen(true)}>
          <Plus className="h-5 w-5" />
        </Button>
      </div>
      <AddTransactionModal open={open} onClose={() => setOpen(false)} onSave={handleSave} />
    </>
  )
}
