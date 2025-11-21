import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Badge } from './ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Plus, Edit, Trash2, Palette, DollarSign } from 'lucide-react'

interface Category {
  id: string
  name: string
  color: string
  budgetLimit: number
  currentSpent: number
  type: 'expense' | 'income'
  isDefault: boolean
}

const initialCategories: Category[] = [
  { id: '1', name: 'Housing', color: '#3b82f6', budgetLimit: 1500, currentSpent: 1200, type: 'expense', isDefault: true },
  { id: '2', name: 'Food & Dining', color: '#10b981', budgetLimit: 500, currentSpent: 400, type: 'expense', isDefault: true },
  { id: '3', name: 'Transportation', color: '#f59e0b', budgetLimit: 400, currentSpent: 300, type: 'expense', isDefault: true },
  { id: '4', name: 'Entertainment', color: '#ef4444', budgetLimit: 200, currentSpent: 150, type: 'expense', isDefault: false },
  { id: '5', name: 'Utilities', color: '#8b5cf6', budgetLimit: 300, currentSpent: 250, type: 'expense', isDefault: true },
  { id: '6', name: 'Healthcare', color: '#06b6d4', budgetLimit: 200, currentSpent: 80, type: 'expense', isDefault: false },
  { id: '7', name: 'Salary', color: '#22c55e', budgetLimit: 5000, currentSpent: 5000, type: 'income', isDefault: true },
  { id: '8', name: 'Freelance', color: '#84cc16', budgetLimit: 1000, currentSpent: 800, type: 'income', isDefault: false },
]

const colorOptions = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', 
  '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1'
]

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    color: '#3b82f6',
    budgetLimit: '',
    type: 'expense' as const
  })

  const expenseCategories = categories.filter(cat => cat.type === 'expense')
  const incomeCategories = categories.filter(cat => cat.type === 'income')
  
  const totalExpenseBudget = expenseCategories.reduce((sum, cat) => sum + cat.budgetLimit, 0)
  const totalExpenseSpent = expenseCategories.reduce((sum, cat) => sum + cat.currentSpent, 0)
  const totalIncome = incomeCategories.reduce((sum, cat) => sum + cat.currentSpent, 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (editingCategory) {
      setCategories(cats => 
        cats.map(cat => 
          cat.id === editingCategory.id 
            ? { 
                ...cat, 
                name: formData.name, 
                color: formData.color,
                budgetLimit: parseFloat(formData.budgetLimit),
                type: formData.type
              }
            : cat
        )
      )
      setEditingCategory(null)
    } else {
      const newCategory: Category = {
        id: Date.now().toString(),
        name: formData.name,
        color: formData.color,
        budgetLimit: parseFloat(formData.budgetLimit),
        currentSpent: 0,
        type: formData.type,
        isDefault: false
      }
      setCategories(cats => [...cats, newCategory])
    }
    
    setFormData({ name: '', color: '#3b82f6', budgetLimit: '', type: 'expense' })
    setIsAddDialogOpen(false)
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      color: category.color,
      budgetLimit: category.budgetLimit.toString(),
      type: category.type
    })
    setIsAddDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    const category = categories.find(cat => cat.id === id)
    if (category && category.isDefault) {
      alert('Cannot delete default categories')
      return
    }
    setCategories(cats => cats.filter(cat => cat.id !== id))
  }

  const adjustSpending = (categoryId: string, amount: number) => {
    setCategories(cats => 
      cats.map(cat => 
        cat.id === categoryId 
          ? { ...cat, currentSpent: Math.max(0, cat.currentSpent + amount) }
          : cat
      )
    )
  }

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <h2>Categories</h2>
        <p className="text-muted-foreground text-sm">Manage your categories</p>
      </div>
      
      <div className="flex justify-center">
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Category</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Category Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Dining Out, Freelance Income"
                  required
                />
              </div>
              <div>
                <Label htmlFor="type">Type</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value: 'income' | 'expense') => 
                    setFormData(prev => ({ ...prev, type: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="icon">Icon</Label>
                <Select 
                  value={formData.icon} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, icon: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shopping-cart">Shopping Cart</SelectItem>
                    <SelectItem value="car">Car</SelectItem>
                    <SelectItem value="home">Home</SelectItem>
                    <SelectItem value="utensils">Food</SelectItem>
                    <SelectItem value="briefcase">Work</SelectItem>
                    <SelectItem value="heart">Health</SelectItem>
                    <SelectItem value="plane">Travel</SelectItem>
                    <SelectItem value="gamepad-2">Entertainment</SelectItem>
                    <SelectItem value="dollar-sign">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="color">Color</Label>
                <Select 
                  value={formData.color} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blue">Blue</SelectItem>
                    <SelectItem value="green">Green</SelectItem>
                    <SelectItem value="red">Red</SelectItem>
                    <SelectItem value="purple">Purple</SelectItem>
                    <SelectItem value="orange">Orange</SelectItem>
                    <SelectItem value="pink">Pink</SelectItem>
                    <SelectItem value="gray">Gray</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">Add Category</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Categories</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{categories.length}</div>
            <p className="text-xs text-muted-foreground">
              {expenseCategories.length} expense, {incomeCategories.length} income
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Budget</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${totalExpenseBudget.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              ${totalExpenseSpent.toLocaleString()} spent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Monthly Income</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-green-600">${totalIncome.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Net: ${(totalIncome - totalExpenseSpent).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Expense Categories */}
      <Card>
        <CardHeader>
          <CardTitle>Expense Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {expenseCategories.map((category) => {
              const percentUsed = (category.currentSpent / category.budgetLimit) * 100
              const remaining = category.budgetLimit - category.currentSpent
              
              return (
                <div key={category.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <div>
                        <h3>{category.name}</h3>
                        {category.isDefault && (
                          <Badge variant="outline" className="text-xs">Default</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(category)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {!category.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(category.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Budget</p>
                      <p>${category.budgetLimit.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Spent</p>
                      <p>${category.currentSpent.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Remaining</p>
                      <p className={remaining >= 0 ? 'text-green-600' : 'text-destructive'}>
                        ${remaining.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>{percentUsed.toFixed(1)}% used</span>
                    </div>
                    <div 
                      className="h-2 rounded-full bg-muted overflow-hidden"
                    >
                      <div 
                        className="h-full rounded-full transition-all"
                        style={{ 
                          width: `${Math.min(percentUsed, 100)}%`,
                          backgroundColor: category.color
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const amount = parseFloat(prompt('Add expense amount:') || '0')
                        if (amount > 0) adjustSpending(category.id, amount)
                      }}
                    >
                      Add Expense
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const amount = parseFloat(prompt('Remove expense amount:') || '0')
                        if (amount > 0) adjustSpending(category.id, -amount)
                      }}
                    >
                      Remove Expense
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Income Categories */}
      <Card>
        <CardHeader>
          <CardTitle>Income Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {incomeCategories.map((category) => {
              const percentAchieved = (category.currentSpent / category.budgetLimit) * 100
              
              return (
                <div key={category.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <div>
                        <h3>{category.name}</h3>
                        {category.isDefault && (
                          <Badge variant="outline" className="text-xs">Default</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(category)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {!category.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(category.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Expected</p>
                      <p>${category.budgetLimit.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Received</p>
                      <p className="text-green-600">${category.currentSpent.toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>{percentAchieved.toFixed(1)}% of expected</span>
                    </div>
                    <div 
                      className="h-2 rounded-full bg-muted overflow-hidden"
                    >
                      <div 
                        className="h-full rounded-full transition-all"
                        style={{ 
                          width: `${Math.min(percentAchieved, 100)}%`,
                          backgroundColor: category.color
                        }}
                      />
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const amount = parseFloat(prompt('Add income amount:') || '0')
                      if (amount > 0) adjustSpending(category.id, amount)
                    }}
                  >
                    Add Income
                  </Button>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}