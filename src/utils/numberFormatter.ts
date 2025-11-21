/**
 * Utility functions for formatting numbers with commas
 */

/**
 * Format a number string to include commas for thousands
 * Preserves decimal points and handles negative numbers
 * @param value - The input value (string or number)
 * @returns Formatted string with commas
 */
export const formatNumberWithCommas = (value: string | number): string => {
  if (value === '' || value === null || value === undefined) return ''
  
  const stringValue = String(value)
  // Extract numeric part and decimal part
  const parts = stringValue.split('.')
  const integerPart = parts[0]
  const decimalPart = parts[1] || ''
  
  // Handle negative numbers
  const isNegative = integerPart.startsWith('-')
  const absInteger = isNegative ? integerPart.substring(1) : integerPart
  
  // Add commas to integer part
  const withCommas = absInteger.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  
  // Reconstruct the number
  const result = isNegative ? '-' + withCommas : withCommas
  
  return decimalPart ? result + '.' + decimalPart : result
}

/**
 * Remove commas from a formatted number string
 * @param value - The formatted string with commas
 * @returns Number string without commas
 */
export const removeCommas = (value: string): string => {
  return value.replace(/,/g, '')
}

/**
 * Handle input change for number fields with auto-comma formatting
 * @param value - The raw input value
 * @returns Formatted value with commas
 */
export const handleNumberInput = (value: string): string => {
  if (value === '') return ''
  
  // Remove any existing commas
  const cleaned = removeCommas(value)
  
  // Only allow digits, decimal point, and minus sign
  const sanitized = cleaned.replace(/[^\d.\-]/g, '')
  
  // Prevent multiple decimal points
  const parts = sanitized.split('.')
  if (parts.length > 2) {
    return formatNumberWithCommas(parts[0] + '.' + parts[1])
  }
  
  return formatNumberWithCommas(sanitized)
}

/**
 * Parse formatted number string to actual numeric value
 * @param value - The formatted or unformatted string
 * @returns Numeric value
 */
export const parseFormattedNumber = (value: string): number => {
  const cleaned = removeCommas(value)
  return parseFloat(cleaned) || 0
}
