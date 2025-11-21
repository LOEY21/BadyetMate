import React, { useState, useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';

const MonthlyIncomeForm: React.FC = () => {
  const [monthlyIncome, setMonthlyIncome] = useState<number | ''>('');
  const { setIncome } = useContext(IncomeContext);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof monthlyIncome === 'number') {
      setIncome(monthlyIncome);
      setMonthlyIncome('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="monthly-income-form">
      <label htmlFor="monthly-income">Enter your monthly income:</label>
      <input
        type="number"
        id="monthly-income"
        value={monthlyIncome}
        onChange={(e) => setMonthlyIncome(Number(e.target.value))}
        required
      />
      <button type="submit">Submit</button>
    </form>
  );
};

export default MonthlyIncomeForm;