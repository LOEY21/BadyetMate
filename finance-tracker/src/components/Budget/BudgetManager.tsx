import React, { useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';
import { BudgetAllocation } from './BudgetAllocation';

const BudgetManager: React.FC = () => {
  const { totalIncome, budgetInputs, setBudgetInputs } = useContext(IncomeContext);

  const handleBudgetChange = (category: string, amount: number) => {
    setBudgetInputs((prev) => ({
      ...prev,
      [category]: amount,
    }));
  };

  const totalBudgeted = Object.values(budgetInputs).reduce((sum, amount) => sum + amount, 0);
  const remainingBudget = totalIncome - totalBudgeted;

  return (
    <div>
      <h2>Budget Manager</h2>
      <p>Total Income: ${totalIncome.toFixed(2)}</p>
      <p>Total Budgeted: ${totalBudgeted.toFixed(2)}</p>
      <p>Remaining Budget: ${remainingBudget.toFixed(2)}</p>
      <BudgetAllocation onBudgetChange={handleBudgetChange} />
    </div>
  );
};

export default BudgetManager;