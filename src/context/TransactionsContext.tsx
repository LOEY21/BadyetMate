import React, { createContext, useContext, useEffect, useState } from 'react'
import apiClient from '../utils/api'

type Transaction = {
  id: number
  amount: number
  type: 'income' | 'expense'
  description?: string
  category_id?: number
  date?: string
  created_at?: string
  pending?: boolean
}

type NewTxnPayload = {
  amount: number
  type?: 'income' | 'expense'
  description?: string
  category_id?: number
  budget_id?: number
  goal_id?: number
  debt_id?: number
  date?: string
}

type ContextShape = {
  transactions: Transaction[]
  addTransaction: (payload: NewTxnPayload) => Promise<{ success: boolean; transaction?: Transaction; error?: any }>
  deleteTransaction: (id: number) => Promise<boolean>
  refreshTransactions: () => Promise<void>
  version: number
}

const TransactionsContext = createContext<ContextShape | undefined>(undefined)

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [version, setVersion] = useState(0)

  useEffect(() => {
    // load recent transactions on mount
    let mounted = true
    ;(async () => {
      try {
        const res = await apiClient.getTransactions({ limit: 50 })
        if (!mounted) return
        if (res && (res as any).success) {
          const items = (res as any).transactions || (res as any).data || []
          // Normalize id types and related id fields to numbers to avoid comparisons failing later
          const normalized = (items || []).map((it: any) => ({
            ...it,
            id: Number(it.id),
            amount: Number(it.amount || 0),
            budget_id: typeof it.budget_id !== 'undefined' && it.budget_id !== null ? Number(it.budget_id) : undefined,
            goal_id: typeof it.goal_id !== 'undefined' && it.goal_id !== null ? Number(it.goal_id) : undefined,
            debt_id: typeof it.debt_id !== 'undefined' && it.debt_id !== null ? Number(it.debt_id) : undefined,
            category_id: typeof it.category_id !== 'undefined' && it.category_id !== null ? Number(it.category_id) : undefined
          }))
          setTransactions(normalized)
        }
      } catch (err) {
        // swallow — this context is best-effort
        console.error('Failed to load transactions', err)
      }
    })()
    return () => { mounted = false }
  }, [])

  const addTransaction = async (payload: NewTxnPayload) => {
    // optimistic local transaction with temporary negative id
    const tempId = -Date.now()
    const temp: Transaction = {
      id: tempId,
      amount: payload.amount,
      type: payload.type || 'expense',
      description: payload.description,
      category_id: payload.category_id,
      date: payload.date,
      pending: true
    }

    setTransactions((t) => [temp, ...t])
    setVersion((v) => v + 1)

    try {
  const createPayload = { ...payload, type: payload.type ?? 'expense', description: payload.description ?? '' }
  const res = await apiClient.createTransaction(createPayload)
      if (res && (res as any).success) {
        const serverTx = (res as any).data || (res as any).transaction
        // Normalize server transaction id and related fields to numbers
        const normalizedServerTx = serverTx
          ? ({
              ...(serverTx as any),
              id: Number((serverTx as any).id),
              amount: Number((serverTx as any).amount || 0),
              budget_id: typeof (serverTx as any).budget_id !== 'undefined' && (serverTx as any).budget_id !== null ? Number((serverTx as any).budget_id) : undefined,
              goal_id: typeof (serverTx as any).goal_id !== 'undefined' && (serverTx as any).goal_id !== null ? Number((serverTx as any).goal_id) : undefined,
              debt_id: typeof (serverTx as any).debt_id !== 'undefined' && (serverTx as any).debt_id !== null ? Number((serverTx as any).debt_id) : undefined,
              category_id: typeof (serverTx as any).category_id !== 'undefined' && (serverTx as any).category_id !== null ? Number((serverTx as any).category_id) : undefined
            } as Transaction)
          : serverTx
        // replace temp with server transaction if present
        setTransactions((t) => t.map((x) => x.id === tempId ? normalizedServerTx as Transaction : x))
        setVersion((v) => v + 1)
        return { success: true, transaction: normalizedServerTx }
      }

      // server returned an error
      setTransactions((t) => t.filter((x) => x.id !== tempId))
      setVersion((v) => v + 1)
      return { success: false, error: (res as any).error || 'server error' }
    } catch (err) {
      setTransactions((t) => t.filter((x) => x.id !== tempId))
      setVersion((v) => v + 1)
      return { success: false, error: err }
    }
  }

  const deleteTransaction = async (id: number) => {
    // Handle optimistic removal so UI (and income summary) immediately ignores deleted txns.
    // If the id is a temporary negative id (optimistic), just remove locally and skip the API call.
    const numericId = Number(id)
    const prev = transactions
    // Optimistically remove locally
    setTransactions((t) => t.filter((x) => Number((x as any).id) !== numericId))
    setVersion((v) => v + 1)

    if (numericId < 0) {
      // If this was an optimistic/local-only transaction, no server call needed.
      return true
    }

    try {
      const res = await apiClient.deleteTransaction(id)
      if (res && (res as any).success) {
        return true
      }
      // server reported failure — rollback local state
      setTransactions(prev)
      setVersion((v) => v + 1)
      return false
    } catch (err) {
      console.error('Failed to delete transaction', err)
      // rollback local state on error
      setTransactions(prev)
      setVersion((v) => v + 1)
      return false
    }
  }

  const refreshTransactions = async () => {
    // Manually refresh transactions from server (e.g., after deleting a budget/goal)
    try {
      const res = await apiClient.getTransactions({ limit: 50 })
      if (res && (res as any).success) {
        const items = (res as any).transactions || (res as any).data || []
        // Normalize id types and related id fields to numbers to avoid comparisons failing later
        const normalized = (items || []).map((it: any) => ({
          ...it,
          id: Number(it.id),
          amount: Number(it.amount || 0),
          budget_id: typeof it.budget_id !== 'undefined' && it.budget_id !== null ? Number(it.budget_id) : undefined,
          goal_id: typeof it.goal_id !== 'undefined' && it.goal_id !== null ? Number(it.goal_id) : undefined,
          debt_id: typeof it.debt_id !== 'undefined' && it.debt_id !== null ? Number(it.debt_id) : undefined,
          category_id: typeof it.category_id !== 'undefined' && it.category_id !== null ? Number(it.category_id) : undefined
        }))
        setTransactions(normalized)
        setVersion((v) => v + 1)
      }
    } catch (err) {
      console.error('Failed to refresh transactions', err)
    }
  }

  return (
    <TransactionsContext.Provider value={{ transactions, addTransaction, deleteTransaction, refreshTransactions, version }}>
      {children}
    </TransactionsContext.Provider>
  )
}

export const useTransactions = () => {
  const ctx = useContext(TransactionsContext)
  if (!ctx) throw new Error('useTransactions must be used within TransactionsProvider')
  return ctx
}

export default TransactionsContext
