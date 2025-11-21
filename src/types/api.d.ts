export interface PreferencesResponse {
  success: boolean;
  preferences?: {
    theme?: string;
    notifications?: {
      budgetAlerts: boolean;
      goalReminders: boolean;
      debtReminders: boolean;
      weeklyReports: boolean;
      pushNotifications: boolean;
      emailNotifications: boolean;
    };
    privacy?: {
      shareUsageData: boolean;
      shareFinancialInsights: boolean;
      allowAnalytics: boolean;
    };
    display?: {
      showBalance: boolean;
      hideAmountsInRecents: boolean;
      compactView: boolean;
    };
  };
  error?: string;
}