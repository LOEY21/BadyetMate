import React, { useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';

const BudgetAllocation: React.FC = () => {
  const { totalIncome, setBudgetAllocations } = useContext(IncomeContext);
  const [allocations, setAllocations] = React.useState({
    housing: 0,
    food: 0,
    transportation: 0,
    savings: 0,
    entertainment: 0,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setAllocations((prev) => ({
      ...prev,
      [name]: Number(value),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAllocated = Object.values(allocations).reduce((acc, curr) => acc + curr, 0);
    if (totalAllocated > totalIncome) {
      alert('Total allocations exceed total income!');
    } else {
      setBudgetAllocations(allocations);
      alert('Budget allocations updated successfully!');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="budget-allocation-form">
      <h2>Allocate Your Budget</h2>
      <div>
        <label>
          Housing:
          <input type="number" name="housing" value={allocations.housing} onChange={handleChange} />
        </label>
      </div>
      <div>
        <label>
          Food:
          <input type="number" name="food" value={allocations.food} onChange={handleChange} />
        </label>
      </div>
      <div>
        <label>
          Transportation:
          <input type="number" name="transportation" value={allocations.transportation} onChange={handleChange} />
        </label>
      </div>
      <div>
        <label>
          Savings:
          <input type="number" name="savings" value={allocations.savings} onChange={handleChange} />
        </label>
      </div>
      <div>
        <label>
          Entertainment:
          <input type="number" name="entertainment" value={allocations.entertainment} onChange={handleChange} />
        </label>
      </div>
      <button type="submit">Submit Allocations</button>
    </form>
  );
};

export default BudgetAllocation;