// Currency formatting utilities for BadyetMate Philippines

export interface CurrencyOptions {
  currency?: string
  locale?: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  showSymbol?: boolean
}

// Default settings for Philippines
const DEFAULT_OPTIONS: Required<CurrencyOptions> = {
  currency: 'PHP',
  locale: 'en-PH',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  showSymbol: true
}

/**
 * Format currency amount with Philippine Peso defaults
 */
export function formatCurrency(
  amount: number, 
  options: CurrencyOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  
  try {
    const formatter = new Intl.NumberFormat(opts.locale, {
      style: opts.showSymbol ? 'currency' : 'decimal',
      currency: opts.currency,
      minimumFractionDigits: opts.minimumFractionDigits,
      maximumFractionDigits: opts.maximumFractionDigits
    })
    
    return formatter.format(amount)
  } catch (error) {
    // Fallback formatting if Intl fails
    console.warn('Currency formatting failed, using fallback:', error)
    const symbol = opts.showSymbol ? '₱' : ''
    return `${symbol}${amount.toLocaleString('en-PH', {
      minimumFractionDigits: opts.minimumFractionDigits,
      maximumFractionDigits: opts.maximumFractionDigits
    })}`
  }
}

/**
 * Format currency for compact display (e.g., ₱1.2K, ₱15M)
 */
export function formatCurrencyCompact(
  amount: number, 
  options: CurrencyOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  
  try {
    const formatter = new Intl.NumberFormat(opts.locale, {
      style: opts.showSymbol ? 'currency' : 'decimal',
      currency: opts.currency,
      notation: 'compact',
      compactDisplay: 'short'
    })
    
    return formatter.format(amount)
  } catch (error) {
    // Fallback for compact formatting
    const symbol = opts.showSymbol ? '₱' : ''
    const absAmount = Math.abs(amount)
    
    if (absAmount >= 1_000_000) {
      return `${symbol}${(amount / 1_000_000).toFixed(1)}M`
    } else if (absAmount >= 1_000) {
      return `${symbol}${(amount / 1_000).toFixed(1)}K`
    } else {
      return `${symbol}${amount.toLocaleString('en-PH')}`
    }
  }
}

/**
 * Parse currency string back to number
 */
export function parseCurrency(currencyString: string): number {
  // Remove currency symbols and spaces
  const cleaned = currencyString
    .replace(/[₱$€¥£]/g, '')
    .replace(/[,\s]/g, '')
    .trim()
  
  const number = parseFloat(cleaned)
  return isNaN(number) ? 0 : number
}

/**
 * Format percentage values
 */
export function formatPercentage(
  value: number, 
  decimalPlaces: number = 1
): string {
  return `${value.toFixed(decimalPlaces)}%`
}

/**
 * Get currency symbol for a given currency code
 */
export function getCurrencySymbol(currency: string = 'PHP'): string {
  const symbols: Record<string, string> = {
    PHP: '₱',
    USD: '$',
    EUR: '€',
    JPY: '¥',
    GBP: '£',
    SGD: 'S$',
    HKD: 'HK$'
  }
  
  return symbols[currency] || currency
}

/**
 * Check if an amount is positive, negative, or zero for styling
 */
export function getAmountColorClass(amount: number): string {
  if (amount > 0) return 'text-emerald-600 dark:text-emerald-400'
  if (amount < 0) return 'text-red-600 dark:text-red-400'
  return 'text-muted-foreground'
}

/**
 * Format budget progress as percentage
 */
export function formatBudgetProgress(spent: number, budget: number): {
  percentage: number
  status: 'safe' | 'warning' | 'danger'
  formatted: string
} {
  if (budget === 0) {
    return {
      percentage: 0,
      status: 'safe',
      formatted: '0%'
    }
  }
  
  const percentage = (spent / budget) * 100
  let status: 'safe' | 'warning' | 'danger' = 'safe'
  
  if (percentage >= 100) {
    status = 'danger'
  } else if (percentage >= 80) {
    status = 'warning'
  }
  
  return {
    percentage: Math.min(percentage, 100),
    status,
    formatted: `${Math.round(percentage)}%`
  }
}

/**
 * Common Philippine financial categories with emoji icons
 */
export const PHILIPPINE_CATEGORIES = [
  { id: 'food', name: 'Food & Dining', icon: '🍽️', color: '#f59e0b' },
  { id: 'transport', name: 'Transportation', icon: '🚗', color: '#3b82f6' },
  { id: 'utilities', name: 'Utilities', icon: '💡', color: '#10b981' },
  { id: 'healthcare', name: 'Healthcare', icon: '🏥', color: '#ef4444' },
  { id: 'education', name: 'Education', icon: '📚', color: '#8b5cf6' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#f97316' },
  { id: 'savings', name: 'Savings', icon: '💰', color: '#059669' },
  { id: 'debt', name: 'Debt Payments', icon: '💳', color: '#dc2626' },
  { id: 'emergency', name: 'Emergency Fund', icon: '🚨', color: '#7c3aed' },
  { id: 'family', name: 'Family Support', icon: '👨‍👩‍👧‍👦', color: '#14b8a6' },
  { id: 'remittance', name: 'Remittances', icon: '💸', color: '#0ea5e9' }
]