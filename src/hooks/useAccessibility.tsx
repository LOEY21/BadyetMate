import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface AccessibilitySettings {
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

interface AccessibilityContextType {
  settings: AccessibilitySettings
  updateSettings: (newSettings: Partial<AccessibilitySettings>) => void
  announceForScreenReader: (message: string) => void
  playFeedbackSound: (type: 'success' | 'error' | 'click') => void
  triggerHapticFeedback: (type: 'light' | 'medium' | 'heavy') => void
}

const defaultSettings: AccessibilitySettings = {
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
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined)

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(defaultSettings)

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('accessibility-settings')
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings)
        setSettings(prev => ({ ...prev, ...parsed }))
      } catch (error) {
        console.error('Failed to load accessibility settings:', error)
      }
    }
  }, [])

  // Apply settings whenever they change
  useEffect(() => {
    applyAccessibilitySettings(settings)
    
    // Save to localStorage
    localStorage.setItem('accessibility-settings', JSON.stringify(settings))
  }, [settings])

  const applyAccessibilitySettings = (newSettings: AccessibilitySettings) => {
    const root = document.documentElement
    
    // Apply font size
    root.setAttribute('data-font-size', newSettings.fontSize)
    
    // Apply high contrast
    if (newSettings.highContrast) {
      root.classList.add('high-contrast')
    } else {
      root.classList.remove('high-contrast')
    }
    
    // Apply reduced motion
    if (newSettings.reducedMotion) {
      root.classList.add('reduce-motion')
    } else {
      root.classList.remove('reduce-motion')
    }
    
    // Apply larger click targets
    if (newSettings.largerClickTargets) {
      root.classList.add('large-targets')
    } else {
      root.classList.remove('large-targets')
    }
    
    // Apply enhanced focus indicators
    if (newSettings.focusIndicators) {
      root.classList.add('enhanced-focus')
    } else {
      root.classList.remove('enhanced-focus')
    }
    
    // Apply color blind mode
    root.setAttribute('data-colorblind', newSettings.colorBlindMode)
    
    // Apply simplified interface
    if (newSettings.simplifiedInterface) {
      root.classList.add('simplified-ui')
    } else {
      root.classList.remove('simplified-ui')
    }
    
    // Apply reading assistance
    if (newSettings.readingAssistance) {
      root.classList.add('reading-assistance')
    } else {
      root.classList.remove('reading-assistance')
    }
  }

  const updateSettings = (newSettings: Partial<AccessibilitySettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }))
  }

  // Screen reader announcements
  const announceForScreenReader = (message: string) => {
    if (!settings.voiceAnnouncements) return
    
    const announcement = document.createElement('div')
    announcement.setAttribute('aria-live', 'polite')
    announcement.setAttribute('aria-atomic', 'true')
    announcement.setAttribute('class', 'sr-only')
    announcement.textContent = message
    
    document.body.appendChild(announcement)
    
    setTimeout(() => {
      document.body.removeChild(announcement)
    }, 1000)
  }

  // Sound feedback
  const playFeedbackSound = (type: 'success' | 'error' | 'click') => {
    if (!settings.soundFeedback) return
    
    // In a real implementation, you would play actual sound files
    // For now, we'll use the Web Audio API to create simple tones
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      // Different frequencies for different types
      switch (type) {
        case 'success':
          oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
          break
        case 'error':
          oscillator.frequency.setValueAtTime(300, audioContext.currentTime)
          break
        case 'click':
          oscillator.frequency.setValueAtTime(600, audioContext.currentTime)
          break
      }
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.1)
    } catch (error) {
      console.log('Audio feedback not available')
    }
  }

  // Haptic feedback
  const triggerHapticFeedback = (type: 'light' | 'medium' | 'heavy') => {
    if (!settings.hapticFeedback) return
    
    if ('vibrate' in navigator) {
      switch (type) {
        case 'light':
          navigator.vibrate(50)
          break
        case 'medium':
          navigator.vibrate(100)
          break
        case 'heavy':
          navigator.vibrate(200)
          break
      }
    }
  }

  const value: AccessibilityContextType = {
    settings,
    updateSettings,
    announceForScreenReader,
    playFeedbackSound,
    triggerHapticFeedback
  }

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  )
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext)
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider')
  }
  return context
}

// Language translations
export const translations = {
  en: {
    // Common
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    
    // Navigation
    dashboard: 'Dashboard',
    budget: 'Budget',
    savings: 'Savings',
    debt: 'Debt',
    transactions: 'Transactions',
    profile: 'Profile',
    
    // Dashboard
    welcome: 'Hi! Ka BadyetMate',
    totalBalance: 'Total Balance',
    monthlyBudget: 'Monthly Budget',
    savingsGoal: 'Savings Goal',
    
    // Currency
    php: 'Philippine Peso',
    currency: 'Currency',
    
    // Settings
    personalInfo: 'Personal Information',
    currencySettings: 'Currency Settings',
    appSettings: 'App Settings',
    securitySettings: 'Security Settings',
    accessibilitySettings: 'Accessibility Settings'
  },
  tl: {
    // Common
    back: 'Bumalik',
    save: 'I-save',
    cancel: 'Kanselahin',
    loading: 'Naglo-load...',
    error: 'Error',
    success: 'Tagumpay',
    
    // Navigation
    dashboard: 'Dashboard',
    budget: 'Budget',
    savings: 'Ipon',
    debt: 'Utang',
    transactions: 'Transaksyon',
    profile: 'Profile',
    
    // Dashboard
    welcome: 'Kumusta Ka BadyetMate!',
    totalBalance: 'Kabuuang Balanse',
    monthlyBudget: 'Buwanang Budget',
    savingsGoal: 'Target na Ipon',
    
    // Currency
    php: 'Piso ng Pilipinas',
    currency: 'Pera',
    
    // Settings
    personalInfo: 'Personal na Impormasyon',
    currencySettings: 'Settings ng Pera',
    appSettings: 'Settings ng App',
    securitySettings: 'Security Settings',
    accessibilitySettings: 'Accessibility Settings'
  }
}

export function useTranslation() {
  const { settings } = useAccessibility()
  
  const t = (key: string): string => {
    const keys = key.split('.')
    let value: any = translations[settings.language as keyof typeof translations] || translations.en
    
    for (const k of keys) {
      value = value?.[k]
    }
    
    return value || key
  }
  
  return { t, language: settings.language }
}