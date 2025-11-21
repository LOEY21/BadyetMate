import React, { useContext, useState } from 'react';
import { IncomeContext } from '../../context/IncomeContext';

const DebtManager: React.FC = () => {
  const { totalIncome, setTotalIncome } = useContext(IncomeContext);
  const [debtAmount, setDebtAmount] = useState<number>(0);
  const [debtDescription, setDebtDescription] = useState<string>('');

  const handleDebtSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debtAmount > 0) {
      setTotalIncome(prevIncome => prevIncome - debtAmount);
      setDebtAmount(0);
      setDebtDescription('');
    }
  };

  return (
    <div>
      <h2>Debt Manager</h2>
      <form onSubmit={handleDebtSubmit}>
        <div>
          <label htmlFor="debtDescription">Debt Description:</label>
          <input
            type="text"
            id="debtDescription"
            value={debtDescription}
            onChange={(e) => setDebtDescription(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="debtAmount">Debt Amount:</label>
          <input
            type="number"
            id="debtAmount"
            value={debtAmount}
            onChange={(e) => setDebtAmount(Number(e.target.value))}
            required
          />
        </div>
        <button type="submit">Add Debt</button>
      </form>
      <div>
        <h3>Total Income After Debt: ${totalIncome}</h3>
      </div>
    </div>
  );
};

export default DebtManager;