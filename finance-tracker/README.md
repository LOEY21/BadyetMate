# Finance Tracker

## Overview
Finance Tracker is a web application designed to help users manage their finances effectively. It allows users to input their income, track their budgets, set financial goals, and manage debts. The application provides a comprehensive overview of the user's financial health and offers insights based on their spending patterns.

## Features
- **Income Management**: Users can input their monthly and annual income, which will be reflected across the application.
- **Budget Management**: Users can allocate their budget across different categories and track their spending.
- **Goals Tracking**: Users can set and track their financial goals, ensuring they stay on track with their savings.
- **Debt Management**: Users can manage their debts and see how it affects their overall financial situation.
- **Financial Overview**: A dashboard that provides a summary of the user's financial health, including income, budgets, goals, and debts.

## Installation
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd finance-tracker
   ```
3. Install the dependencies:
   ```
   npm install
   ```

## Usage
1. Start the application:
   ```
   npm start
   ```
2. Open your browser and navigate to `http://localhost:3000` to access the application.

## File Structure
```
finance-tracker
├── src
│   ├── components
│   │   ├── Dashboard.tsx
│   │   ├── Income
│   │   │   ├── AnnualIncomeForm.tsx
│   │   │   ├── MonthlyIncomeForm.tsx
│   │   │   └── IncomeOverview.tsx
│   │   ├── Budget
│   │   │   ├── BudgetManager.tsx
│   │   │   └── BudgetAllocation.tsx
│   │   ├── Goals
│   │   │   └── GoalsTracker.tsx
│   │   └── Debt
│   │       └── DebtManager.tsx
│   ├── types
│   │   └── income.ts
│   ├── utils
│   │   └── income-calculations.ts
│   ├── context
│   │   └── IncomeContext.tsx
│   └── app.tsx
├── package.json
├── tsconfig.json
└── README.md
```

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for details.