import { useState, useEffect } from 'react'
import { useAccessibility } from '../../hooks/useAccessibility'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Switch } from '../ui/switch'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { toast } from 'sonner@2.0.3'
import apiClient from '../../utils/api'
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  Eye, 
  Type, 
  Contrast,
  Volume2,
  MousePointer,
  Accessibility,
  Languages,
  Zap
} from 'lucide-react'

interface AccessibilitySettingsProps {
  onBack: () => void
  hideBackButton?: boolean
}

interface AccessibilityPreferences {
  // Visual Accessibility
  highContrast: boolean
  fontSize: string
  reducedMotion: boolean
  focusIndicators: boolean
  colorBlindMode: string
  
  // Motor Accessibility
  largerClickTargets: boolean
  stickyKeys: boolean
  slowKeys: boolean
  
  // Cognitive Accessibility
  simplifiedInterface: boolean
  readingAssistance: boolean
  autoComplete: boolean
  
  // Audio/Voice
  soundFeedback: boolean
  voiceAnnouncements: boolean
  hapticFeedback: boolean
  
  // Language & Localization
  language: string
  region: string
  currencyReading: boolean
}

export function AccessibilitySettings({ onBack, hideBackButton = false }: AccessibilitySettingsProps) {
  const { settings, updateSettings, announceForScreenReader, playFeedbackSound } = useAccessibility()
  const [isLoading, setIsLoading] = useState(false)
  const [loadingPreferences, setLoadingPreferences] = useState(true)
  const [preferences, setPreferences] = useState<AccessibilityPreferences>({
    // Visual Accessibility
    highContrast: false,
    fontSize: 'normal',
    reducedMotion: false,
    focusIndicators: true,
    colorBlindMode: 'none',
    
    // Motor Accessibility
    largerClickTargets: false,
    stickyKeys: false,
    slowKeys: false,
    
    // Cognitive Accessibility
    simplifiedInterface: false,
    readingAssistance: false,
    autoComplete: true,
    
    // Audio/Voice
    soundFeedback: true,
    voiceAnnouncements: false,
    hapticFeedback: true,
    
    // Language & Localization
    language: 'en',
    region: 'PH',
    currencyReading: true
  })

  useEffect(() => {
    loadPreferences()
  }, [])

  // Apply accessibility settings immediately
  useEffect(() => {
    applyAccessibilitySettings()
  }, [preferences])

  const loadPreferences = async () => {
    try {
      // Use PHP backend preferences (cookie/session auth)
      const result = await apiClient.getPreferences()
      if (result.success) {
        const data: any = result.data || {}
        if (data.preferences?.accessibility) {
          setPreferences(prev => ({ ...prev, ...data.preferences.accessibility }))
        }
      } else {
        console.error('Failed to load accessibility preferences:', result.error)
      }
    } catch (error) {
      console.error('Failed to load accessibility preferences:', error)
    } finally {
      setLoadingPreferences(false)
    }
  }

  const applyAccessibilitySettings = () => {
    const root = document.documentElement
    
    // Apply font size
    root.setAttribute('data-font-size', preferences.fontSize)
    
    // Apply high contrast
    if (preferences.highContrast) {
      root.classList.add('high-contrast')
    } else {
      root.classList.remove('high-contrast')
    }
    
    // Apply reduced motion
    if (preferences.reducedMotion) {
      root.classList.add('reduce-motion')
    } else {
      root.classList.remove('reduce-motion')
    }
    
    // Apply larger click targets
    if (preferences.largerClickTargets) {
      root.classList.add('large-targets')
    } else {
      root.classList.remove('large-targets')
    }
    
    // Apply enhanced focus indicators
    if (preferences.focusIndicators) {
      root.classList.add('enhanced-focus')
    } else {
      root.classList.remove('enhanced-focus')
    }
    
    // Apply color blind mode
    root.setAttribute('data-colorblind', preferences.colorBlindMode)
    
    // Apply simplified interface
    if (preferences.simplifiedInterface) {
      root.classList.add('simplified-ui')
    } else {
      root.classList.remove('simplified-ui')
    }
  }

  const handleSave = async () => {
    setIsLoading(true)

    try {
      // Save using PHP backend (cookie/session). apiClient will include credentials.
      const result = await apiClient.savePreferences({ accessibility: preferences })
      if (!result.success) {
        throw new Error(result.error || 'Failed to save accessibility settings')
      }

      toast.success('Accessibility settings saved successfully!')
      announceForScreenReader('Accessibility settings saved successfully')
      playFeedbackSound('success')
      
    } catch (error: any) {
      console.error('Save accessibility preferences error:', error)
      toast.error(error.message || 'Failed to save settings')
    } finally {
      setIsLoading(false)
    }
  }

  const updatePreference = <K extends keyof AccessibilityPreferences>(
    key: K, 
    value: AccessibilityPreferences[K]
  ) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }))
    
    // Update the global accessibility context immediately
    updateSettings({
      [key]: value
    })
    
    // Provide feedback
    playFeedbackSound('click')
    announceForScreenReader(`${key} setting changed`)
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
          <h1 className="text-xl font-medium">Accessibility Settings</h1>
          <p className="text-sm text-muted-foreground">Make BadyetMate more accessible for everyone</p>
        </div>
      </div>

      {/* Visual Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Visual Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* High Contrast */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>High Contrast Mode</Label>
              <p className="text-sm text-muted-foreground">
                Increases contrast for better visibility
              </p>
            </div>
            <Switch
              checked={preferences.highContrast}
              onCheckedChange={(checked) => updatePreference('highContrast', checked)}
            />
          </div>

          {/* Font Size */}
          <div className="space-y-2">
            <Label>Font Size</Label>
            <Select
              value={preferences.fontSize}
              onValueChange={(value) => updatePreference('fontSize', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="small">Small</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="large">Large</SelectItem>
                <SelectItem value="extra-large">Extra Large</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reduced Motion */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Reduced Motion</Label>
              <p className="text-sm text-muted-foreground">
                Minimizes animations and transitions
              </p>
            </div>
            <Switch
              checked={preferences.reducedMotion}
              onCheckedChange={(checked) => updatePreference('reducedMotion', checked)}
            />
          </div>

          {/* Focus Indicators */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enhanced Focus Indicators</Label>
              <p className="text-sm text-muted-foreground">
                Makes keyboard navigation more visible
              </p>
            </div>
            <Switch
              checked={preferences.focusIndicators}
              onCheckedChange={(checked) => updatePreference('focusIndicators', checked)}
            />
          </div>

          {/* Color Blind Support */}
          <div className="space-y-2">
            <Label>Color Vision Support</Label>
            <Select
              value={preferences.colorBlindMode}
              onValueChange={(value) => updatePreference('colorBlindMode', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Adjustment</SelectItem>
                <SelectItem value="deuteranopia">Deuteranopia (Green-blind)</SelectItem>
                <SelectItem value="protanopia">Protanopia (Red-blind)</SelectItem>
                <SelectItem value="tritanopia">Tritanopia (Blue-blind)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Motor Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MousePointer className="h-5 w-5" />
            Motor Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Larger Click Targets */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Larger Click Targets</Label>
              <p className="text-sm text-muted-foreground">
                Makes buttons and links easier to tap
              </p>
            </div>
            <Switch
              checked={preferences.largerClickTargets}
              onCheckedChange={(checked) => updatePreference('largerClickTargets', checked)}
            />
          </div>

          {/* Sticky Keys */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Sticky Keys Support</Label>
              <p className="text-sm text-muted-foreground">
                Supports keyboard accessibility features
              </p>
            </div>
            <Switch
              checked={preferences.stickyKeys}
              onCheckedChange={(checked) => updatePreference('stickyKeys', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Cognitive Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Cognitive Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Simplified Interface */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Simplified Interface</Label>
              <p className="text-sm text-muted-foreground">
                Reduces visual complexity and distractions
              </p>
            </div>
            <Switch
              checked={preferences.simplifiedInterface}
              onCheckedChange={(checked) => updatePreference('simplifiedInterface', checked)}
            />
          </div>

          {/* Reading Assistance */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Reading Assistance</Label>
              <p className="text-sm text-muted-foreground">
                Highlights text and improves readability
              </p>
            </div>
            <Switch
              checked={preferences.readingAssistance}
              onCheckedChange={(checked) => updatePreference('readingAssistance', checked)}
            />
          </div>

          {/* Auto Complete */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Auto Complete</Label>
              <p className="text-sm text-muted-foreground">
                Helps complete forms and inputs
              </p>
            </div>
            <Switch
              checked={preferences.autoComplete}
              onCheckedChange={(checked) => updatePreference('autoComplete', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Audio & Haptic Feedback */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Audio & Haptic Feedback
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sound Feedback */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Sound Feedback</Label>
              <p className="text-sm text-muted-foreground">
                Audio cues for actions and notifications
              </p>
            </div>
            <Switch
              checked={preferences.soundFeedback}
              onCheckedChange={(checked) => updatePreference('soundFeedback', checked)}
            />
          </div>

          {/* Voice Announcements */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Voice Announcements</Label>
              <p className="text-sm text-muted-foreground">
                Screen reader compatible announcements
              </p>
            </div>
            <Switch
              checked={preferences.voiceAnnouncements}
              onCheckedChange={(checked) => updatePreference('voiceAnnouncements', checked)}
            />
          </div>

          {/* Haptic Feedback */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Haptic Feedback</Label>
              <p className="text-sm text-muted-foreground">
                Vibration feedback for touch interactions
              </p>
            </div>
            <Switch
              checked={preferences.hapticFeedback}
              onCheckedChange={(checked) => updatePreference('hapticFeedback', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Language & Localization */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Languages className="h-5 w-5" />
            Language & Localization
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Language */}
          <div className="space-y-2">
            <Label>App Language</Label>
            <Select
              value={preferences.language}
              onValueChange={(value) => updatePreference('language', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="tl">Filipino (Tagalog)</SelectItem>
                <SelectItem value="ceb">Cebuano</SelectItem>
                <SelectItem value="ilo">Ilocano</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Region */}
          <div className="space-y-2">
            <Label>Region</Label>
            <Select
              value={preferences.region}
              onValueChange={(value) => updatePreference('region', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PH">Philippines</SelectItem>
                <SelectItem value="US">United States</SelectItem>
                <SelectItem value="SG">Singapore</SelectItem>
                <SelectItem value="HK">Hong Kong</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Currency Reading */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Currency Reading Support</Label>
              <p className="text-sm text-muted-foreground">
                Screen readers will announce currency values properly
              </p>
            </div>
            <Switch
              checked={preferences.currencyReading}
              onCheckedChange={(checked) => updatePreference('currencyReading', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Accessibility Information */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Accessibility className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-blue-900 dark:text-blue-100">
                Accessibility Support
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                BadyetMate is designed to be accessible to everyone. These settings help customize 
                the app to your specific needs. For additional support, contact our accessibility team 
                at accessibility@badyetmate.ph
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
            Save Accessibility Settings
          </>
        )}
      </Button>
    </div>
  )
}