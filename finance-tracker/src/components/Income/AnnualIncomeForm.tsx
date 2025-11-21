import React, { useState, useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';

const AnnualIncomeForm: React.FC = () => {
  const [annualIncome, setAnnualIncome] = useState<number | ''>('');
  const { setIncome } = useContext(IncomeContext);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (annualIncome) {
      setIncome(annualIncome);
      setAnnualIncome('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="annual-income-form">
      <label htmlFor="annual-income">Enter your annual income:</label>
      <input
        type="number"
        id="annual-income"
        value={annualIncome}
        onChange={(e) => setAnnualIncome(Number(e.target.value))}
        required
      />
      <button type="submit">Submit</button>
    </form>
  );
};

export default AnnualIncomeForm;