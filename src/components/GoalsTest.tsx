import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import apiClient from '../utils/api'

// Test component to verify goals functionality
export function GoalsTest() {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const testGoalsData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('Testing goals API...')
      const response = await apiClient.getGoals()
      console.log('Goals API response:', response)
      
      if (response && response.success) {
        setGoals(response.goals || response.data || [])
        console.log('Goals data loaded:', response.goals || response.data || [])
      } else {
        setError('Failed to load goals data')
        console.error('Goals API error:', response?.error || 'Unknown error')
      }
    } catch (err) {
      setError(`Error: ${err instanceof Error ? err.message : String(err)}`)
      console.error('Goals test error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    testGoalsData()
  }, [])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Goals Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Loading goals data...</div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Goals Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-destructive">Error: {error}</div>
          <Button onClick={testGoalsData} className="mt-2">Retry</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Goals Test Results</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Goals Summary</h3>
            <div className="text-sm text-muted-foreground">
              Total Goals: {goals.length}
            </div>
            <div className="text-sm text-muted-foreground">
              Active Goals: {goals.filter((g: any) => g.status === 'active' || g.status === 'in_progress').length}
            </div>
            <div className="text-sm text-muted-foreground">
              Completed Goals: {goals.filter((g: any) => g.status === 'completed').length}
            </div>
          </div>
          
          {goals.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2">Sample Goals</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {goals.slice(0, 3).map((goal: any) => (
                  <div key={goal.id} className="p-2 border rounded text-sm">
                    <div className="font-medium">{goal.name}</div>
                    <div className="text-muted-foreground">
                      Target: ${goal.target_amount} | Current: ${goal.current_amount}
                    </div>
                    <div className="text-muted-foreground">
                      Status: {goal.status} | Progress: {goal.percentage}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <Button onClick={testGoalsData} size="sm">Refresh Data</Button>
        </div>
      </CardContent>
    </Card>
  )
}