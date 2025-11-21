import { useState } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { AlertCircle, Eye, EyeOff, Loader2, CheckCircle, UserPlus, Shield, Calendar, Users } from 'lucide-react'
import { Alert, AlertDescription } from '../ui/alert'
import { AnimatedLogo } from '../AnimatedLogo'

interface SignupFormProps {
  onSignup: (name: string, email: string, password: string, birthdate: string, gender: string) => Promise<void>
  onSwitchToLogin: () => void
  loading: boolean
  error: string | null
}

export function SignupForm({ onSignup, onSwitchToLogin, loading, error }: SignupFormProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const [gender, setGender] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [validationErrors, setValidationErrors] = useState<{
    name?: string
    email?: string
    password?: string
    confirmPassword?: string
    birthdate?: string
    gender?: string
  }>({})

  const validateForm = () => {
    const errors: {
      name?: string
      email?: string
      password?: string
      confirmPassword?: string
      birthdate?: string
      gender?: string
    } = {}
    
    if (!name.trim()) {
      errors.name = 'Name is required'
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters'
    }
    
    if (!email) {
      errors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please enter a valid email address'
    }
    
    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters'
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      errors.password = 'Password must contain uppercase, lowercase, and number'
    }
    
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password'
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }
    
    if (!birthdate) {
      errors.birthdate = 'Birthdate is required'
    } else {
      const birthYear = new Date(birthdate).getFullYear()
      const currentYear = new Date().getFullYear()
      const age = currentYear - birthYear
      if (age < 13) {
        errors.birthdate = 'You must be at least 13 years old'
      } else if (age > 120) {
        errors.birthdate = 'Please enter a valid birthdate'
      }
    }
    
    if (!gender) {
      errors.gender = 'Please select your gender'
    }
    
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return
    
    try {
      await onSignup(name.trim(), email, password, birthdate, gender)
    } catch (err) {
      // Error handling is done in parent component
    }
  }

  const getPasswordStrength = () => {
    if (!password) return { strength: 0, text: '', color: '' }
    
    let strength = 0
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/\d/.test(password)) strength++
    if (/[^a-zA-Z\d]/.test(password)) strength++
    
    const strengthMap = {
      0: { text: 'Very Weak', color: 'bg-red-500' },
      1: { text: 'Weak', color: 'bg-red-400' },
      2: { text: 'Fair', color: 'bg-yellow-500' },
      3: { text: 'Good', color: 'bg-blue-500' },
      4: { text: 'Strong', color: 'bg-green-500' },
      5: { text: 'Very Strong', color: 'bg-green-600' }
    }
    
    return { strength, ...strengthMap[strength as keyof typeof strengthMap] }
  }

  const passwordStrength = getPasswordStrength()

  return (
    <div className="light min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-emerald-50 via-blue-50 to-teal-100">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23059669' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <Card className="w-full max-w-md shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader className="text-center space-y-4 pb-6">
          {/* App Logo */}
          <div className="mx-auto">
            <AnimatedLogo size="lg" />
          </div>
          
          <div className="space-y-2">
            <CardTitle className="text-3xl bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
              Maligayang Pagdating!
            </CardTitle>
            <CardDescription className="text-base">
              Join <span className="font-semibold text-primary">BadyetMate</span> today
              <br />
              <span className="text-sm text-muted-foreground">Start your smart budgeting journey</span>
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
              <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                Full Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Juan Dela Cruz"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  borderColor: validationErrors.name ? '#fca5a5' : '#e5e7eb'
                }}
                className={`h-12 text-base transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                  validationErrors.name 
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                    : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                }`}
                disabled={loading}
              />
              {validationErrors.name && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {validationErrors.name}
                </p>
              )}
            </div>
            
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

            {/* Birthdate and Gender Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <Label htmlFor="birthdate" className="text-sm font-medium text-gray-700">
                  <Calendar className="inline h-3 w-3 mr-1" />
                  Birthdate
                </Label>
                <Input
                  id="birthdate"
                  type="date"
                  value={birthdate}
                  onChange={(e) => setBirthdate(e.target.value)}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    borderColor: validationErrors.birthdate ? '#fca5a5' : '#e5e7eb'
                  }}
                  className={`h-12 text-base transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                    validationErrors.birthdate 
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                      : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                  }`}
                  disabled={loading}
                  max={new Date().toISOString().split('T')[0]}
                  min="1900-01-01"
                />
                {validationErrors.birthdate && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {validationErrors.birthdate}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <Label htmlFor="gender" className="text-sm font-medium text-gray-700">
                  <Users className="inline h-3 w-3 mr-1" />
                  Gender
                </Label>
                <Select value={gender} onValueChange={setGender} disabled={loading}>
                  <SelectTrigger style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    borderColor: validationErrors.gender ? '#fca5a5' : '#e5e7eb'
                  }} className={`h-12 text-base transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                    validationErrors.gender 
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                      : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                  }`}>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="non-binary">Non-binary</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
                {validationErrors.gender && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {validationErrors.gender}
                  </p>
                )}
              </div>
            </div>
            
            <div className="space-y-3">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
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
              
              {password && (
                <div className="space-y-2">
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                          i < passwordStrength.strength
                            ? passwordStrength.color
                            : 'bg-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs font-medium ${
                    passwordStrength.strength >= 3 ? 'text-green-600' : 'text-gray-600'
                  }`}>
                    Password strength: {passwordStrength.text}
                  </p>
                </div>
              )}
              
              {validationErrors.password && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {validationErrors.password}
                </p>
              )}
            </div>
            
            <div className="space-y-3">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
                Confirm Password
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    borderColor: validationErrors.confirmPassword ? '#fca5a5' : confirmPassword && password === confirmPassword ? '#86efac' : '#e5e7eb'
                  }}
                  className={`h-12 text-base pr-12 transition-all duration-200 !bg-white !text-black placeholder:!text-gray-600 ${
                    validationErrors.confirmPassword 
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-200' 
                      : confirmPassword && password === confirmPassword
                      ? 'border-green-300 focus:border-green-400 focus:ring-green-200'
                      : 'border-gray-200 focus:border-primary focus:ring-primary/20 hover:border-gray-300'
                  }`}
                  disabled={loading}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-12 px-3 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={loading}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-500" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-500" />
                  )}
                </Button>
              </div>
              
              {confirmPassword && password === confirmPassword && (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                  <CheckCircle className="h-4 w-4" />
                  <span>Passwords match perfectly!</span>
                </div>
              )}
              
              {validationErrors.confirmPassword && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {validationErrors.confirmPassword}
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
                    Creating your account...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Create BadyetMate Account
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
              <span className="bg-white px-2 text-muted-foreground">Already have an account?</span>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Welcome back, ka-BadyetMate!{' '}
              <Button
                variant="link"
                className="p-0 h-auto text-primary hover:text-primary/80 font-semibold"
                onClick={onSwitchToLogin}
                disabled={loading}
              >
                Sign in here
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
                <span>Free Forever</span>
              </div>
              <div>🇵🇭 Made for Filipinos</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}