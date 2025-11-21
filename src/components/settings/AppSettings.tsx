import { useState, useEffect } from 'react'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Switch } from '../ui/switch'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { toast } from 'sonner@2.0.3'
import apiClient from '../../utils/api'
import { useTheme } from '../../hooks/useTheme'
import { ArrowLeft, Save, Loader2, Palette, Bell, Shield, Moon, Sun } from 'lucide-react'

interface AppSettingsProps {
  onBack: () => void
  hideBackButton?: boolean
}

import { AppPreferences } from '../../types/preferences'

export function AppSettings({ onBack, hideBackButton = false }: AppSettingsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingPreferences, setLoadingPreferences] = useState(true)
  const { theme, setTheme } = useTheme()
  const [preferences, setPreferences] = useState<AppPreferences>({
    theme: theme,
    notifications: {
      budgetAlerts: true,
      goalReminders: true,
      debtReminders: true,
      weeklyReports: true,
      pushNotifications: true,
      emailNotifications: false
    },
    privacy: {
      shareUsageData: false,
      shareFinancialInsights: false,
      allowAnalytics: true
    },
    display: {
      showBalance: true,
      hideAmountsInRecents: false,
      compactView: false
    }
  })

  useEffect(() => {
    loadPreferences()
  }, [])

  const loadPreferences = async () => {
    try {
      // Use PHP backend preferences endpoint (cookie/session auth)
      const result = await apiClient.getPreferences()
      if (result.success) {
        const data: any = result.data || {}
        if (data.preferences) {
          setPreferences(prev => ({ ...prev, ...data.preferences }))
        }
      } else {
        console.error('Failed to load preferences:', result.error)
      }
    } catch (error) {
      console.error('Failed to load preferences:', error)
    } finally {
      setLoadingPreferences(false)
    }
  }

  const handleSave = async () => {
    setIsLoading(true)

    try {
      // Save using PHP backend (cookie/session). apiClient handles credentials and error parsing.
      const result = await apiClient.savePreferences(preferences)
      if (!result.success) {
        throw new Error(result.error || 'Failed to save preferences')
      }

      // Theme is now handled by ThemeProvider

      toast.success('App settings saved successfully!')
      
    } catch (error: any) {
      console.error('Save preferences error:', error)
      toast.error(error.message || 'Failed to save settings')
    } finally {
      setIsLoading(false)
    }
  }

  const updateNotificationSetting = (key: keyof AppPreferences['notifications'], value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: value
      }
    }))
  }

  const updatePrivacySetting = (key: keyof AppPreferences['privacy'], value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [key]: value
      }
    }))
  }

  const updateDisplaySetting = (key: keyof AppPreferences['display'], value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      display: {
        ...prev.display,
        [key]: value
      }
    }))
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
          <h1 className="text-xl font-medium">App Settings</h1>
          <p className="text-sm text-muted-foreground">Customize your BadyetMate experience</p>
        </div>
      </div>

      {/* Appearance */}
      <Card className="bg-card dark:bg-card text-card-foreground dark:text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Appearance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select
              value={theme}
              onValueChange={setTheme}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    Light Mode
                  </div>
                </SelectItem>
                <SelectItem value="dark">
                  <div className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    Dark Mode
                  </div>
                </SelectItem>
                <SelectItem value="system">System Default</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card className="bg-card dark:bg-card text-card-foreground dark:text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg">Display Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Show Account Balance</Label>
              <p className="text-sm text-muted-foreground">
                Display your balance on the dashboard
              </p>
            </div>
            <Switch
              checked={preferences.display.showBalance}
              onCheckedChange={(checked) => updateDisplaySetting('showBalance', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Hide Amounts in Recent Transactions</Label>
              <p className="text-sm text-muted-foreground">
                Show ••• instead of amounts for privacy
              </p>
            </div>
            <Switch
              checked={preferences.display.hideAmountsInRecents}
              onCheckedChange={(checked) => updateDisplaySetting('hideAmountsInRecents', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Compact View</Label>
              <p className="text-sm text-muted-foreground">
                Use smaller cards and spacing
              </p>
            </div>
            <Switch
              checked={preferences.display.compactView}
              onCheckedChange={(checked) => updateDisplaySetting('compactView', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="bg-card dark:bg-card text-card-foreground dark:text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Budget Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Get notified when approaching budget limits
              </p>
            </div>
            <Switch
              checked={preferences.notifications.budgetAlerts}
              onCheckedChange={(checked) => updateNotificationSetting('budgetAlerts', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Goal Reminders</Label>
              <p className="text-sm text-muted-foreground">
                Reminders to contribute to your savings goals
              </p>
            </div>
            <Switch
              checked={preferences.notifications.goalReminders}
              onCheckedChange={(checked) => updateNotificationSetting('goalReminders', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Debt Reminders</Label>
              <p className="text-sm text-muted-foreground">
                Payment reminders for your debts
              </p>
            </div>
            <Switch
              checked={preferences.notifications.debtReminders}
              onCheckedChange={(checked) => updateNotificationSetting('debtReminders', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Weekly Reports</Label>
              <p className="text-sm text-muted-foreground">
                Weekly financial summary reports
              </p>
            </div>
            <Switch
              checked={preferences.notifications.weeklyReports}
              onCheckedChange={(checked) => updateNotificationSetting('weeklyReports', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Push Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications in the app
              </p>
            </div>
            <Switch
              checked={preferences.notifications.pushNotifications}
              onCheckedChange={(checked) => updateNotificationSetting('pushNotifications', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Email Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications via email
              </p>
            </div>
            <Switch
              checked={preferences.notifications.emailNotifications}
              onCheckedChange={(checked) => updateNotificationSetting('emailNotifications', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Privacy & Data */}
      <Card className="bg-card dark:bg-card text-card-foreground dark:text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacy & Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Analytics</Label>
              <p className="text-sm text-muted-foreground">
                Help improve BadyetMate with anonymous usage data
              </p>
            </div>
            <Switch
              checked={preferences.privacy.allowAnalytics}
              onCheckedChange={(checked) => updatePrivacySetting('allowAnalytics', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Share Usage Data</Label>
              <p className="text-sm text-muted-foreground">
                Share app usage patterns for improvement
              </p>
            </div>
            <Switch
              checked={preferences.privacy.shareUsageData}
              onCheckedChange={(checked) => updatePrivacySetting('shareUsageData', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Share Financial Insights</Label>
              <p className="text-sm text-muted-foreground">
                Help create better financial features (anonymous)
              </p>
            </div>
            <Switch
              checked={preferences.privacy.shareFinancialInsights}
              onCheckedChange={(checked) => updatePrivacySetting('shareFinancialInsights', checked)}
            />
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
            Save App Settings
          </>
        )}
      </Button>
    </div>
  )
}