import React from 'react';
import { IncomeProvider } from './context/IncomeContext';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  return (
    <IncomeProvider>
      <Dashboard />
    </IncomeProvider>
  );
};

export default App;