import React from 'react'
import { Input as UIInput } from './input'
import { handleNumberInput, parseFormattedNumber } from '../../utils/numberFormatter'

interface CurrencyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  value?: string | number
  onChange?: (value: string, numericValue: number) => void
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
}

/**
 * A specialized Input component for currency/number fields that automatically
 * formats numbers with commas for better readability
 */
export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value = '', onChange, onBlur, ...props }, ref) => {
    const [displayValue, setDisplayValue] = React.useState<string>(() => {
      if (!value) return ''
      return handleNumberInput(String(value))
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value
      const formatted = handleNumberInput(rawValue)
      setDisplayValue(formatted)

      if (onChange) {
        const numericValue = parseFormattedNumber(formatted)
        onChange(formatted, numericValue)
      }
    }

    const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      // Clean up display - remove trailing periods if no decimal
      const currentValue = displayValue
      if (currentValue && currentValue.endsWith('.')) {
        const cleaned = currentValue.slice(0, -1)
        setDisplayValue(cleaned)
      }

      if (onBlur) {
        onBlur(e)
      }
    }

    React.useEffect(() => {
      if (value !== undefined && value !== null) {
        const formatted = handleNumberInput(String(value))
        setDisplayValue(formatted)
      }
    }, [value])

    return (
      <UIInput
        ref={ref}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleInputBlur}
        {...props}
      />
    )
  }
)

CurrencyInput.displayName = 'CurrencyInput'
