import { useState, useEffect } from 'react'
import { usePhpAuth } from '../hooks/usePhpAuth'
import { toast } from 'sonner@2.0.3'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Avatar, AvatarFallback } from './ui/avatar'
import { Badge } from './ui/badge'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuGroup 
} from './ui/dropdown-menu'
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
  ChevronDown, 
  Shield, 
  HelpCircle, 
  Info, 
  Moon, 
  Sun, 
  Palette,
  FileText,
  Download,
  Bell,
  Lock
} from 'lucide-react'

interface UserProfileProps {
  onNavigateToProfile?: () => void
  onNavigateToSettings?: () => void
}

export function UserProfile({ onNavigateToProfile, onNavigateToSettings }: UserProfileProps = {}) {
  const { user, logout } = usePhpAuth()
  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const { theme, setTheme } = useTheme()

  if (!user) return null

  const handleLogout = async () => {
    await logout()
    setShowLogoutDialog(false)
  }

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
  }

  const handleExportData = () => {
    toast.promise(
      // Simulate data export process
      new Promise((resolve) => setTimeout(resolve, 2000)),
      {
        loading: 'Preparing your financial data for export...',
        success: 'Data export ready! Check your downloads folder.',
        error: 'Failed to export data. Please try again.',
      }
    )
  }

  const handleHelp = () => {
    toast.info('Help & Support', {
      description: 'Opening help center in your browser...',
      action: {
        label: 'Contact Support',
        onClick: () => toast.success('Support contacted!'),
      },
    })
  }

  const handleAbout = () => {
    toast.info('About BadyetMate', {
      description: 'Your smart Filipino budgeting companion v1.0.0',
      action: {
        label: 'Learn More',
        onClick: () => toast.success('Thanks for using BadyetMate! 🇵🇭'),
      },
    })
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2 p-1.5 hover:bg-muted/50 transition-all duration-200 rounded-full">
            <Avatar className="h-8 w-8 ring-2 ring-primary/20">
              <AvatarFallback className="bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground text-sm font-medium">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <ChevronDown className="h-3 w-3 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
              </p>
              <Badge variant="secondary" className="mt-1 w-fit">
                Premium User
              </Badge>
            </div>
          </DropdownMenuLabel>
          
          <DropdownMenuSeparator />
          
          {/* Account Section */}
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={onNavigateToProfile}>
              <User className="mr-2 h-4 w-4" />
              <span>View Profile</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={onNavigateToSettings}>
              <Settings className="mr-2 h-4 w-4" />
              <span>Account Settings</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={onNavigateToSettings}>
              <Shield className="mr-2 h-4 w-4" />
              <span>Security & Privacy</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          
          <DropdownMenuSeparator />
          
          {/* App Preferences */}
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={toggleTheme}>
              {theme === 'light' ? (
                <Moon className="mr-2 h-4 w-4" />
              ) : (
                <Sun className="mr-2 h-4 w-4" />
              )}
              <span>Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={onNavigateToSettings}>
              <Bell className="mr-2 h-4 w-4" />
              <span>Notification Settings</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={onNavigateToSettings}>
              <Palette className="mr-2 h-4 w-4" />
              <span>Currency & Region</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          
          <DropdownMenuSeparator />
          
          {/* Data & Support */}
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={handleExportData}>
              <Download className="mr-2 h-4 w-4" />
              <span>Export My Data</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleHelp}>
              <HelpCircle className="mr-2 h-4 w-4" />
              <span>Help & Support</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleAbout}>
              <Info className="mr-2 h-4 w-4" />
              <span>About BadyetMate</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            className="text-destructive focus:text-destructive focus:bg-destructive/10"
            onClick={() => setShowLogoutDialog(true)}
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <LogOut className="h-5 w-5 text-destructive" />
              Sign out of BadyetMate?
            </AlertDialogTitle>
            <AlertDialogDescription>
              You will need to sign in again to access your financial data and budgets. 
              All your data will remain safely stored in your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay Signed In</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLogout}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// Enhanced profile info component for mobile
export function MobileUserProfile() {
  const { user } = useAuth()

  if (!user) return null

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="p-4 border-b border-border">
      <Card className="bg-gradient-to-r from-primary/5 to-blue-500/5 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14 ring-2 ring-primary/30">
              <AvatarFallback className="bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground text-lg font-semibold">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate text-lg">{user.name}</h3>
              <p className="text-sm text-muted-foreground truncate">{user.email}</p>
              <div className="flex gap-2 mt-2">
                <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                  BadyetMate User
                </Badge>
                <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20">
                  Verified ✓
                </Badge>
              </div>
            </div>
          </div>
          
          {/* Quick stats row */}
          <div className="flex justify-between mt-4 pt-3 border-t border-border/50">
            <div className="text-center">
              <div className="text-sm font-semibold text-primary">127</div>
              <div className="text-xs text-muted-foreground">Days</div>
            </div>
            <div className="text-center">
              <div className="text-sm font-semibold text-emerald-600">₱24.5K</div>
              <div className="text-xs text-muted-foreground">Saved</div>
            </div>
            <div className="text-center">
              <div className="text-sm font-semibold text-blue-600">5</div>
              <div className="text-xs text-muted-foreground">Goals</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}