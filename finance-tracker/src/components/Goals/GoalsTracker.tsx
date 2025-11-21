import React, { useContext } from 'react';
import { IncomeContext } from '../../context/IncomeContext';
import { Progress } from '../ui/progress';

const GoalsTracker: React.FC = () => {
  const { totalIncome, goals } = useContext(IncomeContext);

  const totalGoalsCost = goals.reduce((sum, goal) => sum + goal.cost, 0);
  const remainingIncome = totalIncome - totalGoalsCost;

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-lg font-semibold">Financial Goals Tracker</h2>
      <p className="text-sm text-muted-foreground">
        Total Income: {totalIncome}
      </p>
      <p className="text-sm text-muted-foreground">
        Total Goals Cost: {totalGoalsCost}
      </p>
      <p className="text-sm text-muted-foreground">
        Remaining Income: {remainingIncome}
      </p>
      <Progress value={(totalGoalsCost / totalIncome) * 100} className="h-2" />
      <div className="space-y-2">
        {goals.map((goal, index) => (
          <div key={index} className="flex justify-between">
            <span>{goal.name}</span>
            <span>{goal.cost}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GoalsTracker;