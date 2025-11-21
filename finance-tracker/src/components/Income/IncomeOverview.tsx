import React, { useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';

const IncomeOverview: React.FC = () => {
  const { monthlyIncome, annualIncome } = useContext(IncomeContext);

  return (
    <div className="income-overview">
      <h2>Income Overview</h2>
      <div className="income-details">
        <p><strong>Monthly Income:</strong> {monthlyIncome ? `$${monthlyIncome.toFixed(2)}` : 'Not provided'}</p>
        <p><strong>Annual Income:</strong> {annualIncome ? `$${annualIncome.toFixed(2)}` : 'Not provided'}</p>
      </div>
      <div className="income-impact">
        <h3>Impact on Budget, Goals, and Debt</h3>
        <p>Your total income will be reflected in the Budget Manager, Goals Tracker, and Debt Manager sections. All user inputs for budget, goals, and debt will automatically deduct from your total monthly income.</p>
      </div>
    </div>
  );
};

export default IncomeOverview;