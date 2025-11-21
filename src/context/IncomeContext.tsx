import React, { createContext, useContext, useEffect, useState } from 'react'
import apiClient from '../utils/api'
import { usePhpAuth } from '../hooks/usePhpAuth'

type ContextShape = {
  monthlyIncome: number
  setMonthlyIncome: (income: number) => Promise<boolean>
  fetchMonthlyIncome: () => Promise<void>
  loading: boolean
}

const IncomeContext = createContext<ContextShape | undefined>(undefined)

export const IncomeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [monthlyIncome, setMonthlyIncomeState] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const { user } = usePhpAuth()

  // Fetch monthly income from storage/API on mount and whenever user changes
  useEffect(() => {
    fetchMonthlyIncome()
  }, [user?.id])

  const fetchMonthlyIncome = async () => {
    setLoading(true)
    try {
      const prefs = await apiClient.getPreferences()
      if (prefs && (prefs as any).success) {
        const preferences = (prefs as any).data || (prefs as any).preferences || {}
        const income = parseFloat(preferences.monthly_income || '0') || 0
        setMonthlyIncomeState(income)
      }
    } catch (error) {
      console.error('Failed to fetch monthly income:', error)
    } finally {
      setLoading(false)
    }
  }

  const setMonthlyIncome = async (income: number) => {
    try {
      const result = await apiClient.savePreferences({
        monthly_income: income.toString()
      })
      
      if (result && (result as any).success) {
        setMonthlyIncomeState(income)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to save monthly income:', error)
      return false
    }
  }

  return (
    <IncomeContext.Provider value={{ monthlyIncome, setMonthlyIncome, fetchMonthlyIncome, loading }}>
      {children}
    </IncomeContext.Provider>
  )
}

export const useIncome = () => {
  const ctx = useContext(IncomeContext)
  if (!ctx) throw new Error('useIncome must be used within IncomeProvider')
  return ctx
}

export default IncomeContext
