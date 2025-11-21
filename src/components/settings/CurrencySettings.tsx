import { useState, useEffect } from 'react'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Switch } from '../ui/switch'
import { Label } from '../ui/label'
import { toast } from 'sonner@2.0.3'
import { ArrowLeft, Save, Loader2, Banknote, DollarSign } from 'lucide-react'

interface CurrencySettingsProps {
  onBack: () => void
  hideBackButton?: boolean
}

interface CurrencyPreferences {
  currency: string
  locale: string
  showCurrencySymbol: boolean
  decimalPlaces: number
  thousandsSeparator: string
  budgetPeriod: string
}

export function CurrencySettings({ onBack, hideBackButton = false }: CurrencySettingsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingPreferences, setLoadingPreferences] = useState(true)
  const [preferences, setPreferences] = useState<CurrencyPreferences>({
    currency: 'PHP',
    locale: 'en-PH',
    showCurrencySymbol: true,
    decimalPlaces: 2,
    thousandsSeparator: ',',
    budgetPeriod: 'monthly'
  })

  // Load preferences on component mount
  useEffect(() => {
    loadPreferences()
  }, [])

  const loadPreferences = async () => {
    try {
      // Mock load - use default preferences
      await new Promise(resolve => setTimeout(resolve, 300))
    } catch (error) {
      console.error('Failed to load preferences:', error)
    } finally {
      setLoadingPreferences(false)
    }
  }

  const handleSave = async () => {
    setIsLoading(true)

    try {
      // Mock save
      await new Promise(resolve => setTimeout(resolve, 500))
      toast.success('Currency settings saved successfully!')
      
    } catch (error: any) {
      console.error('Save preferences error:', error)
      toast.error(error.message || 'Failed to save settings')
    } finally {
      setIsLoading(false)
    }
  }

  const formatCurrencyExample = (amount: number) => {
    const formatter = new Intl.NumberFormat(preferences.locale, {
      style: 'currency',
      currency: preferences.currency,
      minimumFractionDigits: preferences.decimalPlaces,
      maximumFractionDigits: preferences.decimalPlaces
    })
    return formatter.format(amount)
  }

  if (loadingPreferences) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        {!hideBackButton && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="p-2"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <div>
          <h1 className="text-xl font-medium">Currency Settings</h1>
          <p className="text-sm text-muted-foreground">Configure your currency preferences</p>
        </div>
      </div>

      {/* Currency Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Banknote className="h-5 w-5" />
            Currency Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Primary Currency */}
          <div className="space-y-2">
            <Label>Primary Currency</Label>
            <Select
              value={preferences.currency}
              onValueChange={(value) => setPreferences(prev => ({ ...prev, currency: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PHP">Philippine Peso (₱)</SelectItem>
                <SelectItem value="USD">US Dollar ($)</SelectItem>
                <SelectItem value="EUR">Euro (€)</SelectItem>
                <SelectItem value="JPY">Japanese Yen (¥)</SelectItem>
                <SelectItem value="SGD">Singapore Dollar (S$)</SelectItem>
                <SelectItem value="HKD">Hong Kong Dollar (HK$)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              This will be used for all monetary values in the app
            </p>
          </div>

          {/* Locale */}
          <div className="space-y-2">
            <Label>Locale</Label>
            <Select
              value={preferences.locale}
              onValueChange={(value) => setPreferences(prev => ({ ...prev, locale: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en-PH">English (Philippines)</SelectItem>
                <SelectItem value="tl-PH">Filipino (Philippines)</SelectItem>
                <SelectItem value="en-US">English (US)</SelectItem>
                <SelectItem value="en-GB">English (UK)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Affects number formatting and date display
            </p>
          </div>

          {/* Preview */}
          <div className="p-4 bg-muted rounded-lg">
            <div className="space-y-2">
              <p className="text-sm font-medium">Preview</p>
              <div className="space-y-1 text-sm">
                <p>Budget: <span className="font-medium text-primary">{formatCurrencyExample(25000)}</span></p>
                <p>Spent: <span className="font-medium text-red-600">{formatCurrencyExample(18750.50)}</span></p>
                <p>Remaining: <span className="font-medium text-green-600">{formatCurrencyExample(6249.50)}</span></p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Display Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Show Currency Symbol */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Show Currency Symbol</Label>
              <p className="text-sm text-muted-foreground">
                Display currency symbol (₱) with amounts
              </p>
            </div>
            <Switch
              checked={preferences.showCurrencySymbol}
              onCheckedChange={(checked) => 
                setPreferences(prev => ({ ...prev, showCurrencySymbol: checked }))
              }
            />
          </div>

          {/* Decimal Places */}
          <div className="space-y-2">
            <Label>Decimal Places</Label>
            <Select
              value={preferences.decimalPlaces.toString()}
              onValueChange={(value) => 
                setPreferences(prev => ({ ...prev, decimalPlaces: parseInt(value) }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0 (₱1,234)</SelectItem>
                <SelectItem value="2">2 (₱1,234.56)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Budget Period */}
          <div className="space-y-2">
            <Label>Default Budget Period</Label>
            <Select
              value={preferences.budgetPeriod}
              onValueChange={(value) => 
                setPreferences(prev => ({ ...prev, budgetPeriod: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Philippine Context */}
      <Card className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900 rounded-lg">
              <Banknote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-emerald-900 dark:text-emerald-100">
                Optimized for Philippines
              </p>
              <p className="text-sm text-emerald-700 dark:text-emerald-300">
                BadyetMate is designed specifically for Filipino users with PHP currency support, 
                local banking integration, and culturally relevant financial categories.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Button 
        onClick={handleSave}
        disabled={isLoading}
        className="w-full flex items-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Save Currency Settings
          </>
        )}
      </Button>
    </div>
  )
}