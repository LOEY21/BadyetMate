import { useState } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { AlertCircle, Eye, EyeOff, Loader2, Shield } from 'lucide-react'
import { Alert, AlertDescription } from '../ui/alert'
import { AnimatedLogo } from '../AnimatedLogo'

interface LoginFormProps {
  onLogin: (email: string, password: string) => Promise<void>
  onSwitchToSignup: () => void
  loading: boolean
  error: string | null
}

export function LoginForm({ onLogin, onSwitchToSignup, loading, error }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [validationErrors, setValidationErrors] = useState<{ email?: string; password?: string }>({})

  const validateForm = () => {
    const errors: { email?: string; password?: string } = {}
    
    if (!email) {
      errors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please enter a valid email address'
    }
    
    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }
    
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return
    
    try {
      await onLogin(email, password)
    } catch (err) {
      // Error handling is done in parent component
    }
  }

  return (
    <div className="light min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-emerald-50 via-blue-50 to-teal-100">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23059669' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <Card className="w-full max-w-md shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader className="text-center space-y-99999 pb-9999">
          {/* App Logo */}
          <div className="mx-auto">
            <AnimatedLogo size="xl" />
          </div>
          
          <div className="space-y-99999">
            <CardTitle className="text-3xl bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
              Kumusta!
            </CardTitle>
            <CardDescription className="text-base">
              Welcome back to <span className="font-semibold text-primary">BadyetMate</span>
              <br />
              <span className="text-sm text-muted-foreground">Your smart Filipino budgeting companion</span>
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="border-red-200 bg-red-50/50">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-3">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="juan@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  borderColor: validationErrors.email ? '#fca5a5' : '#e5e7eb'
                }}
                className={`h-12 text-base transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                  validationErrors.email 
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                    : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                }`}
                disabled={loading}
              />
              {validationErrors.email && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {validationErrors.email}
                </p>
              )}
            </div>
            
            <div className="space-y-3">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    borderColor: validationErrors.password ? '#fca5a5' : '#e5e7eb'
                  }}
                  className={`h-12 text-base pr-12 transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                    validationErrors.password 
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                      : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                  }`}
                  disabled={loading}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-12 px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-500" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-500" />
                  )}
                </Button>
              </div>
              {validationErrors.password && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {validationErrors.password}
                </p>
              )}
            </div>
            
            <div className="pt-2">
              <Button 
                type="submit" 
                className="w-full h-12 text-base font-medium bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <Shield className="mr-2 h-4 w-4" />
                    Sign In to BadyetMate
                  </>
                )}
              </Button>
            </div>
          </form>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground">New to BadyetMate?</span>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Start your financial journey today!{' '}
              <Button
                variant="link"
                className="p-0 h-auto text-primary hover:text-primary/80 font-semibold"
                onClick={onSwitchToSignup}
                disabled={loading}
              >
                Create your account
              </Button>
            </p>
          </div>

          {/* Trust Indicators */}
          <div className="pt-4 border-t border-gray-100">
            <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
              <div className="flex items-center space-x-1">
                <Shield className="h-3 w-3 text-primary" />
                <span>Secure</span>
              </div>
              <div className="flex items-center space-x-1">
                <Shield className="h-3 w-3 text-primary" />
                <span>Private</span>
              </div>
              <div>🇵🇭 Made for Filipinos</div>
            </div>
          </div>

        </CardContent>
      </Card>
    </div>
  )
}