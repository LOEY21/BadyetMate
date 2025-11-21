import React, { createContext, useContext, useState, ReactNode } from 'react';

interface IncomeContextType {
  monthlyIncome: number;
  annualIncome: number;
  setMonthlyIncome: (income: number) => void;
  setAnnualIncome: (income: number) => void;
}

const IncomeContext = createContext<IncomeContextType | undefined>(undefined);

export const IncomeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [monthlyIncome, setMonthlyIncome] = useState<number>(0);
  const [annualIncome, setAnnualIncome] = useState<number>(0);

  return (
    <IncomeContext.Provider value={{ monthlyIncome, annualIncome, setMonthlyIncome, setAnnualIncome }}>
      {children}
    </IncomeContext.Provider>
  );
};

export const useIncome = (): IncomeContextType => {
  const context = useContext(IncomeContext);
  if (!context) {
    throw new Error('useIncome must be used within an IncomeProvider');
  }
  return context;
};