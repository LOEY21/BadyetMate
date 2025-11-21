import { useState, useEffect } from 'react'
import { usePhpAuth } from '../hooks/usePhpAuth'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Avatar, AvatarFallback } from './ui/avatar'
import { Badge } from './ui/badge'
import { Separator } from './ui/separator'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'
import { 
  User, 
  LogOut, 
  Settings, 
  Shield, 
  HelpCircle, 
  FileText,
  Bell,
  Palette,
  ChevronRight,
  Banknote,
  Accessibility
} from 'lucide-react'
import { PersonalInfoSettings } from './settings/PersonalInfoSettings'
import { CurrencySettings } from './settings/CurrencySettings'
import { AppSettings } from './settings/AppSettings'
import { SecuritySettings } from './settings/SecuritySettings'
import { AccessibilitySettings } from './settings/AccessibilitySettings'

interface ProfilePageProps {
  inAccountView?: boolean
  onNavigationChange?: (isOnMainView: boolean) => void
}

export function ProfilePage({ inAccountView = false, onNavigationChange }: ProfilePageProps) {
  const { user, logout } = usePhpAuth()
  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [currentView, setCurrentView] = useState<'main' | 'personal' | 'currency' | 'app' | 'security' | 'accessibility'>('main')

  // Notify parent about navigation state changes
  useEffect(() => {
    if (onNavigationChange) {
      onNavigationChange(currentView === 'main')
    }
  }, [currentView, onNavigationChange])

  // Expose a method to handle back navigation from parent
  const handleBackNavigation = () => {
    if (currentView !== 'main') {
      setCurrentView('main')
      return true // Handled internally
    }
    return false // Let parent handle
  }

  // Store the back handler in a way the parent can access it
  useEffect(() => {
    if (inAccountView && window) {
      (window as any).profilePageBackHandler = handleBackNavigation
    }
    return () => {
      if (window) {
        delete (window as any).profilePageBackHandler
      }
    }
  }, [currentView, inAccountView])

  if (!user) return null

  const handleLogout = async () => {
    await logout()
    setShowLogoutDialog(false)
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const menuItems = [
    {
      icon: User,
      label: 'Personal Information',
      description: 'Manage your account details',
      action: () => setCurrentView('personal')
    },
    {
      icon: Banknote,
      label: 'Currency Settings',
      description: 'Configure PHP currency preferences',
      action: () => setCurrentView('currency')
    },
    {
      icon: Settings,
      label: 'App Settings',
      description: 'Customize your app experience',
      action: () => setCurrentView('app')
    },
    {
      icon: Shield,
      label: 'Security & Privacy',
      description: 'Manage security settings',
      action: () => setCurrentView('security')
    },
    {
      icon: Accessibility,
      label: 'Accessibility',
      description: 'Customize accessibility features',
      action: () => setCurrentView('accessibility')
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      description: 'Get help and contact support',
      action: () => console.log('Navigate to help')
    },
    {
      icon: FileText,
      label: 'Terms & Privacy Policy',
      description: 'Read our terms and privacy policy',
      action: () => console.log('Navigate to terms')
    }
  ]

  // Render different views based on current selection
  if (currentView === 'personal') {
    return <PersonalInfoSettings onBack={() => setCurrentView('main')} hideBackButton={inAccountView} />
  }
  
  if (currentView === 'currency') {
    return <CurrencySettings onBack={() => setCurrentView('main')} hideBackButton={inAccountView} />
  }
  
  if (currentView === 'app') {
    return <AppSettings onBack={() => setCurrentView('main')} hideBackButton={inAccountView} />
  }
  
  if (currentView === 'security') {
    return <SecuritySettings onBack={() => setCurrentView('main')} hideBackButton={inAccountView} />
  }
  
  if (currentView === 'accessibility') {
    return <AccessibilitySettings onBack={() => setCurrentView('main')} hideBackButton={inAccountView} />
  }

  return (
    <div className="p-4 space-y-6 max-w-2xl mx-auto">
      {/* User Profile Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold truncate">{user.name}</h2>
              <p className="text-muted-foreground truncate">{user.email}</p>
              <div className="flex gap-2 mt-2">
                <Badge variant="secondary">BadyetMate User</Badge>
                <Badge variant="outline" className="text-emerald-600 border-emerald-200">
                  Verified ✓
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-semibold text-primary">127</div>
            <div className="text-sm text-muted-foreground">Days Active</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-semibold text-emerald-600">₱24,500</div>
            <div className="text-sm text-muted-foreground">Total Saved</div>
          </CardContent>
        </Card>
      </div>

      {/* Settings Menu */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Account Settings</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {menuItems.map((item, index) => {
            const Icon = item.icon
            return (
              <div key={item.label}>
                <button
                  onClick={item.action}
                  className="w-full flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="p-2 rounded-lg bg-muted">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{item.label}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.description}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
                {index < menuItems.length - 1 && <Separator />}
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Logout Section */}
      <Card className="border-red-200 dark:border-red-800">
        <CardContent className="p-4">
          <Button
            variant="destructive"
            onClick={() => setShowLogoutDialog(true)}
            className="w-full flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-2">
            You'll need to sign in again to access your account
          </p>
        </CardContent>
      </Card>

      {/* App Version */}
      <div className="text-center text-xs text-muted-foreground">
        BadyetMate v1.0.0 • Made for Philippines 🇵🇭
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out of BadyetMate?</AlertDialogTitle>
            <AlertDialogDescription>
              You will need to sign in again to access your financial data and continue tracking your finances.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLogout}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sign Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}