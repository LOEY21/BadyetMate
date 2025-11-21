// c:\xampp2\htdocs\Finance Tracking Application (2) - Copy\capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.yourcompany.financetracker',
  appName: 'Finance Tracking Application',
  webDir: 'build',
  server: {
    androidScheme: 'http',
    allowNavigation: ['192.168.18.24', '*.192.168.18.24', 'http://192.168.18.24', 'http://*'],
    cleartext: true
  }
}

export default config