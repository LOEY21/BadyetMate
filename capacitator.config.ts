// c:\xampp2\htdocs\Finance Tracking Application (2) - Copy\capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.BadgetMate.financetracker',
  appName: 'Finance Tracking Application',
  webDir: 'build',
  server: {
    androidScheme: 'http'
  }
}

export default config