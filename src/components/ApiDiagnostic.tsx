import { useState } from 'react'
import { Button } from './ui/button'
import { API_BASE_URL } from '../utils/api'

export function ApiDiagnostic() {
  const [logs, setLogs] = useState<string[]>([
    `API_BASE_URL: ${API_BASE_URL}`,
    `User Agent: ${navigator.userAgent}`,
    `Platform: ${navigator.platform}`,
  ])

  const addLog = (message: string) => {
    console.log(message)
    setLogs(prev => [...prev, message])
  }

  const testHealthEndpoint = async () => {
    addLog('Testing health endpoint...')
    try {
      const url = `${API_BASE_URL}/health.php`
      addLog(`Fetching: ${url}`)
      const response = await fetch(url, {
        credentials: 'include',
      })
      addLog(`Status: ${response.status}`)
      const data = await response.json()
      addLog(`Response: ${JSON.stringify(data)}`)
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const testLoginEndpoint = async () => {
    addLog('Testing login endpoint...')
    try {
      const url = `${API_BASE_URL}/auth/login.php`
      addLog(`POST to: ${url}`)
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ 
          email: 'test@example.com', 
          password: 'test' 
        }).toString(),
      })
      addLog(`Status: ${response.status}`)
      const data = await response.json()
      addLog(`Response: ${JSON.stringify(data)}`)
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const testMeEndpoint = async () => {
    addLog('Testing me endpoint...')
    try {
      const url = `${API_BASE_URL}/auth/me.php`
      addLog(`Fetching: ${url}`)
      const response = await fetch(url, {
        credentials: 'include',
      })
      addLog(`Status: ${response.status}`)
      const data = await response.json()
      addLog(`Response: ${JSON.stringify(data)}`)
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const clearLogs = () => {
    setLogs([
      `API_BASE_URL: ${API_BASE_URL}`,
      `User Agent: ${navigator.userAgent}`,
      `Platform: ${navigator.platform}`,
    ])
  }

  return (
    <div className="p-4 space-y-4 bg-card border border-border rounded-lg">
      <div>
        <h2 className="text-lg font-bold mb-2">API Diagnostic Tool</h2>
        <p className="text-sm text-muted-foreground mb-4">
          This tool helps debug network connectivity issues. Click the buttons below to test API endpoints.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={testHealthEndpoint} size="sm" variant="outline">
          Test Health
        </Button>
        <Button onClick={testMeEndpoint} size="sm" variant="outline">
          Test Me Endpoint
        </Button>
        <Button onClick={testLoginEndpoint} size="sm" variant="outline">
          Test Login (Bad Creds)
        </Button>
        <Button onClick={clearLogs} size="sm" variant="outline">
          Clear Logs
        </Button>
      </div>

      <div className="bg-background p-3 rounded border border-border overflow-auto max-h-96 font-mono text-xs">
        {logs.map((log, i) => (
          <div key={i} className="whitespace-pre-wrap break-words text-muted-foreground mb-1">
            {log}
          </div>
        ))}
      </div>
    </div>
  )
}
